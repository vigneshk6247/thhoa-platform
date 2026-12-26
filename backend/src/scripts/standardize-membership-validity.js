require("dotenv").config();
const mongoose = require("mongoose");
const { Membership, MembershipApplication, Payment } = require("../models");
const { getAnnualMembershipValidityFromPayments } = require("../membershipPlan");

// This Dashboard-confirmed date is an in-memory migration input, never a Payment update.
const verifiedPaymentDateOverrides = [
  {
    membershipId: "6b2cd7bc227dc26fd63f66b6",
    providerPaymentId: "pay_UFnZKH6ktB1qjP",
    providerStatus: "captured",
    paidAt: new Date("2026-12-24T12:47:00+05:30"),
    amountPaise: 300000,
  },
];

async function main() {
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) {
    throw new Error("Set MONGODB_URI in backend/.env before running this command.");
  }
  const applyChanges = process.argv.includes("--apply");
  await mongoose.connect(MONGODB_URI);

  const memberships = await Membership.find({ tier: "ORDINARY_ANNUAL" })
    .select("_id owner application validityDate")
    .lean();
  const membershipIds = memberships.map((membership) => membership._id);
  const applicationIds = memberships.map((membership) => membership.application);
  const applications = await MembershipApplication.find({
    _id: { $in: applicationIds },
  })
    .select("_id user validityDate")
    .lean();
  const applicationById = new Map(
    applications.map((application) => [String(application._id), application]),
  );
  const payments = await Payment.find({
    status: "SUCCESS",
    purpose: { $in: ["APPLICATION", "RENEWAL"] },
    $or: [
      { membership: { $in: membershipIds } },
      { application: { $in: applicationIds } },
    ],
  })
    .select("membership application purpose status provider providerPaymentId amountPaise paidAt")
    .lean();

  let updated = 0;
  let unchanged = 0;
  let skipped = 0;
  const appliedOverrides = new Set();
  for (const [index, membership] of memberships.entries()) {
    const membershipId = String(membership._id);
    const applicationId = String(membership.application);
    const application = applicationById.get(applicationId);
    if (!application || String(application.user) !== String(membership.owner)) {
      console.warn(`Skipped ordinary membership ${index + 1}: linked application is missing or belongs to another user.`);
      skipped += 1;
      continue;
    }
    let membershipPayments = payments.filter(
      (payment) =>
        (payment.membership && String(payment.membership) === membershipId) ||
        (payment.application && String(payment.application) === applicationId),
    );
    const verifiedOverride = verifiedPaymentDateOverrides.find(
      (override) => override.membershipId === membershipId,
    );
    if (verifiedOverride) {
      const matchingPayments = membershipPayments.filter(
        (payment) => payment.providerPaymentId === verifiedOverride.providerPaymentId,
      );
      if (matchingPayments.length !== 1) {
        throw new Error(
          `Verified payment override for membership ${index + 1} did not match exactly one payment record.`,
        );
      }
      const [verifiedPayment] = matchingPayments;
      if (
        verifiedPayment.provider !== "RAZORPAY" ||
        verifiedPayment.status !== "SUCCESS" ||
        verifiedOverride.providerStatus !== "captured" ||
        verifiedPayment.amountPaise !== verifiedOverride.amountPaise ||
        verifiedPayment.purpose !== "APPLICATION" ||
        String(verifiedPayment.application) !== applicationId ||
        !Number.isFinite(verifiedOverride.paidAt.getTime())
      ) {
        throw new Error(
          `Verified payment override for membership ${index + 1} did not match the confirmed Razorpay registration payment.`,
        );
      }
      membershipPayments = membershipPayments.map((payment) =>
        payment === verifiedPayment
          ? { ...payment, paidAt: verifiedOverride.paidAt }
          : payment,
      );
      appliedOverrides.add(verifiedOverride.providerPaymentId);
      console.info(
        `Using Dashboard-verified payment date for membership ${index + 1}: ` +
        `${verifiedOverride.paidAt.toISOString()} (in-memory only).`,
      );
    }
    const initialPaymentCount = membershipPayments.filter(
      (payment) => payment.purpose === "APPLICATION",
    ).length;
    if (initialPaymentCount === 0) {
      console.warn(`Skipped ordinary membership ${index + 1}: no successful initial payment is recorded.`);
      skipped += 1;
      continue;
    }
    const missingPaidAtCount = membershipPayments.filter((payment) => {
      const paymentDate = payment.paidAt;
      return !paymentDate || !Number.isFinite(new Date(paymentDate).getTime());
    }).length;
    if (initialPaymentCount !== 1 || missingPaidAtCount > 0) {
      const reason = missingPaidAtCount > 0
        ? `${missingPaidAtCount} successful payment record(s) lack verified paidAt dates; processedAt is not used`
        : "multiple successful initial payments are recorded";
      console.warn(`Skipped ordinary membership ${index + 1}: ${reason}.`);
      skipped += 1;
      continue;
    }

    const validityDate = getAnnualMembershipValidityFromPayments(membershipPayments);
    const membershipValidity = membership.validityDate
      ? new Date(membership.validityDate).getTime()
      : null;
    const applicationValidity = application.validityDate
      ? new Date(application.validityDate).getTime()
      : null;
    if (
      membershipValidity === validityDate.getTime() &&
      applicationValidity === validityDate.getTime()
    ) {
      unchanged += 1;
      continue;
    }

    console.info(
      `${applyChanges ? "Updating" : "Would update"} ordinary membership ${index + 1}: ` +
      `membership ${membership.validityDate?.toISOString?.() ?? "no expiry"}, ` +
      `application ${application.validityDate?.toISOString?.() ?? "no expiry"} -> ${validityDate.toISOString()}`,
    );
    if (applyChanges) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const membershipUpdate = await Membership.updateOne(
            { _id: membership._id },
            { $set: { validityDate } },
            { session },
          );
          const applicationUpdate = await MembershipApplication.updateOne(
            { _id: membership.application, user: membership.owner },
            { $set: { validityDate } },
            { session },
          );
          if (!membershipUpdate.matchedCount || !applicationUpdate.matchedCount) {
            throw new Error(`Could not update all records for membership ${membershipId}.`);
          }
        });
      } finally {
        await session.endSession();
      }
    }
    updated += 1;
  }

  const unappliedOverrides = verifiedPaymentDateOverrides.filter(
    (override) => !appliedOverrides.has(override.providerPaymentId),
  );
  if (unappliedOverrides.length) {
    throw new Error("One or more Dashboard-verified payment overrides were not applied to a membership.");
  }

  console.info(
    `${applyChanges ? "Updated" : "Planned"} ${updated}; unchanged ${unchanged}; skipped ${skipped}; verified date overrides ${appliedOverrides.size}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

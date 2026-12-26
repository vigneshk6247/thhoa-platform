const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const { config } = require("./config");
const { Payment, Membership, MembershipApplication, Hostel, User } = require("./models");
const { dispatchNotifications } = require("./notificationDispatch");
const { getMembershipRenewalValidityDate } = require("./membershipPlan");

function getAmountForTier(tier) {
  return tier === "ELITE_LIFETIME" ? config.eliteFeePaise : config.ordinaryFeePaise;
}

function razorpayClient() {
  return new Razorpay({ key_id: config.razorpayKeyId, key_secret: config.razorpayKeySecret });
}

function signatureMatches(expectedHex, receivedHex) {
  if (!expectedHex || !receivedHex || !/^[a-f0-9]+$/i.test(receivedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const received = Buffer.from(receivedHex, "hex");
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

function verifyCheckoutSignature(orderId, paymentId, signature) {
  const expected = createCheckoutSignature(orderId, paymentId);
  return signatureMatches(expected, signature);
}

function createCheckoutSignature(orderId, paymentId) {
  return crypto
    .createHmac("sha256", config.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

async function settlePayment(payment, status, providerPaymentId, paidAt) {
  const paymentDate = status === "SUCCESS" ? new Date(paidAt) : undefined;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const current = await Payment.findById(payment._id).session(session);
      if (!current) throw new Error("Payment record no longer exists.");
      if (current.status === "SUCCESS") return;
      if (status === "SUCCESS" && !Number.isFinite(paymentDate.getTime())) {
        throw new Error("A verified provider payment date is required for successful settlement.");
      }
      const now = new Date();

      if (status === "SUCCESS" && current.purpose === "RENEWAL") {
        const membership = await Membership.findById(current.membership).session(session);
        if (!membership) throw new Error("Renewal payment references a missing membership.");
        const validityDate = getMembershipRenewalValidityDate(
          membership.tier,
          membership.validityDate,
          paymentDate,
        );
        if (validityDate === undefined) {
          membership.validityDate = undefined;
          await membership.save({ session });
          await MembershipApplication.updateOne(
            { _id: current.application },
            {
              $unset: { validityDate: "" },
            },
            { session },
          );
        } else {
          membership.validityDate = validityDate;
          membership.status = "ACTIVE";
          await membership.save({ session });
          await MembershipApplication.updateOne(
            { _id: current.application },
            { $set: { membershipStatus: "ACTIVE", validityDate, paidAt: paymentDate, amountPaidPaise: current.amountPaise, paymentStatus: "SUCCESS" } },
            { session }
          );
          const [owner, application] = await Promise.all([
            User.findById(current.owner).select("_id role ownerName email phone memberIdNumber createdAt").session(session),
            MembershipApplication.findOne({ user: current.owner })
              .sort({ createdAt: -1 })
              .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt")
              .session(session),
          ]);
          await dispatchNotifications({
            recipients: owner ? [owner] : [],
            eventKey: `payment:${current.id}:membership-renewed`,
            title: "Membership renewed",
            message: "Your annual TNHOA membership renewal is active.",
            category: "MEMBERSHIP",
            data: {
              membershipId: String(membership._id),
              memberId: String(current.owner),
              memberName: owner?.ownerName ?? application?.ownerName,
              memberIdNumber: owner?.memberIdNumber,
              memberPhone: owner?.phone ?? application?.phone,
              memberEmail: owner?.email ?? application?.email,
              applicationId: application ? String(application._id) : undefined,
              hostelName: application?.hostelName,
              hostelCategory: application?.hostelCategory,
              district: application?.district,
              area: application?.area,
              membershipStatus: "ACTIVE",
              status: "ACTIVE",
              validityDate: validityDate.toISOString(),
              registrationDate: owner?.createdAt?.toISOString?.(),
            },
            session,
          });
        }
      } else if (status === "SUCCESS" && current.purpose === "BRANCH") {
        const branch = current.metadata?.branch;
        if (!branch) throw new Error("Branch payment is missing its hostel details.");
        const [hostel] = await Hostel.create([{
          ...branch,
          owner: current.owner,
          status: "PENDING_VERIFICATION",
          isPrimaryBranch: false,
          mediaMigrated: true,
          paymentRef: String(current._id),
          feePaid: current.amountPaise / 100,
        }], { session });
        const membership = await Membership.findById(current.membership).session(session);
        if (!membership) throw new Error("Branch payment references a missing membership.");
        membership.branchIds.push(hostel._id);
        await membership.save({ session });
        current.metadata = {
          ...current.metadata,
          hostelId: String(hostel._id),
        };
        current.markModified("metadata");
        await current.save({ session });
        const [owner, areaAdmins, statewideAdmins, application] = await Promise.all([
          User.findById(current.owner).select("_id role ownerName email phone memberIdNumber createdAt").session(session),
          User.find({
            role: "AREA_ADMIN",
            status: "ACTIVE",
            assignedAreas: hostel.area,
          }).select("_id role").session(session),
          User.find({
            role: { $in: ["ADMIN", "SUPER_ADMIN"] },
            status: "ACTIVE",
          }).select("_id role").session(session),
          MembershipApplication.findById(membership.application)
            .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt")
            .session(session),
        ]);
        await dispatchNotifications({
          recipients: [owner, ...areaAdmins, ...statewideAdmins].filter(Boolean),
          eventKey: `hostel-branch-payment:${current.id}`,
          title: "New hostel branch awaiting approval",
          message: `Payment for ${hostel.name} was verified. The branch is pending verification.`,
          category: "HOSTEL",
          data: {
            hostelId: String(hostel._id),
            paymentId: String(current._id),
            ownerId: String(current.owner),
            memberId: String(current.owner),
            memberName: owner?.ownerName ?? application?.ownerName,
            memberIdNumber: owner?.memberIdNumber,
            memberPhone: owner?.phone ?? application?.phone,
            memberEmail: owner?.email ?? application?.email,
            applicationId: String(membership.application),
            membershipId: application?.membershipNumber ?? application?.applicationRef,
            membershipStatus: application?.membershipStatus,
            hostelName: hostel.name,
            hostelCategory: hostel.category,
            district: hostel.district,
            area: hostel.area,
            status: hostel.status,
            registrationDate: owner?.createdAt?.toISOString?.(),
          },
          session,
        });
      } else if (status === "SUCCESS" && current.purpose === "SUBSCRIPTION") {
        const membership = await Membership.findById(current.membership).session(session);
        if (!membership) throw new Error("Subscription payment references a missing membership.");
        const now = new Date();
        membership.tier = "ELITE_LIFETIME";
        membership.status = "ACTIVE";
        membership.validityDate = undefined;
        await membership.save({ session });
        await MembershipApplication.updateMany(
          { user: current.owner },
          { $set: { subscriptionTier: "ELITE_LIFETIME", membershipStatus: "ACTIVE", validityDate: undefined, paidAt: paymentDate, amountPaidPaise: current.amountPaise, paymentStatus: "SUCCESS" } },
          { session }
        );
        const [owner, application] = await Promise.all([
          User.findById(current.owner).select("_id role ownerName email phone memberIdNumber createdAt").session(session),
          MembershipApplication.findOne({ user: current.owner })
            .sort({ createdAt: -1 })
            .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt")
            .session(session),
        ]);
        await dispatchNotifications({
          recipients: owner ? [owner] : [],
          eventKey: `payment:${current.id}:elite-activated`,
          title: "Elite Lifetime subscription activated",
          message: "Your Elite Lifetime membership subscription is active.",
          category: "MEMBERSHIP",
          data: {
            membershipId: String(membership._id),
            memberId: String(current.owner),
            memberName: owner?.ownerName ?? application?.ownerName,
            memberIdNumber: owner?.memberIdNumber,
            memberPhone: owner?.phone ?? application?.phone,
            memberEmail: owner?.email ?? application?.email,
            applicationId: application ? String(application._id) : undefined,
            hostelName: application?.hostelName,
            hostelCategory: application?.hostelCategory,
            district: application?.district,
            area: application?.area,
            membershipStatus: "ACTIVE",
            status: "ELITE_LIFETIME",
            registrationDate: owner?.createdAt?.toISOString?.(),
          },
          session,
        });
      } else if (status === "SUCCESS") {
        await MembershipApplication.updateOne(
          { _id: current.application, paymentStatus: { $ne: "SUCCESS" } },
          {
            $set: {
              paymentStatus: "SUCCESS",
              applicationStatus: "PENDING_APPROVAL",
              membershipStatus: "WAITING_FOR_APPROVAL",
              paidAt: paymentDate,
              amountPaidPaise: current.amountPaise,
            },
          },
          { session }
        );
        const [application, admins] = await Promise.all([
          MembershipApplication.findById(current.application)
            .select("user ownerName email phone memberIdNumber hostelName hostelCategory district area applicationRef membershipNumber membershipStatus createdAt")
            .session(session),
          User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role").session(session),
        ]);
        const [owner, areaAdmins] = await Promise.all([
          User.findById(current.owner).select("_id role createdAt").session(session),
          application
            ? User.find({
                role: "AREA_ADMIN",
                status: "ACTIVE",
                assignedAreas: application.area,
              }).select("_id role").session(session)
            : [],
        ]);
        await dispatchNotifications({
          recipients: [owner, ...admins, ...areaAdmins].filter(Boolean),
          eventKey: `payment:${current.id}:application-paid`,
          title: "Membership application payment received",
          message: "A paid membership application is ready for review.",
          category: "MEMBERSHIP",
          data: {
            applicationId: String(current.application),
            memberId: String(current.owner),
            memberName: application?.ownerName,
            memberIdNumber: application?.memberIdNumber,
            memberPhone: application?.phone,
            memberEmail: application?.email,
            membershipId: application?.membershipNumber ?? application?.applicationRef,
            hostelName: application?.hostelName,
            hostelCategory: application?.hostelCategory,
            district: application?.district,
            area: application?.area,
            registrationDate: owner?.createdAt?.toISOString?.(),
            membershipStatus: application?.membershipStatus,
            status: application?.paymentStatus,
          },
          session,
        });
      } else if (current.purpose === "APPLICATION") {
        await MembershipApplication.updateOne(
          { _id: current.application, paymentStatus: { $ne: "SUCCESS" } },
          { $set: { paymentStatus: status } },
          { session }
        );
      } else if (current.purpose === "SUBSCRIPTION" || current.purpose === "RENEWAL") {
        await MembershipApplication.updateOne(
          { _id: current.application, paymentStatus: { $ne: "SUCCESS" } },
          { $set: { paymentStatus: status } },
          { session }
        );
      }

      const paymentUpdate = { status, providerPaymentId, processedAt: now };
      if (paymentDate) paymentUpdate.paidAt = paymentDate;
      await Payment.updateOne(
        { _id: current._id, status: { $ne: "SUCCESS" } },
        { $set: paymentUpdate },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
  return Payment.findById(payment._id);
}

async function processRazorpayWebhook(rawBody, signature) {
  const expected = crypto
    .createHmac("sha256", config.razorpayWebhookSecret)
    .update(rawBody)
    .digest("hex");
  if (!signatureMatches(expected, signature)) {
    const error = new Error("Invalid Razorpay webhook signature.");
    error.status = 400;
    throw error;
  }

  const event = JSON.parse(rawBody.toString("utf8"));
  if (!["payment.authorized", "payment.captured", "payment.failed"].includes(event.event)) {
    return { ignored: true, event: event.event };
  }
  const entity = event.payload?.payment?.entity;
  if (!entity?.order_id) return { ignored: true, event: event.event };
  const payment = await Payment.findOne({
    provider: "RAZORPAY",
    providerOrderId: entity.order_id,
  });
  if (!payment) return { ignored: true, event: event.event };
  if (entity.amount !== payment.amountPaise || entity.currency !== payment.currency) {
    const error = new Error("Razorpay amount/currency does not match the stored order.");
    error.status = 400;
    throw error;
  }
  const status = event.event === "payment.captured"
    ? "SUCCESS"
    : event.event === "payment.authorized"
      ? "PENDING"
      : "FAILED";
  const paymentDate =
    status === "SUCCESS" && Number.isFinite(entity.created_at)
      ? new Date(entity.created_at * 1000)
      : undefined;
  if (status === "SUCCESS" && !paymentDate) {
    const error = new Error("Razorpay capture event did not include a payment creation time.");
    error.status = 400;
    throw error;
  }
  await settlePayment(payment, status, entity.id, paymentDate);
  return { processed: true };
}

module.exports = {
  getAmountForTier,
  razorpayClient,
  createCheckoutSignature,
  verifyCheckoutSignature,
  settlePayment,
  processRazorpayWebhook,
};

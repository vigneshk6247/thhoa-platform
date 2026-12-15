const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const { config } = require("./config");
const { Payment, Membership, MembershipApplication, Hostel, Notification, User } = require("./models");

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

async function settlePayment(payment, status, providerPaymentId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const current = await Payment.findById(payment._id).session(session);
      if (!current) throw new Error("Payment record no longer exists.");
      if (current.status === "SUCCESS") return;
      const now = new Date();

      if (status === "SUCCESS" && current.purpose === "RENEWAL") {
        const membership = await Membership.findById(current.membership).session(session);
        if (!membership) throw new Error("Renewal payment references a missing membership.");
        const renewalStart = membership.validityDate && membership.validityDate > now
          ? new Date(membership.validityDate)
          : now;
        renewalStart.setUTCFullYear(renewalStart.getUTCFullYear() + 1);
        membership.validityDate = renewalStart;
        membership.status = "ACTIVE";
        await membership.save({ session });
        await MembershipApplication.updateOne(
          { _id: current.application },
          { $set: { membershipStatus: "ACTIVE", validityDate: renewalStart, paidAt: now, amountPaidPaise: current.amountPaise, paymentStatus: "SUCCESS" } },
          { session }
        );
        await Notification.create([{
          recipient: current.owner,
          title: "Membership renewed",
          message: "Your annual TNHOA membership renewal is active.",
          category: "MEMBERSHIP",
          data: { membershipId: String(membership._id), validityDate: renewalStart },
        }], { session });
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
        await Notification.create([{
          recipient: current.owner,
          title: "Branch payment received",
          message: `Payment for ${hostel.name} was verified. The branch is pending verification.`,
          category: "HOSTEL",
          data: { hostelId: String(hostel._id), paymentId: String(current._id) },
        }], { session });
        const superAdmins = await User.find({
          role: "SUPER_ADMIN",
          status: "ACTIVE",
        }).select("_id").session(session);
        if (superAdmins.length) {
          await Notification.create(
            superAdmins.map((admin) => ({
              recipient: admin._id,
              title: "New area hostel branch awaiting approval",
              message: `${hostel.name} in ${hostel.area} was submitted for verification.`,
              category: "HOSTEL",
              data: { hostelId: String(hostel._id), ownerId: String(current.owner), area: hostel.area, targetRole: "SUPER_ADMIN" },
            })),
            { session }
          );
        }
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
          { $set: { subscriptionTier: "ELITE_LIFETIME", membershipStatus: "ACTIVE", validityDate: undefined, paidAt: now, amountPaidPaise: current.amountPaise, paymentStatus: "SUCCESS" } },
          { session }
        );
        await Notification.create([{
          recipient: current.owner,
          title: "Elite Lifetime subscription activated",
          message: "Your Elite Lifetime membership subscription is active.",
          category: "MEMBERSHIP",
          data: { membershipId: String(membership._id) },
        }], { session });
      } else if (status === "SUCCESS") {
        await MembershipApplication.updateOne(
          { _id: current.application, paymentStatus: { $ne: "SUCCESS" } },
          {
            $set: {
              paymentStatus: "SUCCESS",
              applicationStatus: "PENDING_APPROVAL",
              paidAt: now,
              amountPaidPaise: current.amountPaise,
            },
          },
          { session }
        );
        await Notification.create([{
          recipient: current.owner,
          title: "Payment received",
          message: "Your membership application payment was verified and is pending review.",
          category: "MEMBERSHIP",
          data: { applicationId: String(current.application) },
        }], { session });
        const superAdmins = await User.find({
          role: "SUPER_ADMIN",
          status: "ACTIVE",
        }).select("_id").session(session);
        if (superAdmins.length) {
          await Notification.create(
            superAdmins.map((admin) => ({
              recipient: admin._id,
              title: "Membership application awaiting review",
              message: "A paid membership application is ready for review.",
              category: "MEMBERSHIP",
              data: { applicationId: String(current.application), targetRole: "SUPER_ADMIN" },
            })),
            { session }
          );
        }
      } else if (current.purpose === "APPLICATION") {
        await MembershipApplication.updateOne(
          { _id: current.application, paymentStatus: { $ne: "SUCCESS" } },
          { $set: { paymentStatus: status } },
          { session }
        );
      }

      await Payment.updateOne(
        { _id: current._id, status: { $ne: "SUCCESS" } },
        { $set: { status, providerPaymentId, processedAt: now } },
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
  if (!["payment.captured", "payment.failed"].includes(event.event)) {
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
  await settlePayment(
    payment,
    event.event === "payment.captured" ? "SUCCESS" : "FAILED",
    entity.id
  );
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

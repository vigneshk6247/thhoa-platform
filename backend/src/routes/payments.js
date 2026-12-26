const crypto = require("node:crypto");
const express = require("express");
const { z } = require("zod");
const { config } = require("../config");
const { protect, allowRoles } = require("../auth");
const { MembershipApplication, Membership, Payment, Document } = require("../models");
const { HttpError, asyncHandler, parse } = require("../http");
const {
  getAmountForTier,
  razorpayClient,
  verifyCheckoutSignature,
  settlePayment,
  processRazorpayWebhook,
} = require("../payments");

const router = express.Router();
router.use(protect);
router.use((req, res, next) => {
  if (req.user.role === "ADMIN" && req.method !== "GET") {
    return next(new HttpError(403, "State Admin accounts cannot modify membership payments."));
  }
  next();
});

async function createOrderResponse(req, res, {
  application,
  membership,
  purpose,
  tier,
  amountPaise: requestedAmountPaise,
  metadata,
  description,
}) {
  const amountPaise = requestedAmountPaise ?? getAmountForTier(tier);
  const receipt = `TNHOA-${crypto.randomUUID()}`;
  if (!config.razorpayKeyId || !config.razorpayKeySecret) {
    throw new HttpError(
      503,
      "Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the backend environment."
    );
  }

  const payment = await Payment.create({
    owner: req.user._id,
    application: application._id,
    membership: membership?._id,
    purpose,
    provider: "RAZORPAY",
    amountPaise,
    receipt,
    metadata,
  });
  try {
    const order = await razorpayClient().orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes: { applicationId: String(application._id), localPaymentId: String(payment._id) },
    });
    payment.providerOrderId = order.id;
    await payment.save();
    return res.status(201).json({
      paymentId: payment.id,
      provider: "RAZORPAY",
      keyId: config.razorpayKeyId,
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      name: "TNHOA",
      description: description ?? `Membership ${application.applicationRef}`,
      prefill: { name: req.user.ownerName, email: req.user.email, contact: req.user.phone },
    });
  } catch (error) {
    await Payment.deleteOne({ _id: payment._id });
    throw error;
  }
}

router.post("/applications/:applicationId/order", asyncHandler(async (req, res) => {
  const application = await MembershipApplication.findOne({
    _id: req.params.applicationId,
    user: req.user._id,
  });
  if (!application) throw new HttpError(404, "Application not found.");
  if (!["PAYMENT_PENDING", "PENDING_APPROVAL"].includes(application.applicationStatus)) {
    throw new HttpError(409, "This application cannot accept a payment.");
  }
  if (application.paymentStatus === "SUCCESS") throw new HttpError(409, "Application is already paid.");
  const uploadedKinds = await Document.distinct("kind", { application: application._id });
  const requiredKinds = ["passportPhoto", "nameBoardPhoto", "aadhaarCard"];
  const missingKinds = requiredKinds.filter((kind) => !uploadedKinds.includes(kind));
  if (missingKinds.length) {
    throw new HttpError(409, "Upload all required registration documents before payment.", { missingKinds });
  }

  await createOrderResponse(req, res, {
    application,
    purpose: "APPLICATION",
    tier: application.subscriptionTier,
  });
}));

router.post("/membership/renewal-order", asyncHandler(async (req, res) => {
  const membership = await Membership.findOne({ owner: req.user._id, status: "ACTIVE" });
  if (!membership) throw new HttpError(404, "No active membership is available for renewal.");
  if (membership.tier !== "ORDINARY_ANNUAL") {
    throw new HttpError(409, "Lifetime Elite membership does not require annual renewal.");
  }
  const application = await MembershipApplication.findById(membership.application);
  if (!application) throw new HttpError(404, "Membership application not found.");
  const pendingOrder = await Payment.findOne({
    membership: membership._id,
    purpose: "RENEWAL",
    status: "CREATED",
    createdAt: { $gt: new Date(Date.now() - 15 * 60_000) },
  });
  if (pendingOrder) throw new HttpError(409, "A renewal payment order is already active.", { paymentId: pendingOrder.id });
  await Payment.updateMany(
    { membership: membership._id, purpose: "RENEWAL", status: "CREATED" },
    { $set: { status: "CANCELLED", processedAt: new Date() } }
  );
  await createOrderResponse(req, res, {
    application,
    membership,
    purpose: "RENEWAL",
    tier: membership.tier,
  });
}));

router.post("/membership/subscription-order", allowRoles("MEMBER", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const membership = await Membership.findOne({ owner: req.user._id, status: "ACTIVE" });
  if (!membership) throw new HttpError(404, "No active membership is available to upgrade.");
  if (membership.tier === "ELITE_LIFETIME") {
    throw new HttpError(409, "Elite Lifetime membership is already active.");
  }
  const application = await MembershipApplication.findById(membership.application);
  if (!application) throw new HttpError(404, "Membership application not found.");
  const pendingOrder = await Payment.findOne({
    membership: membership._id,
    purpose: "SUBSCRIPTION",
    status: "CREATED",
    createdAt: { $gt: new Date(Date.now() - 15 * 60_000) },
  });
  if (pendingOrder) throw new HttpError(409, "A subscription payment order is already active.", { paymentId: pendingOrder.id });
  await Payment.updateMany(
    { membership: membership._id, purpose: "SUBSCRIPTION", status: "CREATED" },
    { $set: { status: "CANCELLED", processedAt: new Date() } }
  );
  await createOrderResponse(req, res, {
    application,
    membership,
    purpose: "SUBSCRIPTION",
    tier: "ELITE_LIFETIME",
    description: "Elite Lifetime membership upgrade",
  });
}));

router.post("/branches/order", allowRoles("MEMBER", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    name: z.string().trim().min(2).max(160),
    category: z.enum(["MENS", "WOMENS"]),
    bedCapacity: z.number().int().min(5).max(5000),
    district: z.string().trim().min(2).max(80),
    area: z.string().trim().min(2).max(120),
    address: z.string().trim().min(10).max(500),
    pinCode: z.string().trim().regex(/^[1-9]\d{5}$/),
    contactNumber: z.string().trim().regex(/^[+\d\s()-]{10,16}$/),
    additionalInfo: z.string().trim().max(600).optional(),
  }), req.body);
  const membership = await Membership.findOne({
    owner: req.user._id,
    status: "ACTIVE",
  });
  if (!membership) throw new HttpError(403, "An active membership is required.");
  const application = await MembershipApplication.findById(membership.application);
  if (!application) throw new HttpError(404, "Membership application not found.");
  if (input.area === application.area) {
    throw new HttpError(400, "Branches in your registered area do not require a separate payment.");
  }
  const pending = await Payment.findOne({
    owner: req.user._id,
    purpose: "BRANCH",
    status: "CREATED",
    createdAt: { $gt: new Date(Date.now() - 15 * 60_000) },
  });
  if (pending) throw new HttpError(409, "A branch payment order is already active.", { paymentId: pending.id });
  await Payment.updateMany(
    { owner: req.user._id, purpose: "BRANCH", status: "CREATED" },
    { $set: { status: "CANCELLED", processedAt: new Date() } }
  );
  await createOrderResponse(req, res, {
    application,
    membership,
    purpose: "BRANCH",
    amountPaise: config.branchFeePaise,
    metadata: { branch: input },
    description: `Branch registration for ${input.name}`,
  });
}));

router.post("/:paymentId/cancel", asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    _id: req.params.paymentId,
    owner: req.user._id,
    provider: "RAZORPAY",
  });
  if (!payment) throw new HttpError(404, "Payment order not found.");
  if (payment.status === "SUCCESS") throw new HttpError(409, "A successful payment cannot be cancelled.");
  if (payment.status === "CREATED") {
    await settlePayment(payment, "CANCELLED");
  }
  res.json({
    paymentId: payment.id,
    status: "CANCELLED",
  });
}));

router.post("/razorpay/verify", asyncHandler(async (req, res) => {
  if (!config.razorpayKeyId || !config.razorpayKeySecret) {
    throw new HttpError(503, "Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
  }
  const input = parse(z.object({
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1),
  }), req.body);

  const payment = await Payment.findOne({ providerOrderId: input.razorpay_order_id, owner: req.user._id });
  if (!payment) throw new HttpError(404, "Payment order not found.");
  if (!verifyCheckoutSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) {
    throw new HttpError(400, "Razorpay payment signature is invalid.");
  }
  const providerPayment = await razorpayClient().payments.fetch(input.razorpay_payment_id);
  if (providerPayment.order_id !== payment.providerOrderId ||
      providerPayment.amount !== payment.amountPaise ||
      providerPayment.currency !== payment.currency) {
    throw new HttpError(400, "Payment details do not match the stored order.");
  }
  if (providerPayment.status === "authorized") {
    const pending = await settlePayment(payment, "PENDING", providerPayment.id);
    return res.status(202).json({
      paymentId: pending.id,
      status: "PENDING",
      applicationStatus: "PENDING_APPROVAL",
      hostelId: pending.metadata?.hostelId,
    });
  }
  if (providerPayment.status === "failed") {
    const failed = await settlePayment(payment, "FAILED", providerPayment.id);
    return res.status(402).json({
      paymentId: failed.id,
      status: "FAILED",
      applicationStatus: "PAYMENT_PENDING",
      hostelId: failed.metadata?.hostelId,
    });
  }
  if (providerPayment.status !== "captured") {
    throw new HttpError(409, "Payment is pending. Await the verified Razorpay webhook.");
  }
  if (!Number.isFinite(providerPayment.created_at)) {
    throw new HttpError(502, "Razorpay did not return the payment creation time.");
  }
  const settled = await settlePayment(
    payment,
    "SUCCESS",
    providerPayment.id,
    new Date(providerPayment.created_at * 1000)
  );
  res.json({
    paymentId: settled.id,
    status: settled.status,
    applicationStatus:
      settled.purpose === "RENEWAL"
        ? "APPROVED"
        : settled.purpose === "BRANCH"
          ? "BRANCH_PENDING_VERIFICATION"
          : "PENDING_APPROVAL",
    hostelId: settled.metadata?.hostelId,
  });
}));

async function handleWebhook(req, res, next) {
  try {
    if (!config.razorpayWebhookSecret) {
      throw new HttpError(503, "Razorpay webhook secret is not configured.");
    }
    const result = await processRazorpayWebhook(req.body, req.get("x-razorpay-signature"));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = { router, handleWebhook };

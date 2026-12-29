const crypto = require("node:crypto");
const mongoose = require("mongoose");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const { User, OtpRegistration, MembershipApplication } = require("../models");
const { config } = require("../config");
const {
  protect,
  allowRoles,
  issueSession,
  clearSessionCookies,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL_SECONDS,
} = require("../auth");
const { HttpError, asyncHandler, parse } = require("../http");
const { getUserProfile } = require("../userProfile");
const { sendRegistrationOtp, sendPasswordResetOtp } = require("../email");
const { createApiRateLimiter } = require("../rateLimit");

const router = express.Router();
const refreshLimiter = createApiRateLimiter(config.rateLimits.refresh);
const currentUserLimiter = createApiRateLimiter(config.rateLimits.currentUser);
const emailSchema = z.string().email().max(254).transform((v) => v.trim().toLowerCase());
const registrationSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
  ownerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[+\d\s()-]{10,16}$/),
});

function hashOtp(email, otp) {
  return crypto.createHmac("sha256", config.otpSecret).update(`${email}:${otp}`).digest("hex");
}

async function saveOtpForPending(registration) {
  const otp = crypto.randomInt(100000, 1000000).toString();
  registration.otpHash = hashOtp(registration.email, otp);
  registration.expiresAt = new Date(Date.now() + config.otpTtlMinutes * 60_000);
  registration.lastSentAt = new Date();
  registration.attempts = 0;
  await registration.save();
  return otp;
}

async function sendOtpForPending(registration, sendOtp = sendRegistrationOtp) {
  const otp = await saveOtpForPending(registration);
  await sendOtp(registration.email, otp);
}

async function verifyPendingOtp(pending, email, otp, expiredMessage, lockedMessage) {
  if (!pending || pending.expiresAt <= new Date()) {
    if (pending) await pending.deleteOne();
    throw new HttpError(400, expiredMessage);
  }
  if (pending.attempts >= 5) {
    await pending.deleteOne();
    throw new HttpError(429, lockedMessage);
  }
  const expected = Buffer.from(pending.otpHash, "hex");
  const received = Buffer.from(hashOtp(email, otp), "hex");
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    pending.attempts += 1;
    await pending.save();
    throw new HttpError(400, "Verification code is incorrect.");
  }
}

router.post("/register", asyncHandler(async (req, res) => {
  const data = parse(registrationSchema, req.body);
  if (await User.exists({ email: data.email })) {
    throw new HttpError(409, "An account already exists for this email.");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  let pending = await OtpRegistration.findOne({
    email: data.email,
    $or: [{ purpose: "REGISTRATION" }, { purpose: { $exists: false } }],
  }).select("+passwordHash +otpHash");
  if (pending && Date.now() - pending.lastSentAt.getTime() < config.otpResendSeconds * 1000) {
    throw new HttpError(429, "Please wait before requesting another verification code.");
  }
  if (!pending) {
    pending = new OtpRegistration({
      email: data.email,
      purpose: "REGISTRATION",
      passwordHash,
      ownerName: data.ownerName,
      phone: data.phone,
      otpHash: "pending",
      expiresAt: new Date(),
      lastSentAt: new Date(0),
    });
  } else {
    pending.passwordHash = passwordHash;
    pending.ownerName = data.ownerName;
    pending.phone = data.phone;
  }
  await sendOtpForPending(pending);
  res.status(202).json({
    message: "Verification code sent. It expires soon; verify it to activate your account.",
    email: data.email,
    expiresInSeconds: config.otpTtlMinutes * 60,
    resendAfterSeconds: config.otpResendSeconds,
  });
}));

router.post("/resend-otp", asyncHandler(async (req, res) => {
  const email = emailSchema.parse(req.body.email);
  const pending = await OtpRegistration.findOne({
    email,
    $or: [{ purpose: "REGISTRATION" }, { purpose: { $exists: false } }],
  }).select("+passwordHash +otpHash");
  if (!pending) throw new HttpError(404, "No pending registration exists for this email.");
  if (Date.now() - pending.lastSentAt.getTime() < config.otpResendSeconds * 1000) {
    throw new HttpError(429, "Please wait before requesting another verification code.");
  }
  await sendOtpForPending(pending);
  res.json({ message: "A new verification code was sent.", expiresInSeconds: config.otpTtlMinutes * 60 });
}));

router.post("/verify-otp", asyncHandler(async (req, res) => {
  const input = parse(z.object({
    email: emailSchema,
    otp: z.string().regex(/^\d{6}$/),
  }), req.body);
  const pending = await OtpRegistration.findOne({
    email: input.email,
    $or: [{ purpose: "REGISTRATION" }, { purpose: { $exists: false } }],
  }).select("+passwordHash +otpHash");
  await verifyPendingOtp(
    pending,
    input.email,
    input.otp,
    "Verification code is invalid or expired. Request a new code.",
    "Too many incorrect codes. Restart registration."
  );

  const user = await User.create({
    email: pending.email,
    passwordHash: pending.passwordHash,
    ownerName: pending.ownerName,
    phone: pending.phone,
    emailVerifiedAt: new Date(),
    role: "MEMBER",
  });
  await pending.deleteOne();
  issueSession(user, res);
  res.status(201).json({
    message: "Email verified and account created.",
    user: await getUserProfile(user),
  });
}));

router.post("/forgot-password", asyncHandler(async (req, res) => {
  const email = emailSchema.parse(req.body.email);
  const message = "If an active account exists for this email, follow the reset instructions sent to your inbox.";
  const user = await User.findOne({ email, status: "ACTIVE" }).select("_id");
  if (user) {
    let pending = await OtpRegistration.findOne({ email }).select("+otpHash");
    if (pending?.purpose === "PASSWORD_RESET") {
      if (
        Date.now() - pending.lastSentAt.getTime() <
          config.otpResendSeconds * 1000
      ) {
        return res.status(202).json({
          message,
          expiresInSeconds: config.otpTtlMinutes * 60,
          resendAfterSeconds: config.otpResendSeconds,
        });
      }

    }

    pending ??= new OtpRegistration({
        email,
        purpose: "PASSWORD_RESET",
        user: user._id,
        otpHash: "pending",
        expiresAt: new Date(),
        lastSentAt: new Date(0),
      });
    pending.purpose = "PASSWORD_RESET";
    pending.user = user._id;
    pending.passwordHash = undefined;
    pending.ownerName = undefined;
    pending.phone = undefined;
    const otp = await saveOtpForPending(pending);
    try {
      await sendPasswordResetOtp(email, otp);
    } catch (error) {
      console.error("[auth] Password reset email delivery failed:", error);
    }
  }

  res.status(202).json({
    message,
    expiresInSeconds: config.otpTtlMinutes * 60,
    resendAfterSeconds: config.otpResendSeconds,
  });
}));

router.post("/reset-password", asyncHandler(async (req, res) => {
  const input = parse(z.object({
    email: emailSchema,
    otp: z.string().regex(/^\d{6}$/),
    password: z.string().min(8).max(128),
  }), req.body);
  const pending = await OtpRegistration.findOne({
    email: input.email,
    purpose: "PASSWORD_RESET",
  }).select("+otpHash");
  if (!pending) {
    throw new HttpError(400, "Password reset code is invalid or expired.");
  }
  await verifyPendingOtp(
    pending,
    input.email,
    input.otp,
    "Password reset code is invalid or expired. Request a new code.",
    "Too many incorrect codes. Request a new code."
  );

  const consumed = await OtpRegistration.findOneAndDelete({
    _id: pending._id,
    email: input.email,
    purpose: "PASSWORD_RESET",
    otpHash: pending.otpHash,
  });
  if (!consumed) {
    throw new HttpError(400, "Password reset code is invalid or expired.");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.findOneAndUpdate(
    { _id: pending.user, email: input.email, status: "ACTIVE" },
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
    { returnDocument: "after" }
  );
  if (!user) {
    throw new HttpError(400, "Password reset code is invalid or expired.");
  }

  clearSessionCookies(res);
  res.json({ message: "Your password has been reset. Sign in with your new password." });
}));

router.post("/email-change/request", protect, allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const email = emailSchema.parse(req.body.email);
  if (email === req.user.email) throw new HttpError(400, "This is already your current email address.");
  if (await User.exists({ email })) throw new HttpError(409, "An account already exists for this email.");

  const pending = await OtpRegistration.findOne({
    email,
    $or: [{ purpose: "EMAIL_CHANGE" }, { purpose: { $exists: false } }],
  }).select("+otpHash");
  if (pending && pending.purpose !== "EMAIL_CHANGE") {
    throw new HttpError(409, "This email already has a pending verification.");
  }
  if (pending && String(pending.user ?? "") !== String(req.user._id)) {
    throw new HttpError(409, "This email is already being verified for another account.");
  }
  if (pending && Date.now() - pending.lastSentAt.getTime() < config.otpResendSeconds * 1000) {
    throw new HttpError(429, "Please wait before requesting another verification code.");
  }

  const verification = pending ?? new OtpRegistration({
    email,
    purpose: "EMAIL_CHANGE",
    user: req.user._id,
    expiresAt: new Date(),
    lastSentAt: new Date(0),
  });
  verification.purpose = "EMAIL_CHANGE";
  verification.user = req.user._id;
  await sendOtpForPending(verification);
  res.status(202).json({
    message: "Verification code sent to the new email address.",
    email,
    expiresInSeconds: config.otpTtlMinutes * 60,
    resendAfterSeconds: config.otpResendSeconds,
  });
}));

router.post("/email-change/verify", protect, allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    email: emailSchema,
    otp: z.string().regex(/^\d{6}$/),
  }), req.body);
  if (input.email === req.user.email) throw new HttpError(400, "This is already your current email address.");
  const pending = await OtpRegistration.findOne({
    email: input.email,
    purpose: "EMAIL_CHANGE",
    user: req.user._id,
  }).select("+otpHash");
  await verifyPendingOtp(
    pending,
    input.email,
    input.otp,
    "Verification code is invalid or expired. Request a new code.",
    "Too many incorrect codes. Request a new code."
  );
  const session = await mongoose.startSession();
  let updatedUser;
  try {
    await session.withTransaction(async () => {
      updatedUser = await User.findOneAndUpdate(
        { _id: req.user._id, email: req.user.email },
        { $set: { email: input.email, emailVerifiedAt: new Date() } },
        { returnDocument: "after", runValidators: true, session }
      );
      if (!updatedUser) {
        throw new HttpError(409, "Your account email changed. Reload your profile and try again.");
      }
      await MembershipApplication.updateMany(
        { user: updatedUser._id },
        { $set: { email: updatedUser.email } },
        { session }
      );
      await OtpRegistration.deleteOne({ _id: pending._id }, { session });
    });
  } finally {
    await session.endSession();
  }
  issueSession(updatedUser, res);
  res.json({ message: "Email address verified and updated.", user: await getUserProfile(updatedUser) });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const input = parse(z.object({ email: emailSchema, password: z.string().min(1).max(128) }), req.body);
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }
  if (user.status !== "ACTIVE") throw new HttpError(403, "This account is suspended.");
  issueSession(user, res);
  res.json({ user: await getUserProfile(user) });
}));

router.post("/refresh", (req, res, next) => {
  if (config.nodeEnv === "development") {
    console.debug("[auth] POST /api/v1/auth/refresh started");
    res.once("finish", () => {
      const state = res.statusCode < 400 ? "completed" : "failed";
      console.debug(`[auth] POST /api/v1/auth/refresh ${state} status=${res.statusCode}`);
    });
  }
  next();
}, refreshLimiter, asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE_NAME];
  if (!token) throw new HttpError(401, "Authentication required.");

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    clearSessionCookies(res);
    throw new HttpError(401, "Session is invalid or expired.");
  }

  const now = Math.floor(Date.now() / 1000);
  if (
    payload.tokenUse !== "refresh" ||
    !Number.isInteger(payload.authAt) ||
    now - payload.authAt >= REFRESH_TOKEN_TTL_SECONDS
  ) {
    clearSessionCookies(res);
    throw new HttpError(401, "Session is invalid or expired.");
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== "ACTIVE" || user.tokenVersion !== payload.ver) {
    clearSessionCookies(res);
    throw new HttpError(401, "Session is no longer active.");
  }

  issueSession(user, res, payload.authAt);
  res.json({ user: await getUserProfile(user) });
}));

router.post("/logout", protect, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  clearSessionCookies(res);
  res.status(204).end();
}));

router.get("/me", currentUserLimiter, protect, asyncHandler(async (req, res) => {
  res.json({ user: await getUserProfile(req.user) });
}));

module.exports = router;

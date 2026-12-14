const crypto = require("node:crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { User, OtpRegistration } = require("../models");
const { config } = require("../config");
const { protect, issueSession, COOKIE_NAME } = require("../auth");
const { HttpError, asyncHandler, parse } = require("../http");
const { sendRegistrationOtp } = require("../email");

const router = express.Router();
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

async function sendOtpForPending(registration) {
  const otp = crypto.randomInt(100000, 1000000).toString();
  registration.otpHash = hashOtp(registration.email, otp);
  registration.expiresAt = new Date(Date.now() + config.otpTtlMinutes * 60_000);
  registration.lastSentAt = new Date();
  registration.attempts = 0;
  await registration.save();
  await sendRegistrationOtp(registration.email, otp);
}

router.post("/register", asyncHandler(async (req, res) => {
  const data = parse(registrationSchema, req.body);
  if (await User.exists({ email: data.email })) {
    throw new HttpError(409, "An account already exists for this email.");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  let pending = await OtpRegistration.findOne({ email: data.email }).select("+passwordHash +otpHash");
  if (pending && Date.now() - pending.lastSentAt.getTime() < config.otpResendSeconds * 1000) {
    throw new HttpError(429, "Please wait before requesting another verification code.");
  }
  if (!pending) {
    pending = new OtpRegistration({
      email: data.email,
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
  const pending = await OtpRegistration.findOne({ email }).select("+passwordHash +otpHash");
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
  const pending = await OtpRegistration.findOne({ email: input.email }).select("+passwordHash +otpHash");
  if (!pending || pending.expiresAt <= new Date()) {
    if (pending) await pending.deleteOne();
    throw new HttpError(400, "Verification code is invalid or expired. Request a new code.");
  }
  if (pending.attempts >= 5) {
    await pending.deleteOne();
    throw new HttpError(429, "Too many incorrect codes. Restart registration.");
  }
  const expected = Buffer.from(pending.otpHash, "hex");
  const received = Buffer.from(hashOtp(input.email, input.otp), "hex");
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    pending.attempts += 1;
    await pending.save();
    throw new HttpError(400, "Verification code is incorrect.");
  }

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
    user: { id: user.id, email: user.email, ownerName: user.ownerName, role: user.role },
  });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const input = parse(z.object({ email: emailSchema, password: z.string().min(1).max(128) }), req.body);
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }
  if (user.status !== "ACTIVE") throw new HttpError(403, "This account is suspended.");
  issueSession(user, res);
  res.json({ user: { id: user.id, email: user.email, ownerName: user.ownerName, role: user.role } });
}));

router.post("/logout", protect, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: config.cookieSecure, sameSite: "lax", path: "/" });
  res.status(204).end();
}));

router.get("/me", protect, (req, res) => {
  res.json({
    user: {
      id: req.user.id, email: req.user.email, ownerName: req.user.ownerName,
      phone: req.user.phone, role: req.user.role, assignedAreas: req.user.assignedAreas,
    },
  });
});

module.exports = router;

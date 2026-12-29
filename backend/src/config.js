require("dotenv").config();

const path = require("node:path");

const nodeEnv = process.env.NODE_ENV || "development";
const legacyUploadDir = path.resolve(process.env.UPLOAD_DIR || "./storage/private");

const config = {
  nodeEnv,
  trustProxyHops: process.env.TRUST_PROXY_HOPS === undefined
    ? nodeEnv === "production" ? 1 : 0
    : Number(process.env.TRUST_PROXY_HOPS),
  redisUrl: process.env.REDIS_URL || "",
  redisKeyPrefix: process.env.RATE_LIMIT_REDIS_PREFIX || "tnhoa:rate-limit:",
  rateLimits: {
    general: Number(process.env.RATE_LIMIT_GENERAL || 300),
    login: Number(process.env.RATE_LIMIT_LOGIN || 10),
    registration: Number(process.env.RATE_LIMIT_REGISTRATION || 10),
    otp: Number(process.env.RATE_LIMIT_OTP || 5),
    passwordReset: Number(process.env.RATE_LIMIT_PASSWORD_RESET || 5),
    payment: Number(process.env.RATE_LIMIT_PAYMENT || 20),
    refresh: Number(process.env.RATE_LIMIT_REFRESH || 60),
    currentUser: Number(process.env.RATE_LIMIT_CURRENT_USER || 60),
  },
  port: Number(process.env.PORT || 4000),
  apiBaseUrl: process.env.API_BASE_URL || "http://192.168.1.14:4000",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://192.168.1.14:3000",
  adminOrigin: process.env.ADMIN_ORIGIN || "http://localhost:3001",
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  otpSecret: process.env.OTP_SECRET,
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || "15m",
  cookieSecure: process.env.COOKIE_SECURE === "true",
  otpDeliveryMode: process.env.OTP_DELIVERY_MODE || "console",
  otpTtlMinutes: Number(process.env.OTP_TTL_MINUTES || 10),
  otpResendSeconds: Number(process.env.OTP_RESEND_SECONDS || 60),
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  mailFrom: process.env.MAIL_FROM || "TNHOA <no-reply@tnhoa.in>",
  paymentMode: "razorpay",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID,
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET,
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  ordinaryFeePaise: Number(process.env.ORDINARY_MEMBERSHIP_FEE_PAISE || 300000),
  eliteFeePaise: Number(process.env.ELITE_MEMBERSHIP_FEE_PAISE || 2000000),
  branchFeePaise: Number(process.env.BRANCH_REGISTRATION_FEE_PAISE || 300000),
  uploadRoot: path.resolve(
    __dirname,
    "..",
    process.env.UPLOAD_ROOT || "uploads"
  ),
  legacyUploadDir,
  uploadDir: legacyUploadDir,
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 10),
};

function validateConfig() {
  if (!Number.isInteger(config.trustProxyHops) || config.trustProxyHops < 0) {
    throw new Error("TRUST_PROXY_HOPS must be a non-negative whole number.");
  }
  if (config.trustProxyHops > 3) {
    throw new Error("TRUST_PROXY_HOPS must not exceed 3.");
  }
  for (const [name, limit] of Object.entries(config.rateLimits)) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error(`RATE_LIMIT_${name.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()} must be a positive whole number.`);
    }
  }
  if (!Number.isInteger(config.maxUploadMb) || config.maxUploadMb < 1) {
    throw new Error("MAX_UPLOAD_MB must be a positive whole number.");
  }
  if (!config.mongoUri) throw new Error("MONGODB_URI must be configured.");
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }
  if (!config.otpSecret || config.otpSecret.length < 32) {
    throw new Error("OTP_SECRET must contain at least 32 characters.");
  }
  if (config.nodeEnv === "production") {
    if (config.otpDeliveryMode !== "smtp") {
      throw new Error("Production requires OTP_DELIVERY_MODE=smtp.");
    }
    if (!config.smtpHost || !config.smtpUser || !config.smtpPass) {
      throw new Error("Production SMTP credentials are required.");
    }
    if (!config.cookieSecure) {
      throw new Error("Production requires COOKIE_SECURE=true.");
    }
  }
}

module.exports = { config, validateConfig };

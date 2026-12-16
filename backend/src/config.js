require("dotenv").config();

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4000),
  apiBaseUrl: process.env.API_BASE_URL || "http://192.168.1.10:4000",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://192.168.1.10:3000",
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
  paymentMode: process.env.PAYMENT_MODE || "dummy",
  allowDummyPayments: process.env.ALLOW_DUMMY_PAYMENTS === "true",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID,
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET,
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  ordinaryFeePaise: Number(process.env.ORDINARY_MEMBERSHIP_FEE_PAISE || 300000),
  eliteFeePaise: Number(process.env.ELITE_MEMBERSHIP_FEE_PAISE || 2000000),
  branchFeePaise: Number(process.env.BRANCH_REGISTRATION_FEE_PAISE || 300000),
  uploadDir: process.env.UPLOAD_DIR || "./storage/private",
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 10),
};

function validateConfig() {
  if (!config.mongoUri) throw new Error("MONGODB_URI must be configured.");
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  }
  if (!config.otpSecret || config.otpSecret.length < 32) {
    throw new Error("OTP_SECRET must contain at least 32 characters.");
  }
  if (!["dummy", "razorpay"].includes(config.paymentMode)) {
    throw new Error("PAYMENT_MODE must be 'dummy' or 'razorpay'.");
  }
  if (config.paymentMode === "razorpay" &&
      (!config.razorpayKeyId || !config.razorpayKeySecret || !config.razorpayWebhookSecret)) {
    throw new Error("Razorpay key ID, key secret, and webhook secret are required.");
  }
  if (config.nodeEnv === "production") {
    if (config.otpDeliveryMode !== "smtp") {
      throw new Error("Production requires OTP_DELIVERY_MODE=smtp.");
    }
    if (!config.smtpHost || !config.smtpUser || !config.smtpPass) {
      throw new Error("Production SMTP credentials are required.");
    }
    if (config.paymentMode !== "razorpay" && !config.allowDummyPayments) {
      throw new Error("Production requires Razorpay unless dummy payments are explicitly enabled.");
    }
    if (!config.cookieSecure) {
      throw new Error("Production requires COOKIE_SECURE=true.");
    }
  }
}

module.exports = { config, validateConfig };

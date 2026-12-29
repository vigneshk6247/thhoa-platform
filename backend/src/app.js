const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const YAML = require("yaml");
const mongoose = require("mongoose");
const { config } = require("./config");
const { HttpError } = require("./http");
const {
  createApiRateLimiter,
  createIpRateLimiter,
  createSensitiveRateLimiter,
  getRateLimitViolations,
} = require("./rateLimit");
const authRoutes = require("./routes/auth");
const applicationRoutes = require("./routes/applications");
const { router: paymentRoutes, handleWebhook } = require("./routes/payments");
const hostelRoutes = require("./routes/hostels");
const meetingRoutes = require("./routes/meetings");
const eventRoutes = require("./routes/events");
const portalRoutes = require("./routes/portal");
const publicRoutes = require("./routes/public");

const app = express();
const api = express.Router();
const openapiPath = path.resolve(__dirname, "..", "openapi.yaml");
const openapiDocument = YAML.parse(fs.readFileSync(openapiPath, "utf8"));
const allowedOrigins = [
  ...config.frontendOrigin
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
  ...config.adminOrigin
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),

  // Local frontend
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",

  // Production frontend - replace with your actual domain
  "https://tnhoa.in",
  "https://admin.tnhoa.in",
  "https://tnthoa.viduthii.com",
];

app.set("trust proxy", config.trustProxyHops);
app.disable("x-powered-by");
app.use("/api-docs", helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(openapiDocument, {
  explorer: true,
  customSiteTitle: "TNHOA API — Swagger",
}));
app.use(helmet());
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests without an Origin header
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error("Request origin is not allowed.")
      );
    },
    credentials: true,
  })
);
app.use((req, res, next) => {
  const origin = req.get("origin");
  const safeMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (!safeMethod && origin && !allowedOrigins.includes(origin)) {
    return next(new HttpError(403, "Request origin is not allowed."));
  }
  next();
});
app.use(cookieParser());
app.use("/api/v1/payments/razorpay/webhook", express.raw({ type: "application/json", limit: "1mb" }), handleWebhook);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "degraded",
    database: connected ? "connected" : "disconnected",
    rateLimitViolations: getRateLimitViolations().reduce((total, item) => total + item.count, 0),
    timestamp: new Date().toISOString(),
  });
});
app.get("/api-docs.json", (req, res) => res.json(openapiDocument));

let authMeRequestCount = 0;
app.use("/api/v1/auth/me", (req, res, next) => {
  if (config.nodeEnv === "development" && req.method === "GET") {
    authMeRequestCount += 1;
    console.debug(`[auth] GET /api/v1/auth/me request #${authMeRequestCount}`);
  }
  next();
});

const generalLimiter = createApiRateLimiter(config.rateLimits.general);
const registrationIpLimiter = createIpRateLimiter(config.rateLimits.registration);
const registrationLimiter = createSensitiveRateLimiter(config.rateLimits.registration);
const otpIpLimiter = createIpRateLimiter(config.rateLimits.otp);
const otpLimiter = createSensitiveRateLimiter(config.rateLimits.otp);
const loginIpLimiter = createIpRateLimiter(config.rateLimits.login);
const loginLimiter = createSensitiveRateLimiter(config.rateLimits.login);
const emailChangeRequestLimiter = createSensitiveRateLimiter(config.rateLimits.otp);
const emailChangeVerificationLimiter = createSensitiveRateLimiter(config.rateLimits.otp);
const passwordResetIpLimiter = createIpRateLimiter(config.rateLimits.passwordReset);
const passwordResetLimiter = createSensitiveRateLimiter(config.rateLimits.passwordReset);
const paymentLimiter = createApiRateLimiter(config.rateLimits.payment);

app.use("/api/v1", generalLimiter);
api.use("/auth/register", registrationIpLimiter, registrationLimiter);
api.use("/auth/verify-otp", otpIpLimiter, otpLimiter);
api.use("/auth/resend-otp", otpIpLimiter, otpLimiter);
api.use("/auth/email-change/request", emailChangeRequestLimiter);
api.use("/auth/email-change/verify", emailChangeVerificationLimiter);
api.use("/auth/forgot-password", passwordResetIpLimiter, passwordResetLimiter);
api.use("/auth/reset-password", passwordResetIpLimiter, passwordResetLimiter);
api.use("/auth/login", loginIpLimiter, loginLimiter);
api.use("/auth", authRoutes);
api.use("/applications", applicationRoutes);
api.use("/payments", paymentLimiter, paymentRoutes);
api.use("/hostels", hostelRoutes);
api.use("/meetings", meetingRoutes);
api.use("/events", eventRoutes);
api.use("/public", publicRoutes);
api.use("/", portalRoutes);
app.use("/api/v1", api);

app.use((req, res, next) => next(new HttpError(404, "Route not found.")));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.name === "ZodError") {
    return res.status(400).json({ error: "Validation failed.", details: error.flatten() });
  }
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: error.message || "Uploaded file exceeds the configured size limit." });
  }
  if (error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_PART_COUNT") {
    return res.status(400).json({ error: "The upload contains too many files or an unexpected file field." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ error: "Validation failed.", details: error.message });
  }
  if (error.name === "CastError") return res.status(400).json({ error: "Invalid resource identifier." });
  if (error.code === 11000) return res.status(409).json({ error: "A record with this value already exists." });
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status >= 500 ? "Internal server error." : error.message,
    ...(error.details ? { details: error.details } : {}),
  });
});

module.exports = app;

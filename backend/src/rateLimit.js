const { isIP } = require("node:net");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { config } = require("./config");

const ACCESS_COOKIE_NAME = "tnhoa_access";
const REFRESH_COOKIE_NAME = "tnhoa_refresh";
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function getApiRateLimitKey(req) {
  const authorization = req.get?.("authorization");
  const bearer = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : undefined;
  const tokens = [
    req.cookies?.[ACCESS_COOKIE_NAME],
    req.cookies?.[REFRESH_COOKIE_NAME],
    bearer,
  ].filter(Boolean);

  for (const token of tokens) {
    try {
      const payload = jwt.verify(token, config.jwtSecret, {
        ignoreExpiration: true,
      });
      if (
        typeof payload.sub === "string" &&
        payload.sub.length > 0 &&
        (payload.tokenUse === undefined ||
          payload.tokenUse === "access" ||
          payload.tokenUse === "refresh")
      ) {
        return `user:${payload.sub}`;
      }
    } catch {
      // Invalid or absent credentials are grouped by the client IP below.
    }
  }

  if (!req.ip || !isIP(req.ip)) {
    throw new Error("Express did not provide a valid client IP for rate limiting.");
  }
  return `ip:${req.ip}`;
}

function rateLimitHandler(req, res) {
  if (config.nodeEnv === "development") {
    const endpoint = `${req.baseUrl ?? ""}${req.path ?? ""}` || req.originalUrl;
    console.warn(`[rate-limit] ${req.method} ${endpoint} rejected`);
  }
  res.status(429).send("Too many requests, please try again later.");
}

function createApiRateLimiter(limit, keyGenerator = getApiRateLimitKey) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    keyGenerator,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
  });
}

function createIpRateLimiter(limit) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
  });
}

module.exports = {
  createApiRateLimiter,
  createIpRateLimiter,
  getApiRateLimitKey,
};

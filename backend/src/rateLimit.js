const { isIP } = require("node:net");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { config } = require("./config");
let Redis;
try {
  Redis = require("ioredis");
} catch {
  Redis = null;
}

const ACCESS_COOKIE_NAME = "tnhoa_access";
const REFRESH_COOKIE_NAME = "tnhoa_refresh";
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const violationCounts = new Map();
let redisClient;

function getRedisClient() {
  if (!config.redisUrl || !Redis) return null;
  if (!redisClient) {
    redisClient = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      lazyConnect: true,
    });
    redisClient.on("error", (error) => {
      console.error("[rate-limit] Redis unavailable; falling back to memory:", error.message);
    });
  }
  return redisClient;
}

class RedisRateLimitStore {
  constructor(prefix, windowMs) {
    this.prefix = prefix;
    this.windowMs = windowMs;
  }

  async init() {
    const client = getRedisClient();
    if (!client) return;
    try {
      await client.connect();
    } catch (error) {
      console.error("[rate-limit] Redis connection failed:", error.message);
    }
  }

  async increment(key) {
    const client = getRedisClient();
    if (!client || client.status !== "ready") {
      return this.incrementFallback(key);
    }
    try {
      const redisKey = `${this.prefix}${key}`;
      const count = await client.incr(redisKey);
      if (count === 1) await client.pexpire(redisKey, this.windowMs);
      let resetTime = new Date(Date.now() + this.windowMs);
      const ttl = await client.pttl(redisKey);
      if (ttl > 0) resetTime = new Date(Date.now() + ttl);
      return { totalHits: count, resetTime };
    } catch (error) {
      console.error("[rate-limit] Redis increment failed; falling back to memory:", error.message);
      return this.incrementFallback(key);
    }
  }

  incrementFallback(key) {
    const now = Date.now();
    const state = this.fallback?.get(key);
    if (!state || state.resetTime.getTime() <= now) {
      const resetTime = new Date(now + this.windowMs);
      this.ensureFallback().set(key, { totalHits: 1, resetTime });
      return { totalHits: 1, resetTime };
    }
    state.totalHits += 1;
    return { totalHits: state.totalHits, resetTime: state.resetTime };
  }

  ensureFallback() {
    if (!this.fallback) this.fallback = new Map();
    return this.fallback;
  }

  async decrement(key) {
    const client = getRedisClient();
    if (client?.status === "ready") {
      await client.decr(`${this.prefix}${key}`);
    } else {
      const state = this.fallback?.get(key);
      if (state?.totalHits > 0) state.totalHits -= 1;
    }
  }

  async resetKey(key) {
    const client = getRedisClient();
    if (client?.status === "ready") await client.del(`${this.prefix}${key}`);
    this.fallback?.delete(key);
  }

  async resetAll() {
    const client = getRedisClient();
    if (client?.status === "ready") {
      const keys = await client.keys(`${this.prefix}*`);
      if (keys.length) await client.del(keys);
    }
    this.fallback?.clear();
  }
}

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
  const key = req.rateLimitKey || req.ip || "unknown";
  const violation = violationCounts.get(key) || { count: 0, lastSeen: null };
  violation.count += 1;
  violation.lastSeen = new Date();
  violationCounts.set(key, violation);
  console.warn("[rate-limit] request rejected", {
    key,
    method: req.method,
    path: req.originalUrl,
    ip: req.ip,
    retryAfterSeconds: req.rateLimit?.resetTime
      ? Math.max(1, Math.ceil((req.rateLimit.resetTime.getTime() - Date.now()) / 1000))
      : undefined,
  });
  if (config.nodeEnv === "development") {
    const endpoint = `${req.baseUrl ?? ""}${req.path ?? ""}` || req.originalUrl;
    console.warn(`[rate-limit] ${req.method} ${endpoint} rejected`);
  }
  const retryAfterSeconds = req.rateLimit?.resetTime
    ? Math.max(1, Math.ceil((req.rateLimit.resetTime.getTime() - Date.now()) / 1000))
    : Math.ceil(RATE_LIMIT_WINDOW_MS / 1000);
  res.set("Retry-After", String(retryAfterSeconds));
  res.status(429).json({
    error: "Too many requests. Please try again later.",
    code: "RATE_LIMITED",
    retryAfterSeconds,
  });
}

function createApiRateLimiter(limit, keyGenerator = getApiRateLimitKey) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    keyGenerator,
    store: config.redisUrl ? new RedisRateLimitStore(config.redisKeyPrefix, RATE_LIMIT_WINDOW_MS) : undefined,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
  });
}

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function getSensitiveRateLimitKey(req) {
  const email = normalizeEmail(req.body?.email);
  const ip = getApiRateLimitKey(req);
  return email ? `${ip}:email:${email}` : ip;
}

function createSensitiveRateLimiter(limit) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    keyGenerator: getSensitiveRateLimitKey,
    store: config.redisUrl ? new RedisRateLimitStore(`${config.redisKeyPrefix}sensitive:`, RATE_LIMIT_WINDOW_MS) : undefined,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
  });
}

function createIpRateLimiter(limit) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    store: config.redisUrl ? new RedisRateLimitStore(`${config.redisKeyPrefix}ip:`, RATE_LIMIT_WINDOW_MS) : undefined,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: rateLimitHandler,
  });
}

function getRateLimitViolations() {
  return [...violationCounts.entries()].map(([key, value]) => ({
    key,
    count: value.count,
    lastSeen: value.lastSeen,
  }));
}

module.exports = {
  createApiRateLimiter,
  createIpRateLimiter,
  createSensitiveRateLimiter,
  getSensitiveRateLimitKey,
  getApiRateLimitKey,
  getRateLimitViolations,
};

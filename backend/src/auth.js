const jwt = require("jsonwebtoken");
const { User } = require("./models");
const { config } = require("./config");
const { HttpError, asyncHandler } = require("./http");

const COOKIE_NAME = "tnhoa_access";
const REFRESH_COOKIE_NAME = "tnhoa_refresh";
const REFRESH_COOKIE_PATH = "/api/v1/auth/refresh";
const REFRESH_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

const protect = asyncHandler(async (req, res, next) => {
  const header = req.get("authorization");
  const bearer = header && header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = req.cookies[COOKIE_NAME] || bearer;
  if (!token) throw new HttpError(401, "Authentication required.");

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, "Session is invalid or expired.");
  }
  if (payload.tokenUse && payload.tokenUse !== "access") {
    throw new HttpError(401, "Session is invalid or expired.");
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== "ACTIVE" || user.tokenVersion !== payload.ver) {
    throw new HttpError(401, "Session is no longer active.");
  }
  req.user = user;
  next();
});

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, "You do not have permission to perform this action."));
    }
    next();
  };
}


function getSessionCookieOptions(path, maxAge) {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSecure ? "none" : "lax",
    maxAge,
    path,
  };
}

function clearSessionCookies(res) {
  res.clearCookie(
    COOKIE_NAME,
    getSessionCookieOptions("/", undefined)
  );

  res.clearCookie(
    REFRESH_COOKIE_NAME,
    getSessionCookieOptions(REFRESH_COOKIE_PATH, undefined)
  );
}

function issueSession(user, res, authAt = Math.floor(Date.now() / 1000)) {
  const token = jwt.sign(
    {
      sub: String(user._id),
      ver: user.tokenVersion,
      role: user.role,
      tokenUse: "access",
    },
    config.jwtSecret,
    { expiresIn: config.accessTokenTtl }
  );

  const refreshToken = jwt.sign(
    {
      sub: String(user._id),
      ver: user.tokenVersion,
      tokenUse: "refresh",
      authAt,
    },
    config.jwtSecret,
    { expiresIn: REFRESH_TOKEN_TTL_SECONDS }
  );

  const maxAge = 15 * 60 * 1000;

  res.cookie(
    COOKIE_NAME,
    token,
    getSessionCookieOptions("/", maxAge)
  );

  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    getSessionCookieOptions(
      REFRESH_COOKIE_PATH,
      REFRESH_COOKIE_MAX_AGE_MS
    )
  );
}


module.exports = {
  protect,
  allowRoles,
  issueSession,
  clearSessionCookies,
  COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_COOKIE_MAX_AGE_MS,
  REFRESH_TOKEN_TTL_SECONDS,
};

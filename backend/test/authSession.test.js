const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const {
  protect,
  issueSession,
  COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_COOKIE_MAX_AGE_MS,
} = require("../src/auth");
const { config } = require("../src/config");

function createResponse() {
  const cookies = new Map();
  return {
    cookies,
    cookie(name, value, options) {
      cookies.set(name, { value, options });
    },
  };
}

test("issueSession creates access and path-scoped refresh cookies", () => {
  const user = {
    _id: "member-user-id",
    tokenVersion: 4,
    role: "MEMBER",
  };
  const response = createResponse();

  issueSession(user, response);

  const accessCookie = response.cookies.get(COOKIE_NAME);
  const refreshCookie = response.cookies.get(REFRESH_COOKIE_NAME);
  const access = jwt.verify(accessCookie.value, config.jwtSecret);
  const refresh = jwt.verify(refreshCookie.value, config.jwtSecret);

  assert.equal(access.sub, user._id);
  assert.equal(access.tokenUse, "access");
  assert.equal(refresh.sub, user._id);
  assert.equal(refresh.tokenUse, "refresh");
  assert.equal(refresh.ver, user.tokenVersion);
  assert.ok(Math.abs(refresh.authAt - access.iat) <= 1);
  assert.equal(refreshCookie.options.httpOnly, true);
  assert.equal(refreshCookie.options.maxAge, REFRESH_COOKIE_MAX_AGE_MS);
  assert.equal(refreshCookie.options.path, REFRESH_COOKIE_PATH);
});

test("protect rejects refresh tokens even if supplied as access credentials", async () => {
  const response = createResponse();
  issueSession(
    { _id: "member-user-id", tokenVersion: 4, role: "MEMBER" },
    response
  );
  const request = {
    get: () => undefined,
    cookies: {
      [COOKIE_NAME]: response.cookies.get(REFRESH_COOKIE_NAME).value,
    },
  };

  const error = await new Promise((resolve) => {
    protect(request, {}, resolve);
  });

  assert.equal(error.status, 401);
});

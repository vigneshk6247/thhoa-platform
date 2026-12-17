const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const { config } = require("../src/config");
const { COOKIE_NAME, issueSession } = require("../src/auth");
const { getApiRateLimitKey } = require("../src/rateLimit");

function sessionCookie(userId) {
  const response = {
    cookie(name, value) {
      if (name === COOKIE_NAME) this.accessToken = value;
    },
  };
  issueSession(
    { _id: userId, tokenVersion: 0, role: "MEMBER" },
    response
  );
  return `${COOKIE_NAME}=${response.accessToken}`;
}

test("API rate-limit keys isolate signed-in users and retain IP fallback", () => {
  const expiredAccess = jwt.sign(
    { sub: "member-1", tokenUse: "access" },
    config.jwtSecret,
    { expiresIn: -1 }
  );
  const request = {
    cookies: { [COOKIE_NAME]: expiredAccess },
    get: () => undefined,
    ip: "192.0.2.10",
  };
  assert.equal(getApiRateLimitKey(request), "user:member-1");

  assert.equal(
    getApiRateLimitKey({
      cookies: { [COOKIE_NAME]: "invalid" },
      get: () => undefined,
      ip: "192.0.2.10",
    }),
    "ip:192.0.2.10"
  );
});

test("auth/me has a bounded IP fallback when no valid session token is present", async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let limitedResponse;
  const originalDebug = console.debug;
  console.debug = () => {};

  try {
    for (let attempt = 0; attempt < 61; attempt += 1) {
      const response = await fetch(`${origin}/api/v1/auth/me`, {
        headers: { cookie: `${COOKIE_NAME}=invalid` },
      });
      if (response.status === 429) {
        limitedResponse = response;
        break;
      }
      assert.equal(response.status, 401);
    }

    assert.ok(limitedResponse, "the 61st auth/me request should be rate limited");
    assert.match(await limitedResponse.text(), /Too many requests/);
    assert.ok(limitedResponse.headers.get("ratelimit"));
  } finally {
    console.debug = originalDebug;
    await new Promise((resolve) => server.close(resolve));
  }
});

test("global API limiter returns standard headers and separates users behind one IP", async () => {
  assert.equal(app.get("trust proxy"), config.trustProxyHops);
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const firstUserCookie = sessionCookie("rate-limited-member");
  let limitedResponse;

  try {
    for (let attempt = 0; attempt < 301; attempt += 1) {
      const response = await fetch(
        `${origin}/api/v1/public/membership/plans`,
        { headers: { cookie: firstUserCookie } }
      );
      if (response.status === 429) {
        limitedResponse = response;
        break;
      }
      assert.equal(response.status, 200);
    }

    assert.ok(limitedResponse, "the 301st request should be rate limited");
    assert.match(await limitedResponse.text(), /Too many requests/);
    assert.ok(
      limitedResponse.headers.get("ratelimit") ||
        limitedResponse.headers.get("ratelimit-policy"),
      "rate-limit response should include standard headers"
    );

    const otherUserResponse = await fetch(
      `${origin}/api/v1/public/membership/plans`,
      { headers: { cookie: sessionCookie("another-member") } }
    );
    assert.equal(otherUserResponse.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

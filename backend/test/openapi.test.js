const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const YAML = require("yaml");
const { once } = require("node:events");
const filename = path.resolve(__dirname, "..", "openapi.yaml");
const spec = YAML.parse(fs.readFileSync(filename, "utf8"));

test("Swagger document parses and includes the primary workflows", () => {
  assert.equal(spec.openapi, "3.0.3");
  for (const endpoint of [
    "/api/v1/auth/register",
    "/api/v1/auth/verify-otp",
    "/api/v1/auth/email-change/request",
    "/api/v1/auth/email-change/verify",
    "/api/v1/applications",
    "/api/v1/payments/applications/{applicationId}/order",
    "/api/v1/payments/razorpay/webhook",
    "/api/v1/hostels",
    "/api/v1/meetings",
    "/api/v1/me/profile-photo",
    "/api/v1/admin/state-admins",
    "/api/v1/public/enquiries",
    "/api/v1/public/districts",
  ]) {
    assert.ok(spec.paths[endpoint], `Swagger missing ${endpoint}`);
  }
  const createArea = spec.paths["/api/v1/admin/areas"].post.requestBody.content["application/json"].schema;
  const updateArea = spec.paths["/api/v1/admin/areas/{areaId}"].patch.requestBody.content["application/json"].schema;
  assert.equal(createArea.properties.pincode.pattern, "^[1-9][0-9]{5}$");
  assert.equal(updateArea.properties.pincode.pattern, "^[1-9][0-9]{5}$");
  for (const [route, pathItem] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (!["get", "post", "put", "patch", "delete"].includes(method)) continue;
      const declared = (operation.parameters || [])
        .filter((parameter) => parameter.in === "path")
        .map((parameter) => parameter.name);
      for (const [, parameter] of route.matchAll(/\{([^}]+)\}/g)) {
        assert.ok(declared.includes(parameter), `${method.toUpperCase()} ${route} must declare path parameter ${parameter}`);
      }
    }
  }
});

test("Express app serves the Swagger UI and API definition", async () => {
  const app = require("../src/app");
  assert.equal(typeof app, "function");
  const server = app.listen(0);
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const [page, document, health, membershipPlans] = await Promise.all([
      fetch(`${origin}/api-docs/`),
      fetch(`${origin}/api-docs.json`),
      fetch(`${origin}/health`),
      fetch(`${origin}/api/v1/public/membership/plans`),
    ]);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /TNHOA API — Swagger/);
    assert.equal(document.status, 200);
    assert.equal((await document.json()).openapi, "3.0.3");
    assert.equal(health.status, 503);
    assert.equal(membershipPlans.status, 200);
    assert.equal((await membershipPlans.json()).currency, "INR");

    const verifyResponses = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      verifyResponses.push(
        await fetch(`${origin}/api/v1/auth/verify-otp`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "member@example.com", otp: "12345" }),
        })
      );
    }
    assert.ok(
      verifyResponses.every((response) => response.status === 400),
      "OTP verification requests should not consume the login/register rate-limit quota"
    );
  } finally {
    server.close();
  }
});

test("every declared Express route has an OpenAPI operation", () => {
  const mounts = {
    auth: "/api/v1/auth",
    applications: "/api/v1/applications",
    payments: "/api/v1/payments",
    hostels: "/api/v1/hostels",
    meetings: "/api/v1/meetings",
    events: "/api/v1/events",
    portal: "/api/v1",
    public: "/api/v1/public",
  };
  for (const [file, mount] of Object.entries(mounts)) {
    const source = fs.readFileSync(path.resolve(__dirname, "..", "src", "routes", `${file}.js`), "utf8");
    const routePattern = /router\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/g;
    for (const [, method, route] of source.matchAll(routePattern)) {
      const fullPath = (mount + (route === "/" ? "" : route)).replace(/:([A-Za-z0-9_]+)/g, "{$1}");
      assert.ok(spec.paths[fullPath]?.[method], `Swagger missing ${method.toUpperCase()} ${fullPath}`);
    }
  }
  assert.ok(spec.paths["/api/v1/payments/razorpay/webhook"]?.post);
});

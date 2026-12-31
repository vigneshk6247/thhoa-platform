const test = require("node:test");
const assert = require("node:assert/strict");
const { hasAreaNameConflict, normalizeAreaName } = require("../src/areaNames");

test("area names compare consistently across case, spacing, and Unicode forms", () => {
  assert.equal(normalizeAreaName("  TESTING   AREA "), "testing area");
  assert.equal(normalizeAreaName("Cafe\u0301"), normalizeAreaName("Café"));
});

test("duplicate area names are scoped to normalized district names", () => {
  const existing = [
    { id: "area-1", district: "North District", name: "Testing" },
    { id: "area-2", district: "North District", name: "North" },
  ];

  assert.equal(hasAreaNameConflict(" testing ", " north  district ", existing), true);
  assert.equal(hasAreaNameConflict("testing", "North District", existing, "area-1"), false);
  assert.equal(hasAreaNameConflict("testing", "South District", existing), false);
  assert.equal(hasAreaNameConflict("South", "North District", existing, "area-1"), false);
});

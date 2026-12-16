const test = require("node:test");
const assert = require("node:assert/strict");
const { hasAreaNameConflict, normalizeAreaName } = require("../src/areaNames");

test("area names compare consistently across case, spacing, and Unicode forms", () => {
  assert.equal(normalizeAreaName("  TESTING   AREA "), "testing area");
  assert.equal(normalizeAreaName("Cafe\u0301"), normalizeAreaName("Café"));
});

test("duplicate area names are rejected while editing their existing record remains allowed", () => {
  const existing = [
    { id: "area-1", name: "Testing" },
    { id: "area-2", name: "North" },
  ];

  assert.equal(hasAreaNameConflict(" testing ", existing), true);
  assert.equal(hasAreaNameConflict("testing", existing, "area-1"), false);
  assert.equal(hasAreaNameConflict("South", existing, "area-1"), false);
});

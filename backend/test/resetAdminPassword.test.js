const test = require("node:test");
const assert = require("node:assert/strict");
const { validateNewPassword } = require("../src/scripts/reset-admin-password");

test("administrator password reset requires a matching 12-character password", () => {
  assert.doesNotThrow(() => validateNewPassword("New-unique-pass-123", "New-unique-pass-123"));
  assert.throws(() => validateNewPassword("short", "short"), /between 12 and 128/);
  assert.throws(
    () => validateNewPassword("New-unique-pass-123", "Different-unique-pass-123"),
    /do not match/,
  );
});

process.env.JWT_SECRET = "test-jwt-secret-".padEnd(48, "x");
process.env.OTP_SECRET = "test-otp-secret-".padEnd(48, "x");
process.env.RAZORPAY_KEY_SECRET = "test-razorpay-secret";
process.env.ORDINARY_MEMBERSHIP_FEE_PAISE = "300000";
process.env.ELITE_MEMBERSHIP_FEE_PAISE = "2000000";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getAmountForTier,
  createCheckoutSignature,
  verifyCheckoutSignature,
} = require("../src/payments");
const { getReminderStage } = require("../src/jobs");

test("membership fees are returned in paise from server configuration", () => {
  assert.equal(getAmountForTier("ORDINARY_ANNUAL"), 300000);
  assert.equal(getAmountForTier("ELITE_LIFETIME"), 2000000);
});

test("Razorpay checkout signature only verifies the exact order/payment pair", () => {
  const signature = createCheckoutSignature("order_123", "pay_456");
  assert.equal(verifyCheckoutSignature("order_123", "pay_456", signature), true);
  assert.equal(verifyCheckoutSignature("order_other", "pay_456", signature), false);
  assert.equal(verifyCheckoutSignature("order_123", "pay_456", "bad"), false);
});

test("license reminders progress through once-per-stage thresholds", () => {
  const now = new Date("2026-01-01T10:00:00.000Z");
  assert.equal(getReminderStage(new Date("2026-01-31T12:00:00.000Z"), now).stage, "30_DAY");
  assert.equal(getReminderStage(new Date("2026-01-07T12:00:00.000Z"), now).stage, "7_DAY");
  assert.equal(getReminderStage(new Date("2026-01-02T12:00:00.000Z"), now).stage, "1_DAY");
  assert.equal(getReminderStage(new Date("2025-12-31T12:00:00.000Z"), now).stage, "EXPIRED");
  assert.equal(getReminderStage(new Date("2026-02-02T12:00:00.000Z"), now), null);
});

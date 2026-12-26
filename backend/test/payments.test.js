process.env.JWT_SECRET = "test-jwt-secret-".padEnd(48, "x");
process.env.OTP_SECRET = "test-otp-secret-".padEnd(48, "x");
process.env.RAZORPAY_KEY_SECRET = "test-razorpay-secret";
process.env.ORDINARY_MEMBERSHIP_FEE_PAISE = "300000";
process.env.ELITE_MEMBERSHIP_FEE_PAISE = "2000000";

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const {
  getAmountForTier,
  createCheckoutSignature,
  verifyCheckoutSignature,
  settlePayment,
} = require("../src/payments");
const { Payment, Membership, MembershipApplication } = require("../src/models");
const { getReminderStage } = require("../src/jobs");

function mockTransaction(t) {
  t.mock.method(mongoose, "startSession", () => ({
    withTransaction: async (callback) => callback(),
    endSession: async () => {},
  }));
}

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

test("duplicate successful settlement does not extend an annual membership again", async (t) => {
  mockTransaction(t);
  const payment = {
    _id: "payment-1",
    id: "payment-1",
    status: "SUCCESS",
    purpose: "RENEWAL",
    membership: "membership-1",
  };
  let lookupCount = 0;
  t.mock.method(Payment, "findById", () => {
    lookupCount += 1;
    return lookupCount === 1
      ? { session: async () => payment }
      : Promise.resolve(payment);
  });
  let renewalUpdates = 0;
  t.mock.method(Membership, "findById", () => {
    renewalUpdates += 1;
    throw new Error("A duplicate payment must not touch the membership.");
  });
  t.mock.method(Payment, "updateOne", () => {
    throw new Error("A duplicate payment must not be settled again.");
  });

  await settlePayment(payment, "SUCCESS", "provider-payment-1");

  assert.equal(renewalUpdates, 0);
});

test("a captured renewal cannot add an expiry to an Elite Lifetime membership", async (t) => {
  mockTransaction(t);
  const currentPayment = {
    _id: "payment-2",
    id: "payment-2",
    status: "CREATED",
    purpose: "RENEWAL",
    membership: "membership-2",
    application: "application-2",
    owner: "owner-2",
    amountPaise: 300000,
  };
  const membership = {
    _id: "membership-2",
    tier: "ELITE_LIFETIME",
    status: "ACTIVE",
    validityDate: new Date("2027-12-01T00:00:00.000Z"),
    save: async () => {},
  };
  let lookupCount = 0;
  t.mock.method(Payment, "findById", () => {
    lookupCount += 1;
    return lookupCount === 1
      ? { session: async () => currentPayment }
      : Promise.resolve(currentPayment);
  });
  t.mock.method(Membership, "findById", () => ({
    session: async () => membership,
  }));
  let applicationUpdate;
  t.mock.method(MembershipApplication, "updateOne", (...args) => {
    applicationUpdate = args;
  });
  t.mock.method(Payment, "updateOne", () => {});

  await settlePayment(
    currentPayment,
    "SUCCESS",
    "provider-payment-2",
    new Date("2027-01-15T00:00:00.000Z"),
  );

  assert.equal(membership.validityDate, undefined);
  assert.deepEqual(applicationUpdate[1].$unset, { validityDate: "" });
});

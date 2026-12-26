const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getAnnualMembershipValidityDate,
  getAnnualMembershipValidityFromPayments,
  getAnnualRenewalValidityDate,
  getMembershipRenewalValidityDate,
  getMembershipValidityDate,
} = require("../src/membershipPlan");

test("registrations follow the December 1 annual-cycle rule", () => {
  const cases = [
    ["2026-12-24T00:00:00.000Z", "2027-12-01T00:00:00.000Z"],
    ["2026-11-01T00:00:00.000Z", "2027-12-01T00:00:00.000Z"],
    ["2027-01-15T00:00:00.000Z", "2027-12-01T00:00:00.000Z"],
    ["2026-12-01T00:00:00.000Z", "2027-12-01T00:00:00.000Z"],
    ["2026-12-31T20:00:00.000Z", "2027-12-01T00:00:00.000Z"],
    ["2026-10-31T20:00:00.000Z", "2027-12-01T00:00:00.000Z"],
  ];

  for (const [paidAt, expected] of cases) {
    assert.equal(getAnnualMembershipValidityDate(paidAt).toISOString(), expected);
    assert.equal(
      getMembershipValidityDate("ORDINARY_ANNUAL", paidAt).toISOString(),
      expected,
    );
  }
});

test("renewals extend an unexpired term and restart from an expired payment date", () => {
  assert.equal(
    getAnnualRenewalValidityDate(
      "2027-12-01T00:00:00.000Z",
      "2027-01-15T00:00:00.000Z",
    ).toISOString(),
    "2028-12-01T00:00:00.000Z",
  );
  assert.equal(
    getAnnualRenewalValidityDate(
      "2026-12-01T00:00:00.000Z",
      "2027-01-01T00:00:00.000Z",
    ).toISOString(),
    "2027-12-01T00:00:00.000Z",
  );
});

test("Elite Lifetime membership has no validity date and cannot be renewed", () => {
  assert.equal(
    getMembershipValidityDate("ELITE_LIFETIME", "2026-12-24T00:00:00.000Z"),
    undefined,
  );
  assert.equal(
    getMembershipRenewalValidityDate(
      "ELITE_LIFETIME",
      "2027-12-01T00:00:00.000Z",
      "2027-01-15T00:00:00.000Z",
    ),
    undefined,
  );
});

test("historical successful application and renewal payments produce the fixed-cycle expiry", () => {
  const validityDate = getAnnualMembershipValidityFromPayments([
    {
      purpose: "APPLICATION",
      status: "SUCCESS",
      paidAt: new Date("2026-11-01T00:00:00.000Z"),
    },
    {
      purpose: "RENEWAL",
      status: "SUCCESS",
      paidAt: new Date("2027-09-15T00:00:00.000Z"),
    },
    {
      purpose: "RENEWAL",
      status: "FAILED",
      paidAt: new Date("2028-01-01T00:00:00.000Z"),
    },
  ]);
  assert.equal(validityDate.toISOString(), "2028-12-01T00:00:00.000Z");
});

test("annual validity calculations reject invalid dates", () => {
  assert.throws(() => getAnnualMembershipValidityDate("invalid"), TypeError);
  assert.throws(
    () => getAnnualRenewalValidityDate("invalid", "2027-01-01T00:00:00.000Z"),
    TypeError,
  );
  assert.throws(
    () => getAnnualMembershipValidityFromPayments([
      {
        purpose: "APPLICATION",
        status: "SUCCESS",
        processedAt: new Date("2026-11-01T00:00:00.000Z"),
      },
    ]),
    TypeError,
  );
});

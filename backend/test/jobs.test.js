const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildLicenseReminderNotification,
  getReminderStage,
} = require("../src/jobs");

test("expired licenses enter the expired reminder stage", () => {
  const now = new Date("2026-03-10T12:00:00.000Z");
  const reminder = getReminderStage(new Date("2026-03-09T00:00:00.000Z"), now);
  assert.deepEqual(reminder, { stage: "EXPIRED", daysRemaining: -1 });
});

test("license reminders include member, license, hostel, and scoped recipients", () => {
  const notification = buildLicenseReminderNotification(
    {
      _id: "license-1",
      owner: "member-1",
      hostel: "hostel-1",
      type: "FSSAI",
      licenseNumber: "F-123",
      issueDate: new Date("2025-01-01T00:00:00.000Z"),
      expiryDate: new Date("2026-03-17T00:00:00.000Z"),
      status: "APPROVED",
    },
    { name: "Sunrise Hostel", area: "North" },
    {
      _id: "member-1",
      ownerName: "Member One",
      memberIdNumber: "TNHOA-M-123",
      phone: "9000000000",
      email: "member@example.test",
    },
    [{ _id: "area-admin-1", role: "AREA_ADMIN" }],
    [
      { _id: "admin-1", role: "ADMIN" },
      { _id: "super-1", role: "SUPER_ADMIN" },
    ],
    {
      _id: "application-1",
      membershipNumber: "MEM-123",
      membershipStatus: "ACTIVE",
      hostelName: "Sunrise Hostel",
      hostelCategory: "MENS",
      district: "North District",
    },
    { stage: "7_DAY", daysRemaining: 7 }
  );

  assert.equal(notification.recipients.length, 4);
  assert.equal(notification.category, "LICENSE_EXPIRY");
  assert.equal(notification.data.memberName, "Member One");
  assert.equal(notification.data.memberIdNumber, "TNHOA-M-123");
  assert.equal(notification.data.licenseNumber, "F-123");
  assert.equal(notification.data.expiryDate, "2026-03-17T00:00:00.000Z");
  assert.equal(notification.data.hostelName, "Sunrise Hostel");
  assert.equal(notification.data.applicationId, "application-1");
  assert.match(notification.message, /Member One \(TNHOA-M-123\)/);
});

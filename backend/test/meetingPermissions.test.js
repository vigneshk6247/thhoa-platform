const test = require("node:test");
const assert = require("node:assert/strict");
const {
  canEditMeeting,
  canManageMeetingAttendance,
} = require("../src/meetingPermissions");

const meeting = { createdBy: "scheduler-id" };

test("only the scheduler or a Super Admin may edit a meeting", () => {
  assert.equal(canEditMeeting({ _id: "scheduler-id", role: "ADMIN" }, meeting), true);
  assert.equal(canEditMeeting({ _id: "scheduler-id", role: "AREA_ADMIN" }, meeting), true);
  assert.equal(canEditMeeting({ _id: "other-admin", role: "ADMIN" }, meeting), false);
  assert.equal(canEditMeeting({ _id: "other-area-admin", role: "AREA_ADMIN" }, meeting), false);
  assert.equal(canEditMeeting({ _id: "super-id", role: "SUPER_ADMIN" }, meeting), true);
});

test("Super Admin-scheduled meetings allow attendance only for that Super Admin", () => {
  const meeting = { createdBy: "super-id", createdByRole: "SUPER_ADMIN" };
  assert.equal(canManageMeetingAttendance({ _id: "super-id", role: "SUPER_ADMIN" }, meeting), true);
  assert.equal(canManageMeetingAttendance({ _id: "other-super", role: "SUPER_ADMIN" }, meeting), false);
  assert.equal(canManageMeetingAttendance({ _id: "state-admin", role: "ADMIN" }, meeting), false);
});

test("State Admin-scheduled meetings allow the scheduler and every Super Admin", () => {
  const meeting = { createdBy: "state-admin", createdByRole: "ADMIN" };
  assert.equal(canManageMeetingAttendance({ _id: "state-admin", role: "ADMIN" }, meeting), true);
  assert.equal(canManageMeetingAttendance({ _id: "other-admin", role: "ADMIN" }, meeting), false);
  assert.equal(canManageMeetingAttendance({ _id: "super-id", role: "SUPER_ADMIN" }, meeting), true);
  assert.equal(canManageMeetingAttendance({ _id: "area-admin", role: "AREA_ADMIN" }, meeting), false);
});

test("Area Admin-scheduled meetings allow the scheduler, State Admins, and Super Admins", () => {
  const meeting = { createdBy: "area-admin", createdByRole: "AREA_ADMIN" };
  assert.equal(canManageMeetingAttendance({ _id: "area-admin", role: "AREA_ADMIN" }, meeting), true);
  assert.equal(canManageMeetingAttendance({ _id: "other-area-admin", role: "AREA_ADMIN" }, meeting), false);
  assert.equal(canManageMeetingAttendance({ _id: "state-admin", role: "ADMIN" }, meeting), true);
  assert.equal(canManageMeetingAttendance({ _id: "super-id", role: "SUPER_ADMIN" }, meeting), true);
  assert.equal(canManageMeetingAttendance({ _id: "member", role: "MEMBER" }, meeting), false);
});

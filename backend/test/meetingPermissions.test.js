const test = require("node:test");
const assert = require("node:assert/strict");
const { canEditMeeting } = require("../src/meetingPermissions");

const meeting = { createdBy: "scheduler-id" };

test("only the scheduler or a Super Admin may edit a meeting", () => {
  assert.equal(canEditMeeting({ _id: "scheduler-id", role: "ADMIN" }, meeting), true);
  assert.equal(canEditMeeting({ _id: "scheduler-id", role: "AREA_ADMIN" }, meeting), true);
  assert.equal(canEditMeeting({ _id: "other-admin", role: "ADMIN" }, meeting), false);
  assert.equal(canEditMeeting({ _id: "other-area-admin", role: "AREA_ADMIN" }, meeting), false);
  assert.equal(canEditMeeting({ _id: "super-id", role: "SUPER_ADMIN" }, meeting), true);
});

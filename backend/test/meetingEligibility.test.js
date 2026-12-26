const test = require("node:test");
const assert = require("node:assert/strict");
const {
  areaExecutiveFilter,
  meetingIncludesMembers,
  matchingExecutiveAreas,
  summarizeAttendanceCounts,
} = require("../src/meetingEligibility");

test("executive-only meeting audiences exclude member accounts", () => {
  assert.equal(meetingIncludesMembers({ targetAudience: "ONLY_AREA_EXECUTIVES" }), false);
  assert.equal(meetingIncludesMembers({ targetAudience: "ALL_MEMBERS_AND_EXECUTIVES" }), true);
  assert.equal(meetingIncludesMembers({}), true);
});

test("area executive eligibility is limited to the selected meeting areas", () => {
  assert.deepEqual(
    matchingExecutiveAreas(["North", "South", "West"], ["North", "West"]),
    ["North", "West"]
  );
  assert.deepEqual(
    areaExecutiveFilter(["North", "West"]),
    { role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: { $in: ["North", "West"] } }
  );
});

test("statewide meetings include every active area executive assignment", () => {
  assert.deepEqual(
    matchingExecutiveAreas(["North", "South"], ["All Tamil Nadu"]),
    ["North", "South"]
  );
  assert.deepEqual(
    areaExecutiveFilter(["All Tamil Nadu"]),
    {
      role: "AREA_ADMIN",
      status: "ACTIVE",
      assignedAreas: { $exists: true, $ne: [] },
    }
  );
});

test("attendance overview counts expected and unique present eligible members", () => {
  const eligibleMemberIds = ["member-1", "member-2", "member-3"];
  assert.deepEqual(
    summarizeAttendanceCounts(eligibleMemberIds, [
      { member: "member-1", status: "PRESENT" },
      { member: "member-2", status: "PRESENT" },
      { member: "member-3", status: "PRESENT" },
    ]),
    { expectedCount: 3, attendedCount: 3 }
  );
  assert.deepEqual(
    summarizeAttendanceCounts(eligibleMemberIds, []),
    { expectedCount: 3, attendedCount: 0 }
  );
  assert.deepEqual(
    summarizeAttendanceCounts(eligibleMemberIds, [
      { member: "member-1", status: "PRESENT" },
      { member: "member-1", status: "PRESENT" },
      { member: "outside-area-member", status: "PRESENT" },
      { member: "member-2", status: "EXPECTED" },
    ]),
    { expectedCount: 3, attendedCount: 1 }
  );
});

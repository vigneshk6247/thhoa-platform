const test = require("node:test");
const assert = require("node:assert/strict");
const {
  areaExecutiveFilter,
  meetingIncludesMembers,
  matchingExecutiveAreas,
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

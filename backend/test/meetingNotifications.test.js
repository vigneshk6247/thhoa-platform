const test = require("node:test");
const assert = require("node:assert/strict");
const {
  resolveMeetingNotificationScope,
  targetedMemberApplicationFilter,
  memberNotificationRecipients,
} = require("../src/meetingNotifications");
const { User } = require("../src/models");

test("area meetings target eligible active members only in the current area scope", () => {
  const scope = resolveMeetingNotificationScope(
    {
      area: "North",
      areas: ["North", "South"],
      targetAudience: "ALL_MEMBERS_AND_EXECUTIVES",
    },
    { areas: ["West"], targetAudience: "ALL_MEMBERS_AND_EXECUTIVES" }
  );

  assert.equal(scope.notifyMembers, true);
  assert.equal(scope.isStatewide, false);
  assert.equal(scope.notifyAllAreaExecutives, false);
  assert.deepEqual(scope.areas, ["North", "South"]);
  assert.deepEqual(targetedMemberApplicationFilter(scope, ["app-1"], new Date("2026-01-01")), {
    _id: { $in: ["app-1"] },
    applicationStatus: "APPROVED",
    paymentStatus: "SUCCESS",
    membershipStatus: "ACTIVE",
    $and: [
      { $or: [{ validityDate: null }, { validityDate: { $gt: new Date("2026-01-01") } }] },
    ],
    area: { $in: ["North", "South"] },
  });
});

test("statewide meetings target active members across all areas", () => {
  const scope = resolveMeetingNotificationScope({
    area: "All Tamil Nadu",
    areas: ["All Tamil Nadu"],
    targetAudience: "ALL_MEMBERS_AND_EXECUTIVES",
  });

  assert.equal(scope.isStatewide, true);
  assert.equal(scope.notifyAllAreaExecutives, true);
  assert.deepEqual(targetedMemberApplicationFilter(scope, ["app-1"], new Date("2026-01-01")), {
    _id: { $in: ["app-1"] },
    applicationStatus: "APPROVED",
    paymentStatus: "SUCCESS",
    membershipStatus: "ACTIVE",
    $and: [
      { $or: [{ validityDate: null }, { validityDate: { $gt: new Date("2026-01-01") } }] },
    ],
  });
});

test("area-executive-only meetings never notify members, including after an audience change", () => {
  const executiveOnly = resolveMeetingNotificationScope({
    area: "North",
    targetAudience: "ONLY_AREA_EXECUTIVES",
  });
  const changedFromMemberAudience = resolveMeetingNotificationScope(
    {
      area: "North",
      targetAudience: "ONLY_AREA_EXECUTIVES",
    },
    { areas: ["North"], targetAudience: "ALL_MEMBERS_AND_EXECUTIVES" }
  );

  assert.equal(executiveOnly.notifyMembers, false);
  assert.equal(changedFromMemberAudience.notifyMembers, false);
});

test("moving a statewide meeting to an area keeps member notifications area-scoped", () => {
  const scope = resolveMeetingNotificationScope(
    {
      area: "North",
      areas: ["North"],
      targetAudience: "ALL_MEMBERS_AND_EXECUTIVES",
    },
    { areas: ["All Tamil Nadu"], targetAudience: "ALL_MEMBERS_AND_EXECUTIVES" }
  );

  assert.equal(scope.isStatewide, false);
  assert.equal(scope.notifyAllAreaExecutives, true);
  assert.deepEqual(scope.memberAreas, ["North"]);
  assert.deepEqual(scope.notificationAreas, ["North", "All Tamil Nadu"]);
});

test("meeting recipients use unique populated member User IDs, not User documents", () => {
  const userId = "507f1f77bcf86cd799439011";
  const populatedUser = new User({ _id: userId, role: "MEMBER" });
  const recipients = memberNotificationRecipients([
    { user: populatedUser },
    { user: populatedUser },
    { user: null },
  ]);

  assert.deepEqual(recipients, [{ _id: userId, targetRole: "MEMBER" }]);
});

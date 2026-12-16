function resolveMeetingNotificationScope(meeting, previousScope) {
  const areas = meeting.areas?.length ? meeting.areas : [meeting.area];
  const previousAreas = previousScope?.areas ?? [];
  const notificationAreas = [
    ...new Set([...areas, ...previousAreas]),
  ];
  return {
    areas,
    memberAreas: areas,
    notificationAreas,
    isStatewide: areas.includes("All Tamil Nadu"),
    notifyAllAreaExecutives:
      areas.includes("All Tamil Nadu") || previousAreas.includes("All Tamil Nadu"),
    notifyMembers: meeting.targetAudience !== "ONLY_AREA_EXECUTIVES",
  };
}

function targetedMemberApplicationFilter(scope, membershipApplicationIds, now = new Date()) {
  return {
    _id: { $in: membershipApplicationIds },
    applicationStatus: "APPROVED",
    paymentStatus: "SUCCESS",
    membershipStatus: "ACTIVE",
    $and: [
      { $or: [{ validityDate: null }, { validityDate: { $gt: now } }] },
    ],
    ...(scope.isStatewide ? {} : { area: { $in: scope.memberAreas } }),
  };
}

module.exports = { resolveMeetingNotificationScope, targetedMemberApplicationFilter };

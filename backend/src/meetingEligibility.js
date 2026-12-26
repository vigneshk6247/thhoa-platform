function meetingIncludesMembers(meeting) {
  return meeting.targetAudience !== "ONLY_AREA_EXECUTIVES";
}

function areaExecutiveFilter(areas) {
  return {
    role: "AREA_ADMIN",
    status: "ACTIVE",
    assignedAreas: areas.includes("All Tamil Nadu")
      ? { $exists: true, $ne: [] }
      : { $in: areas },
  };
}

function matchingExecutiveAreas(assignedAreas, areas) {
  return [...new Set(
    areas.includes("All Tamil Nadu")
      ? assignedAreas
      : assignedAreas.filter((area) => areas.includes(area))
  )];
}

function summarizeAttendanceCounts(eligibleMemberIds, attendanceRecords) {
  const eligibleIds = new Set(eligibleMemberIds.map(String));
  const presentIds = new Set(
    attendanceRecords
      .filter((record) => record.status === "PRESENT")
      .map((record) => String(record.member))
      .filter((memberId) => eligibleIds.has(memberId))
  );
  return {
    expectedCount: eligibleIds.size,
    attendedCount: presentIds.size,
  };
}

module.exports = {
  areaExecutiveFilter,
  meetingIncludesMembers,
  matchingExecutiveAreas,
  summarizeAttendanceCounts,
};

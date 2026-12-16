function canEditMeeting(user, meeting) {
  return user.role === "SUPER_ADMIN" ||
    String(meeting.createdBy) === String(user._id);
}

function canManageMeetingAttendance(user, meeting) {
  const creatorId = String(meeting.createdBy);
  const userId = String(user._id);
  const isScheduler = creatorId === userId;

  if (meeting.createdByRole === "SUPER_ADMIN") {
    return user.role === "SUPER_ADMIN" && isScheduler;
  }
  if (meeting.createdByRole === "ADMIN") {
    return user.role === "SUPER_ADMIN" ||
      user.role === "ADMIN" && isScheduler;
  }
  if (meeting.createdByRole === "AREA_ADMIN") {
    return user.role === "SUPER_ADMIN" ||
      user.role === "ADMIN" ||
      user.role === "AREA_ADMIN" && isScheduler;
  }
  return false;
}

module.exports = { canEditMeeting, canManageMeetingAttendance };

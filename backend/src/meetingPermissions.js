function canEditMeeting(user, meeting) {
  return user.role === "SUPER_ADMIN" ||
    String(meeting.createdBy) === String(user._id);
}

module.exports = { canEditMeeting };

const {
  Membership,
  MembershipApplication,
  Notification,
  User,
} = require("./models");
const { dispatchNotifications } = require("./notificationDispatch");
const {
  areaExecutiveFilter,
} = require("./meetingEligibility");
const {
  resolveMeetingNotificationScope,
  targetedMemberApplicationFilter,
  memberNotificationRecipients,
} = require("./meetingNotifications");

async function notifyMeeting(
  meeting,
  verb,
  previousScope,
  { skipExistingMeetingRecipients = false } = {}
) {
  const {
    areas,
    notificationAreas,
    isStatewide,
    notifyAllAreaExecutives,
    notifyMembers,
  } = resolveMeetingNotificationScope(meeting, previousScope);
  const recipients = [];
  if (notifyMembers) {
    const now = new Date();
    const activeMemberships = await Membership.find({
      status: "ACTIVE",
      $or: [{ validityDate: null }, { validityDate: { $gt: now } }],
    }).select("application").lean();
    const applicationIds = activeMemberships.map((membership) => membership.application);
    const applications = applicationIds.length
      ? await MembershipApplication.find(
          targetedMemberApplicationFilter(
            { memberAreas: areas, isStatewide },
            applicationIds,
            now
          )
        ).select("user").populate({
          path: "user",
          match: { status: "ACTIVE", role: "MEMBER" },
          select: "role status",
        })
      : [];
    recipients.push(...memberNotificationRecipients(applications));
  }
  const [areaAdmins, statewideAdmins, scheduler] = await Promise.all([
    User.find(
      areaExecutiveFilter(
        notifyAllAreaExecutives ? ["All Tamil Nadu"] : notificationAreas
      )
    ).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
    User.findById(meeting.createdBy).select("_id role"),
  ]);
  recipients.push(...areaAdmins);
  recipients.push(...statewideAdmins);
  if (scheduler) recipients.push(scheduler);

  let dispatchRecipients = recipients;
  if (skipExistingMeetingRecipients) {
    const existingRecipients = new Set(
      (
        await Notification.distinct("recipient", {
          category: "MEETING",
          "data.meetingId": String(meeting._id),
        })
      ).map(String)
    );
    dispatchRecipients = recipients.filter(
      (recipient) =>
        !existingRecipients.has(String(recipient._id ?? recipient.id ?? ""))
    );
  }

  const message = `${meeting.title} (${meeting.date.toISOString().slice(0, 10)}) has been ${verb}.`;
  const eventKey = `meeting:${meeting.id}:${verb}:${meeting.updatedAt?.getTime() ?? meeting.createdAt?.getTime() ?? Date.now()}`;
  return dispatchNotifications({
    recipients: dispatchRecipients,
    eventKey,
    title: scheduler && String(scheduler._id) === String(meeting.createdBy)
      ? `Meeting ${verb} — ${meeting.title}`
      : `Meeting ${verb}`,
    message,
    category: "MEETING",
    data: {
      meetingId: String(meeting._id),
      meetingTitle: meeting.title,
      meetingDate: meeting.date.toISOString().slice(0, 10),
      meetingTime: `${meeting.startTime} – ${meeting.endTime}`,
      meetingVenue: `${meeting.venue}, ${meeting.address}`,
      area: isStatewide ? "All Tamil Nadu" : areas.join(", "),
      areas,
      targetAudience: meeting.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES",
      previousAreas: previousScope?.areas,
      action: verb,
    },
  });
}

module.exports = { notifyMeeting };

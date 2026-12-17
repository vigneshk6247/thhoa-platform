const { Notification } = require("./models");

function roleForRecipient(recipient) {
  if (recipient.targetRole) return recipient.targetRole;
  if (recipient.role === "SUPER_ADMIN") return "SUPER_ADMIN";
  if (recipient.role === "ADMIN") return "ADMIN";
  if (recipient.role === "AREA_ADMIN") return "AREA_EXECUTIVE";
  return "MEMBER";
}

function recipientPriority(recipient) {
  const priority = {
    MEMBER: 0,
    AREA_EXECUTIVE: 1,
    ADMIN: 2,
    SUPER_ADMIN: 3,
  };
  return priority[roleForRecipient(recipient)] ?? 0;
}

function getNotificationActionHref(targetRole, category, data) {
  const memberId = data.applicationId ?? data.memberId;
  const memberQuery = memberId
    ? `?memberId=${encodeURIComponent(String(memberId))}`
    : "";
  const meetingQuery = data.meetingId
    ? `?meetingId=${encodeURIComponent(String(data.meetingId))}`
    : "";
  const licenseQuery = data.licenseId
    ? `?licenseId=${encodeURIComponent(String(data.licenseId))}`
    : "";
  const areaDocumentQuery = data.areaDocumentId
    ? `&documentId=${encodeURIComponent(String(data.areaDocumentId))}`
    : "";

  if (targetRole === "MEMBER") {
    if (category === "MEETING" || category === "ATTENDANCE") {
      return `/member/meetings${meetingQuery}`;
    }
    if (category === "LICENSE_EXPIRY" || category.startsWith("LICENSE_") || category === "HOSTEL") {
      return `/member/hostels${data.hostelId ? `?hostelId=${encodeURIComponent(String(data.hostelId))}` : ""}`;
    }
    if (category === "AREA_ASSIGNMENT") return "/member/profile";
    if (category === "MEMBERSHIP" || category === "REGISTRATION") return "/member/membership";
    return "/member/notifications";
  }

  const isAreaAdmin = targetRole === "AREA_EXECUTIVE";
  if (category === "MEETING" || category === "ATTENDANCE") {
    return `${isAreaAdmin ? "/admin/area/meetings" : "/admin/meetings"}${meetingQuery}`;
  }
  if (category === "LICENSE_EXPIRY" || category.startsWith("LICENSE_")) {
    return `${isAreaAdmin ? "/admin/area/licenses" : "/admin/licenses"}${licenseQuery}`;
  }
  if (category === "AREA_ADMIN_DOCUMENT") {
    return isAreaAdmin
      ? `/admin/area/documents${data.areaDocumentId ? `?documentId=${encodeURIComponent(String(data.areaDocumentId))}` : ""}`
      : `/admin/licenses?tab=area-docs${areaDocumentQuery}`;
  }
  if (category === "AREA_ASSIGNMENT") {
    return isAreaAdmin ? "/admin/area/profile" : `/admin/executives${memberQuery}`;
  }
  if (category === "REGISTRATION") {
    return `${isAreaAdmin ? "/admin/area/members" : "/admin/approvals"}${memberQuery}`;
  }
  if (category === "MEMBERSHIP" || category === "HOSTEL") {
    return `${isAreaAdmin ? "/admin/area/members" : "/admin/members"}${memberQuery}`;
  }
  return isAreaAdmin ? "/admin/area/notifications" : "/admin/notifications";
}

function buildNotificationEntries({
  recipients,
  eventKey,
  title,
  message,
  category,
  data = {},
}) {
  const unique = new Map();
  for (const recipient of recipients) {
    const recipientId = String(recipient._id ?? recipient.id ?? "");
    if (!recipientId) continue;
    const current = unique.get(recipientId);
    if (!current || recipientPriority(recipient) > recipientPriority(current)) {
      unique.set(recipientId, {
        recipientId,
        role: recipient.role,
        targetRole: recipient.targetRole,
      });
    }
  }

  return [...unique.values()].map((recipient) => {
    const targetRole = roleForRecipient(recipient);
    const recipientId = recipient.recipientId;
    return {
      recipient: recipientId,
      title,
      message,
      category,
      data: {
        ...data,
        description: data.description ?? message,
        targetRole,
        actionHref:
          data.actionHref ?? getNotificationActionHref(targetRole, category, data),
        ...(targetRole === "MEMBER"
          ? { targetMemberId: recipientId }
          : { targetAdminId: recipientId }),
      },
      dedupeKey: `${eventKey}:${recipientId}`,
    };
  });
}

async function dispatchNotifications(options) {
  const entries = buildNotificationEntries(options);
  if (!entries.length) return 0;
  const operations = entries.map((entry) => ({
    updateOne: {
      filter: { dedupeKey: entry.dedupeKey },
      update: { $setOnInsert: entry },
      upsert: true,
    },
  }));
  try {
    await Notification.bulkWrite(operations, {
      ordered: false,
      session: options.session,
    });
  } catch (error) {
    const writeErrors = error.writeErrors ?? [];
    if (
      error.code !== 11000 &&
      (!writeErrors.length || writeErrors.some((writeError) => writeError.code !== 11000))
    ) {
      throw error;
    }
  }
  return entries.length;
}

module.exports = {
  buildNotificationEntries,
  dispatchNotifications,
  getNotificationActionHref,
};

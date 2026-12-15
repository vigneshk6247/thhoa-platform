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
        targetRole,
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

module.exports = { buildNotificationEntries, dispatchNotifications };

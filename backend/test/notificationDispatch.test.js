const test = require("node:test");
const assert = require("node:assert/strict");
const { Notification } = require("../src/models");
const {
  buildNotificationEntries,
  dispatchNotifications,
  getNotificationActionHref,
} = require("../src/notificationDispatch");

test("notification fan-out targets each recipient once and adds role-scoped metadata", () => {
  const entries = buildNotificationEntries({
    recipients: [
      { _id: "member-1", role: "MEMBER" },
      { _id: "admin-1", role: "ADMIN" },
      { _id: "admin-1", role: "ADMIN" },
      { _id: "member-2", targetRole: "MEMBER" },
      { _id: "member-2", role: "AREA_ADMIN" },
      { _id: "area-1", role: "AREA_ADMIN" },
    ],
    eventKey: "event-1",
    title: "Update",
    message: "An update occurred.",
    category: "MEMBERSHIP",
    data: { applicationId: "application-1" },
  });

  assert.equal(entries.length, 4);
  assert.deepEqual(entries.map((entry) => entry.data.targetRole), [
    "MEMBER",
    "ADMIN",
    "AREA_EXECUTIVE",
    "AREA_EXECUTIVE",
  ]);
  assert.equal(entries[0].data.targetMemberId, "member-1");
  assert.equal(entries[0].data.actionHref, "/member/membership");
  assert.equal(entries[0].data.description, "An update occurred.");
  assert.equal(entries[1].data.targetAdminId, "admin-1");
  assert.equal(entries[2].dedupeKey, "event-1:member-2");
  assert.equal(entries[3].dedupeKey, "event-1:area-1");
});

test("notification actions route attendance to meetings and preserve area scoping", () => {
  assert.equal(
    getNotificationActionHref("MEMBER", "ATTENDANCE", { meetingId: "meeting 1" }),
    "/member/meetings?meetingId=meeting%201"
  );
  assert.equal(
    getNotificationActionHref("AREA_EXECUTIVE", "REGISTRATION", {
      applicationId: "app-1",
    }),
    "/admin/area/members?memberId=app-1"
  );
  assert.equal(
    getNotificationActionHref("ADMIN", "LICENSE_EXPIRY", { licenseId: "license-1" }),
    "/admin/licenses?licenseId=license-1"
  );
});

test("notification fan-out supports explicit member or area-admin recipient roles", () => {
  const entries = buildNotificationEntries({
    recipients: [
      { _id: "member-1", targetRole: "MEMBER" },
      { _id: "area-1", targetRole: "AREA_EXECUTIVE" },
      { _id: "super-1", targetRole: "SUPER_ADMIN" },
    ],
    eventKey: "event-2",
    title: "Update",
    message: "An update occurred.",
    category: "MEETING",
  });

  assert.deepEqual(entries.map((entry) => entry.data.targetRole), [
    "MEMBER",
    "AREA_EXECUTIVE",
    "SUPER_ADMIN",
  ]);
  assert.equal(entries[2].data.targetAdminId, "super-1");
});

test("notification delivery upserts one persisted inbox item per recipient", async () => {
  const originalBulkWrite = Notification.bulkWrite;
  let capturedOperations;
  Notification.bulkWrite = async (operations) => {
    capturedOperations = operations;
    return { upsertedCount: operations.length };
  };
  try {
    const count = await dispatchNotifications({
      recipients: [
        { _id: "member-1", targetRole: "MEMBER" },
        { _id: "member-1", targetRole: "MEMBER" },
      ],
      eventKey: "meeting:meeting-1:scheduled",
      title: "Meeting scheduled",
      message: "A meeting was scheduled.",
      category: "MEETING",
      data: { meetingId: "meeting-1" },
    });

    assert.equal(count, 1);
    assert.equal(capturedOperations.length, 1);
    assert.deepEqual(capturedOperations[0].updateOne.filter, {
      dedupeKey: "meeting:meeting-1:scheduled:member-1",
    });
    assert.equal(capturedOperations[0].updateOne.upsert, true);
    assert.equal(
      capturedOperations[0].updateOne.update.$setOnInsert.recipient,
      "member-1"
    );
    assert.equal(
      capturedOperations[0].updateOne.update.$setOnInsert.data.targetRole,
      "MEMBER"
    );
  } finally {
    Notification.bulkWrite = originalBulkWrite;
  }
});

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  Area,
  Attendance,
  Event,
  Notification,
  User,
  formatMemberIdNumber,
} = require("../src/models");

test("member IDs use the TNHOA prefix and retain sequential values above three digits", () => {
  assert.equal(formatMemberIdNumber(1), "TNHOA-001");
  assert.equal(formatMemberIdNumber(42), "TNHOA-042");
  assert.equal(formatMemberIdNumber(1000), "TNHOA-1000");
});

test("member ID uniqueness is enforced by a sparse unique User index", () => {
  const memberIdIndex = User.schema.indexes().find(
    ([keys]) => keys.memberIdNumber === 1
  );
  assert.ok(memberIdIndex);
  assert.deepEqual(memberIdIndex[1], { unique: true, sparse: true });
});

test("single-seat designation uniqueness uses one compatible compound index", () => {
  const designationIndexes = User.schema.indexes().filter(
    ([keys]) => keys.role === 1 && keys.designation === 1
  );
  assert.equal(designationIndexes.length, 1);
  assert.deepEqual(designationIndexes[0][1].partialFilterExpression, {
    role: "ADMIN",
    $or: [
      { designation: "STATE_PRESIDENT" },
      { designation: "STATE_SECRETARY" },
    ],
  });
});

test("attendance records enforce one entry per meeting and member in MongoDB", () => {
  const attendanceIndex = Attendance.schema.indexes().find(
    ([keys]) => keys.meeting === 1 && keys.member === 1
  );
  assert.ok(attendanceIndex);
  assert.deepEqual(attendanceIndex[1], { unique: true });
});

test("events optionally reference gallery content while legacy events remain valid", async () => {
  const mongoose = require("mongoose");
  const galleryPath = Event.schema.path("gallery");
  assert.equal(galleryPath.options.ref, "Content");

  const legacyEvent = new Event({
    slug: "legacy-event",
    title: "Legacy Event",
    createdBy: new mongoose.Types.ObjectId(),
  });
  await legacyEvent.validate();
  assert.equal(legacyEvent.gallery, undefined);

  const galleryId = new mongoose.Types.ObjectId();
  const linkedEvent = new Event({
    slug: "linked-event",
    title: "Linked Event",
    createdBy: new mongoose.Types.ObjectId(),
    gallery: galleryId,
  });
  await linkedEvent.validate();
  assert.equal(String(linkedEvent.gallery), String(galleryId));
});

test("area records maintain a case-insensitive unique name key", async () => {
  const area = new Area({
    district: "North District",
    name: "  TESTING   AREA ",
    code: "TEST-1",
  });
  await area.validate();
  assert.equal(area.nameKey, "testing area");

  const nameIndex = Area.schema.indexes().find(([keys]) => keys.nameKey === 1);
  assert.ok(nameIndex);
  assert.deepEqual(nameIndex[1], { unique: true, sparse: true });
});

test("notification dedupe keys have a unique sparse MongoDB index", () => {
  const dedupeIndex = Notification.schema.indexes().find(
    ([keys]) => keys.dedupeKey === 1
  );
  assert.ok(dedupeIndex);
  assert.deepEqual(dedupeIndex[1], { unique: true, sparse: true });
});

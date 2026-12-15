const express = require("express");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const multer = require("multer");
const { z } = require("zod");
const { config } = require("../config");
const { matchesDeclaredFileType } = require("../fileValidation");
const { protect, allowRoles } = require("../auth");
const { Meeting, Attendance, User, MembershipApplication, Area, Document } = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");
const { dispatchNotifications } = require("../notificationDispatch");
const { canEditMeeting } = require("../meetingPermissions");

const router = express.Router();
router.use(protect);

const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, callback) => {
      try {
        const directory = path.resolve(config.uploadDir);
        await fs.mkdir(directory, { recursive: true, mode: 0o700 });
        callback(null, directory);
      } catch (error) {
        callback(error);
      }
    },
    filename: (req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const accepted = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    callback(accepted ? null : new HttpError(415, "Meeting logos must be JPEG, PNG, or WebP images."), accepted);
  },
});

const meetingInput = z.object({
  title: z.string().trim().min(4).max(200),
  date: z.coerce.date(),
  startTime: z.string().trim().min(3).max(30),
  endTime: z.string().trim().min(3).max(30),
  venue: z.string().trim().min(3).max(200),
  address: z.string().trim().min(6).max(500),
  district: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(120),
  areas: z.array(z.string().trim().min(2).max(120)).min(1).max(100).optional(),
  description: z.string().trim().min(10).max(3000),
  agenda: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  additionalDetails: z.string().trim().max(1000).optional(),
  posterTemplate: z.enum(["navy-gold", "teal-community", "white-institutional"]).default("navy-gold"),
  customLogoUrl: z.string().url().max(2048).optional(),
  customLogoDocumentId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  imageUrl: z.string().url().max(2048).optional(),
  targetAudience: z.enum(["ALL_MEMBERS_AND_EXECUTIVES", "ONLY_AREA_EXECUTIVES"]).default("ALL_MEMBERS_AND_EXECUTIVES"),
});

function meetingAreas(meeting) {
  return meeting.areas?.length ? meeting.areas : [meeting.area];
}

function assertAreaPermission(user, areas) {
  if (user.role === "AREA_ADMIN" && areas.some((area) => !user.assignedAreas.includes(area))) {
    throw new HttpError(403, "Meeting is outside your assigned area.");
  }
}

function assertMeetingVisible(user, areas) {
  if (user.role === "AREA_ADMIN" && !areas.some((area) => user.assignedAreas.includes(area))) {
    throw new HttpError(403, "Meeting is outside your assigned area.");
  }
}

function assertMeetingEditor(user, meeting) {
  if (!canEditMeeting(user, meeting)) {
    throw new HttpError(403, "Only the meeting scheduler or a Super Admin may change this meeting.");
  }
}

async function validateMeetingAreas(areas) {
  if (areas.includes("All Tamil Nadu")) return;
  const active = await Area.find({ name: { $in: areas }, active: true }).distinct("name");
  if (active.length !== areas.length) {
    throw new HttpError(400, "One or more selected areas do not exist or are inactive.");
  }
}

async function notifyMeeting(meeting, verb, previousScope) {
  const areas = meetingAreas(meeting);
  const notificationAreas = [...new Set([...areas, ...(previousScope?.areas ?? [])])];
  const isStatewide = notificationAreas.includes("All Tamil Nadu");
  const notifyMembers =
    meeting.targetAudience !== "ONLY_AREA_EXECUTIVES" ||
    previousScope?.targetAudience !== undefined &&
      previousScope.targetAudience !== "ONLY_AREA_EXECUTIVES";
  const recipients = [];
  if (notifyMembers) {
    const apps = await MembershipApplication.find({
      membershipStatus: "ACTIVE",
      ...(isStatewide ? {} : { area: { $in: notificationAreas } }),
    }).select("user").populate("user", "role");
    recipients.push(...apps.map((app) => ({ _id: app.user, targetRole: "MEMBER" })));
  }
  const [areaAdmins, statewideAdmins, scheduler] = await Promise.all([
    User.find({
      role: "AREA_ADMIN",
      status: "ACTIVE",
      assignedAreas: isStatewide ? { $exists: true, $ne: [] } : { $in: notificationAreas },
    }).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
    User.findById(meeting.createdBy).select("_id role"),
  ]);
  recipients.push(...areaAdmins);
  recipients.push(...statewideAdmins);
  if (scheduler) recipients.push(scheduler);
  const message = `${meeting.title} (${meeting.date.toISOString().slice(0, 10)}) has been ${verb}.`;
  const eventKey = `meeting:${meeting.id}:${verb}:${meeting.updatedAt?.getTime() ?? meeting.createdAt?.getTime() ?? Date.now()}`;
  await dispatchNotifications({
    recipients,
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
      targetAudience: notifyMembers
        ? "ALL_MEMBERS_AND_EXECUTIVES"
        : meeting.targetAudience,
      previousAreas: previousScope?.areas,
      action: verb,
    },
  });
}

router.post("/logo", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A meeting logo image is required.");
  const buffer = await fs.readFile(req.file.path);
  if (!matchesDeclaredFileType(req.file, buffer)) {
    await fs.rm(req.file.path, { force: true });
    throw new HttpError(415, "File content does not match its declared image type.");
  }
  const document = await Document.create({
    owner: req.user._id,
    kind: "OTHER",
    originalName: path.basename(req.file.originalname),
    storedName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
  });
  res.status(201).json({ documentId: String(document._id) });
}));

router.delete("/logo/:documentId", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    owner: req.user._id,
    kind: "OTHER",
  }).select("+storedName");
  if (!document) throw new HttpError(404, "Meeting logo not found.");
  if (await Meeting.exists({ customLogoDocument: document._id })) {
    throw new HttpError(409, "This logo is already attached to a meeting.");
  }
  await fs.rm(path.resolve(config.uploadDir, document.storedName), { force: true });
  await document.deleteOne();
  res.status(204).end();
}));

router.get("/", asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.user.role === "AREA_ADMIN") {
    filter.$or = [
      { areas: { $in: req.user.assignedAreas } },
      { area: { $in: req.user.assignedAreas } },
    ];
  }
  if (req.user.role === "MEMBER") {
    const activeApps = await MembershipApplication.find({ user: req.user._id, membershipStatus: "ACTIVE" }).select("area");
    const areas = activeApps.map((item) => item.area);
    const visibleAreas = [...new Set([...areas, "All Tamil Nadu"])];
    filter.$or = [
      { areas: { $in: visibleAreas } },
      { area: { $in: visibleAreas } },
    ];
    filter.targetAudience = { $ne: "ONLY_AREA_EXECUTIVES" };
  }
  const [items, total] = await Promise.all([
    Meeting.find(filter).populate("createdBy", "ownerName role").populate("customLogoDocument", "originalName").sort({ date: 1 }).skip(skip).limit(limit),
    Meeting.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.post("/", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(meetingInput, req.body);
  const areas = [...new Set(input.areas ?? [input.area])];
  if (areas.includes("All Tamil Nadu") && areas.length > 1) {
    throw new HttpError(400, "A statewide meeting cannot be combined with selected areas.");
  }
  await validateMeetingAreas(areas);
  assertAreaPermission(req.user, areas);
  if (input.customLogoDocumentId) {
    const logo = await Document.findOne({
      _id: input.customLogoDocumentId,
      owner: req.user._id,
      kind: "OTHER",
      mimeType: /^image\/(jpeg|png|webp)$/,
    });
    if (!logo) throw new HttpError(400, "Upload a valid meeting logo first.");
  }
  const primaryArea = areas[0];
  const meeting = await Meeting.create({
    ...input,
    customLogoDocument: input.customLogoDocumentId,
    area: primaryArea,
    areas,
    createdBy: req.user._id,
  });
  await notifyMeeting(meeting, "scheduled");
  await audit(req, "MEETING_CREATED", "Meeting", meeting.id, { area: meeting.area });
  res.status(201).json({ meeting });
}));

router.patch("/:meetingId", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(meetingInput.partial(), req.body);
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertMeetingEditor(req.user, meeting);
  const currentAreas = meetingAreas(meeting);
  const previousScope = {
    areas: currentAreas,
    targetAudience: meeting.targetAudience,
  };
  const nextAreas = [...new Set(input.areas ?? (input.area ? [input.area] : currentAreas))];
  if (nextAreas.includes("All Tamil Nadu") && nextAreas.length > 1) {
    throw new HttpError(400, "A statewide meeting cannot be combined with selected areas.");
  }
  await validateMeetingAreas(nextAreas);
  assertAreaPermission(req.user, currentAreas);
  assertAreaPermission(req.user, nextAreas);
  if (req.user.role !== "SUPER_ADMIN" && meeting.status !== "UPCOMING") {
    throw new HttpError(409, "Only upcoming meetings can be edited.");
  }
  if (input.customLogoDocumentId !== undefined) {
    if (input.customLogoDocumentId) {
      const logo = await Document.findOne({
        _id: input.customLogoDocumentId,
        owner: req.user._id,
        kind: "OTHER",
        mimeType: /^image\/(jpeg|png|webp)$/,
      });
      if (!logo) throw new HttpError(400, "Upload a valid meeting logo first.");
      meeting.customLogoDocument = logo._id;
      meeting.customLogoUrl = undefined;
    } else {
      meeting.customLogoDocument = undefined;
      meeting.customLogoUrl = undefined;
    }
    delete input.customLogoDocumentId;
  }
  Object.assign(meeting, input, { area: nextAreas[0], areas: nextAreas });
  await meeting.save();
  await notifyMeeting(meeting, "updated", previousScope);
  await audit(req, "MEETING_UPDATED", "Meeting", meeting.id);
  res.json({ meeting });
}));

router.post("/:meetingId/cancel", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertMeetingEditor(req.user, meeting);
  assertAreaPermission(req.user, meetingAreas(meeting));
  if (meeting.status !== "UPCOMING") throw new HttpError(409, "Meeting is no longer upcoming.");
  meeting.status = "CANCELLED";
  await meeting.save();
  await notifyMeeting(meeting, "cancelled");
  await audit(req, "MEETING_CANCELLED", "Meeting", meeting.id);
  res.json({ meeting });
}));

router.get("/:meetingId/attendance", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertMeetingVisible(req.user, meetingAreas(meeting));
  const records = await Attendance.find({ meeting: meeting._id }).populate("member", "email ownerName");
  res.json({ items: records });
}));

router.put("/:meetingId/attendance/:memberId", allowRoles("SUPER_ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(["PRESENT", "ABSENT", "EXPECTED"]) }), req.body);
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertAreaPermission(req.user, meetingAreas(meeting));
  const memberAreas = await MembershipApplication.find({
    user: req.params.memberId,
    membershipStatus: "ACTIVE",
  }).distinct("area");
  const scopes = meetingAreas(meeting);
  if (!memberAreas.length || (!scopes.includes("All Tamil Nadu") && !memberAreas.some((area) => scopes.includes(area)))) {
    throw new HttpError(404, "Active member not found in this meeting's area.");
  }
  const record = await Attendance.findOneAndUpdate(
    { meeting: meeting._id, member: req.params.memberId },
    { $set: { status, updatedBy: req.user._id } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ attendance: record });
}));

module.exports = router;

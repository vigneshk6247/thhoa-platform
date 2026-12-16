const express = require("express");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const multer = require("multer");
const { z } = require("zod");
const { config } = require("../config");
const { matchesDeclaredFileType } = require("../fileValidation");
const { protect, allowRoles } = require("../auth");
const { Meeting, Attendance, User, MembershipApplication, Membership, Area, Document } = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");
const { dispatchNotifications } = require("../notificationDispatch");
const { canEditMeeting, canManageMeetingAttendance } = require("../meetingPermissions");
const {
  areaExecutiveFilter,
  meetingIncludesMembers,
  matchingExecutiveAreas,
} = require("../meetingEligibility");
const {
  resolveMeetingNotificationScope,
  targetedMemberApplicationFilter,
} = require("../meetingNotifications");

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

async function authorizeMeetingAttendance(req, meeting) {
  if (!meeting.createdByRole) {
    const creator = await User.findById(meeting.createdBy).select("role");
    if (!creator) {
      throw new HttpError(409, "The meeting creator cannot be verified; attendance management is unavailable.");
    }
    meeting.createdByRole = creator.role;
    await Meeting.updateOne(
      { _id: meeting._id, createdByRole: { $exists: false } },
      { $set: { createdByRole: creator.role } },
    );
  }
  if (!canManageMeetingAttendance(req.user, meeting)) {
    throw new HttpError(403, "You are not authorized to manage attendance for this meeting.");
  }
  assertMeetingVisible(req.user, meetingAreas(meeting));
}

function activeMembershipConditions(now) {
  return [
    { applicationStatus: "APPROVED" },
    { paymentStatus: "SUCCESS" },
    { membershipStatus: "ACTIVE" },
    { $or: [{ validityDate: null }, { validityDate: { $gt: now } }] },
  ];
}

function meetingAreaCondition(meeting) {
  const areas = meetingAreas(meeting);
  return areas.includes("All Tamil Nadu") ? {} : { area: { $in: areas } };
}

async function getEligibleAttendanceMember(user, meeting) {
  if (!user || user.status !== "ACTIVE") {
    throw new HttpError(404, "Active approved member not found.");
  }
  const audience = meeting.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES";
  const meetingAreaNames = meetingAreas(meeting);
  const assignedAreas = user.role === "AREA_ADMIN" ? user.assignedAreas ?? [] : [];
  const eligibleExecutiveAreas = matchingExecutiveAreas(assignedAreas, meetingAreaNames);
  const isEligibleAreaExecutive =
    user.role === "AREA_ADMIN" && eligibleExecutiveAreas.length > 0;
  if (
    audience === "ONLY_AREA_EXECUTIVES" ||
    (user.role === "AREA_ADMIN" && isEligibleAreaExecutive)
  ) {
    if (!isEligibleAreaExecutive) {
      throw new HttpError(404, "Active Area Executive not found in this meeting's area.");
    }
    const now = new Date();
    const applications = await MembershipApplication.find({
      user: user._id,
      ...meetingAreaCondition(meeting),
      $and: activeMembershipConditions(now),
    }).select("_id area hostelName membershipNumber");
    const photo = applications.length
      ? await Document.findOne({
          owner: user._id,
          application: { $in: applications.map((application) => application._id) },
          kind: "passportPhoto",
        }).sort({ createdAt: -1 }).select("_id")
      : null;
    const areas = [...new Set([
      ...eligibleExecutiveAreas,
      ...applications.map((application) => application.area),
    ])];
    return {
      id: String(user._id),
      memberIdNumber: user.memberIdNumber,
      ownerName: user.ownerName,
      area: areas[0],
      areas,
      hostelName: applications[0]?.hostelName ?? "",
      membershipNumber: applications[0]?.membershipNumber,
      membershipStatus: "ACTIVE",
      role: "AREA_ADMIN",
      photoUrl: photo
        ? `/applications/documents/${encodeURIComponent(String(photo._id))}/preview`
        : undefined,
    };
  }
  if (audience === "ONLY_AREA_EXECUTIVES" || user.role !== "MEMBER") {
    throw new HttpError(404, "This meeting is only open to Area Executives.");
  }
  const now = new Date();
  const memberships = await Membership.find({
    owner: user._id,
    status: "ACTIVE",
    $or: [{ validityDate: null }, { validityDate: { $gt: now } }],
  }).select("application").lean();
  const applicationIds = memberships.map((membership) => membership.application);
  if (!applicationIds.length) {
    throw new HttpError(404, "Active approved member not found in this meeting's area.");
  }
  const applications = await MembershipApplication.find({
    _id: { $in: applicationIds },
    user: user._id,
    ...meetingAreaCondition(meeting),
    $and: activeMembershipConditions(now),
  }).select("_id area hostelName membershipNumber");
  if (!applications.length) {
    throw new HttpError(404, "Active approved member not found in this meeting's area.");
  }
  const photo = await Document.findOne({
    owner: user._id,
    application: { $in: applications.map((application) => application._id) },
    kind: "passportPhoto",
  }).sort({ createdAt: -1 }).select("_id");
  const areas = [...new Set(applications.map((application) => application.area))];
  return {
    id: String(user._id),
    memberIdNumber: user.memberIdNumber,
    ownerName: user.ownerName,
    area: applications[0].area,
    areas,
    hostelName: applications[0].hostelName,
    membershipNumber: applications[0].membershipNumber,
    membershipStatus: "ACTIVE",
    role: "MEMBER",
    photoUrl: photo
      ? `/applications/documents/${encodeURIComponent(String(photo._id))}/preview`
      : undefined,
  };
}

async function findEligibleAttendanceMember(identifier, meeting) {
  const normalized = identifier.trim().toUpperCase();
  let user = await User.findOne({ memberIdNumber: normalized });
  if (!user) {
    const now = new Date();
    const application = await MembershipApplication.findOne({
      $or: [
        { applicationRef: normalized },
        { membershipNumber: normalized },
      ],
      $and: activeMembershipConditions(now),
    }).populate("user");
    user = application?.user ?? null;
  }
  return getEligibleAttendanceMember(user, meeting);
}

async function findEligibleAttendanceMembers(meeting) {
  const now = new Date();
  const byUser = new Map();
  const applicationOwners = new Map();
  const includeMembers = meetingIncludesMembers(meeting);

  if (includeMembers) {
    const memberships = await Membership.find({
      status: "ACTIVE",
      $or: [{ validityDate: null }, { validityDate: { $gt: now } }],
    }).select("application").lean();
    const applicationIds = memberships.map((membership) => membership.application);
    if (applicationIds.length) {
      const applications = await MembershipApplication.find({
        _id: { $in: applicationIds },
        ...meetingAreaCondition(meeting),
        $and: activeMembershipConditions(now),
      }).populate("user", "memberIdNumber ownerName status role");

      for (const application of applications) {
        const user = application.user;
        if (!user || user.status !== "ACTIVE" || user.role !== "MEMBER") continue;
        const userId = String(user._id);
        const current = byUser.get(userId) ?? {
          user,
          role: "MEMBER",
          areas: new Set(),
          applicationIds: [],
          hostelName: application.hostelName,
          membershipNumber: application.membershipNumber,
        };
        current.areas.add(application.area);
        current.applicationIds.push(application._id);
        applicationOwners.set(String(application._id), userId);
        byUser.set(userId, current);
      }
    }
  }

  const meetingAreaNames = meetingAreas(meeting);
  const areaAdmins = await User.find(
    areaExecutiveFilter(meetingAreaNames)
  ).select("_id memberIdNumber ownerName assignedAreas");
  for (const admin of areaAdmins) {
    const userId = String(admin._id);
    const scopedAreas = matchingExecutiveAreas(admin.assignedAreas, meetingAreaNames);
    if (!scopedAreas.length) continue;
    const current = byUser.get(userId) ?? {
      user: admin,
      role: "AREA_ADMIN",
      areas: new Set(),
      applicationIds: [],
      hostelName: "",
    };
    current.role = "AREA_ADMIN";
    for (const area of scopedAreas) current.areas.add(area);
    byUser.set(userId, current);
  }

  const memberIdsByUser = new Map();
  for (const [userId, entry] of byUser) {
    memberIdsByUser.set(userId, {
      id: userId,
      memberIdNumber: entry.user.memberIdNumber,
      ownerName: entry.user.ownerName,
      area: [...entry.areas][0],
      areas: [...entry.areas],
      hostelName: entry.hostelName,
      membershipNumber: entry.membershipNumber,
      membershipStatus: "ACTIVE",
      role: entry.role,
    });
  }

  const photoDocuments = applicationOwners.size
    ? await Document.find({
        application: { $in: [...applicationOwners.keys()] },
        kind: "passportPhoto",
      }).select("_id application").sort({ createdAt: -1 }).lean()
    : [];
  for (const document of photoDocuments) {
    const userId = applicationOwners.get(String(document.application));
    const member = memberIdsByUser.get(userId);
    if (member && !member.photoUrl) {
      member.photoUrl = `/applications/documents/${encodeURIComponent(String(document._id))}/preview`;
    }
  }

  return [...memberIdsByUser.values()].sort((left, right) =>
    left.ownerName.localeCompare(right.ownerName)
  );
}

async function getAttendanceMeeting(req) {
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  await authorizeMeetingAttendance(req, meeting);
  return meeting;
}

function assertAttendanceOpen(meeting) {
  if (meeting.attendanceStatus !== "OPEN") {
    throw new HttpError(409, "Attendance is not currently open for this meeting.");
  }
}

function isDuplicateAttendance(error) {
  return error && error.code === 11000;
}

async function validateMeetingAreas(areas) {
  if (areas.includes("All Tamil Nadu")) return;
  const active = await Area.find({ name: { $in: areas }, active: true }).distinct("name");
  if (active.length !== areas.length) {
    throw new HttpError(400, "One or more selected areas do not exist or are inactive.");
  }
}

async function notifyMeeting(meeting, verb, previousScope) {
  const {
    areas,
    notificationAreas,
    isStatewide,
    notifyAllAreaExecutives,
    notifyMembers,
  } =
    resolveMeetingNotificationScope(meeting, previousScope);
  const recipients = [];
  if (notifyMembers) {
    const now = new Date();
    const activeMemberships = await Membership.find({
      status: "ACTIVE",
      $or: [{ validityDate: null }, { validityDate: { $gt: now } }],
    }).select("application").lean();
    const applicationIds = activeMemberships.map((membership) => membership.application);
    const apps = applicationIds.length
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
    recipients.push(
      ...apps
        .filter((app) => app.user)
        .map((app) => ({ _id: app.user, targetRole: "MEMBER" }))
    );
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
      targetAudience: meeting.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES",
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
  const [meetings, total] = await Promise.all([
    Meeting.find(filter).populate("createdBy", "ownerName role").populate("customLogoDocument", "originalName").sort({ date: 1 }).skip(skip).limit(limit),
    Meeting.countDocuments(filter),
  ]);
  const items = meetings.map((meeting) => {
    const creatorId = meeting.populated("createdBy") ?? meeting.createdBy?._id ?? meeting.createdBy;
    return {
      ...meeting.toObject(),
      createdById: creatorId ? String(creatorId) : undefined,
    };
  });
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
    createdByRole: req.user.role,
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

router.post("/:meetingId/attendance/start", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await getAttendanceMeeting(req);
  if (meeting.status === "CANCELLED") {
    throw new HttpError(409, "Attendance cannot be started for a cancelled meeting.");
  }
  if (meeting.attendanceStatus === "OPEN") {
    throw new HttpError(409, "Attendance is already open for this meeting.");
  }
  if (meeting.attendanceStatus === "CLOSED") {
    throw new HttpError(409, "Attendance has already been stopped for this meeting.");
  }
  meeting.attendanceStatus = "OPEN";
  meeting.attendanceStartedAt = new Date();
  meeting.attendanceStartedBy = req.user._id;
  await meeting.save();
  await audit(req, "MEETING_ATTENDANCE_STARTED", "Meeting", meeting.id);
  res.json({
    attendanceStatus: meeting.attendanceStatus,
    startedAt: meeting.attendanceStartedAt,
  });
}));

router.post("/:meetingId/attendance/stop", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await getAttendanceMeeting(req);
  assertAttendanceOpen(meeting);
  meeting.attendanceStatus = "CLOSED";
  meeting.attendanceStoppedAt = new Date();
  meeting.attendanceStoppedBy = req.user._id;
  await meeting.save();
  await audit(req, "MEETING_ATTENDANCE_STOPPED", "Meeting", meeting.id);
  res.json({
    attendanceStatus: meeting.attendanceStatus,
    stoppedAt: meeting.attendanceStoppedAt,
  });
}));

router.post("/:meetingId/attendance/validate", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { identifier } = parse(
    z.object({ identifier: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/) }),
    req.body
  );
  const meeting = await getAttendanceMeeting(req);
  assertAttendanceOpen(meeting);
  const member = await findEligibleAttendanceMember(identifier, meeting);
  res.json({ member });
}));

async function recordAttendance(req, meeting, member, verificationMethod, manualReason) {
  const now = new Date();
  let record;
  try {
    record = await Attendance.findOneAndUpdate(
      {
        meeting: meeting._id,
        member: member.id,
        status: { $ne: "PRESENT" },
      },
      {
        $set: {
          status: "PRESENT",
          checkedInAt: now,
          recordedBy: req.user._id,
          updatedBy: req.user._id,
          verificationMethod,
          ...(manualReason ? { manualReason } : {}),
        },
        ...(manualReason ? {} : { $unset: { manualReason: 1 } }),
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  } catch (error) {
    if (isDuplicateAttendance(error)) {
      throw new HttpError(409, "This member has already been marked present.");
    }
    throw error;
  }
  if (!record) throw new HttpError(409, "Could not record attendance. Please try again.");
  return record;
}

router.post("/:meetingId/attendance/check-in", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { identifier, confirmIdentity } = parse(
    z.object({
      identifier: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/),
      confirmIdentity: z.literal(true),
    }),
    req.body
  );
  const meeting = await getAttendanceMeeting(req);
  assertAttendanceOpen(meeting);
  const member = await findEligibleAttendanceMember(identifier, meeting);
  if (!member.photoUrl) {
    throw new HttpError(409, "No profile photo is available for identity comparison. Use manual attendance with a reason.");
  }
  const attendance = await recordAttendance(req, meeting, member, "QR");
  await audit(req, "MEETING_ATTENDANCE_QR_CHECK_IN", "Attendance", attendance.id, {
    meetingId: meeting.id,
    memberId: member.id,
    verificationMethod: "QR",
  });
  res.status(201).json({ attendance });
}));

router.post("/:meetingId/attendance/manual", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { identifier, reason } = parse(
    z.object({
      identifier: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/),
      reason: z.string().trim().min(5).max(500),
    }),
    req.body
  );
  const meeting = await getAttendanceMeeting(req);
  assertAttendanceOpen(meeting);
  const member = await findEligibleAttendanceMember(identifier, meeting);
  const attendance = await recordAttendance(req, meeting, member, "MANUAL", reason);
  await audit(req, "MEETING_ATTENDANCE_MANUAL_CHECK_IN", "Attendance", attendance.id, {
    meetingId: meeting.id,
    memberId: member.id,
    verificationMethod: "MANUAL",
    reason,
  });
  res.status(201).json({ attendance });
}));

router.get("/:meetingId/attendance/report", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await getAttendanceMeeting(req);
  const members = await findEligibleAttendanceMembers(meeting);
  const memberIds = members.map((member) => member.id);
  const records = memberIds.length
    ? await Attendance.find({
        meeting: meeting._id,
        member: { $in: memberIds },
      }).populate("recordedBy", "ownerName role").populate("updatedBy", "ownerName role").lean()
    : [];
  const byMember = new Map(records.map((record) => [String(record.member), record]));
  const items = members.map((member) => {
    const record = byMember.get(member.id);
    return {
      member,
      attendanceId: record ? String(record._id) : undefined,
      status: record?.status ?? "EXPECTED",
      checkedInAt: record?.checkedInAt,
      verificationMethod: record?.verificationMethod,
      recordedBy: record?.recordedBy
        ? { name: record.recordedBy.ownerName, role: record.recordedBy.role }
        : undefined,
      updatedBy: record?.updatedBy
        ? { name: record.updatedBy.ownerName, role: record.updatedBy.role }
        : undefined,
      manualReason: record?.manualReason,
    };
  });
  const presentCount = items.filter((item) => item.status === "PRESENT").length;
  res.json({
    session: {
      status: meeting.attendanceStatus,
      startedAt: meeting.attendanceStartedAt,
      stoppedAt: meeting.attendanceStoppedAt,
    },
    counts: {
      present: presentCount,
      absent: meeting.attendanceStatus === "CLOSED"
        ? members.length - presentCount
        : items.filter((item) => item.status === "ABSENT").length,
      totalEligible: members.length,
    },
    items,
  });
}));

router.get("/:meetingId/attendance", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await getAttendanceMeeting(req);
  const records = await Attendance.find({ meeting: meeting._id })
    .populate("member", "memberIdNumber email ownerName")
    .populate("recordedBy", "ownerName role")
    .populate("updatedBy", "ownerName role");
  res.json({
    session: {
      status: meeting.attendanceStatus,
      startedAt: meeting.attendanceStartedAt,
      stoppedAt: meeting.attendanceStoppedAt,
    },
    items: records.filter((record) => record.member),
  });
}));

router.put("/:meetingId/attendance/:memberId", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { status, reason } = parse(
    z.object({
      status: z.enum(["PRESENT", "ABSENT", "EXPECTED"]),
      reason: z.string().trim().min(5).max(500),
    }),
    req.body
  );
  const meeting = await getAttendanceMeeting(req);
  const member = await getEligibleAttendanceMember(
    await User.findById(req.params.memberId),
    meeting
  );
  const previous = await Attendance.findOne({
    meeting: meeting._id,
    member: member.id,
  }).select("status");
  const attendance = await Attendance.findOneAndUpdate(
    { meeting: meeting._id, member: member.id },
    {
      $set: {
        status,
        updatedBy: req.user._id,
        verificationMethod: "MANUAL",
        manualReason: reason,
        ...(status === "PRESENT" ? { checkedInAt: new Date() } : {}),
      },
      $setOnInsert: { recordedBy: req.user._id },
      ...(status === "PRESENT" ? {} : { $unset: { checkedInAt: 1 } }),
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );
  await audit(req, "MEETING_ATTENDANCE_CORRECTED", "Attendance", attendance.id, {
    meetingId: meeting.id,
    memberId: member.id,
    previousStatus: previous?.status,
    status,
    verificationMethod: "MANUAL",
    reason,
  });
  res.json({ attendance });
}));

module.exports = router;

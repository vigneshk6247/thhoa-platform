const express = require("express");
const { z } = require("zod");
const { protect, allowRoles } = require("../auth");
const { Meeting, Attendance, User, MembershipApplication, Notification } = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");

const router = express.Router();
router.use(protect);

const meetingInput = z.object({
  title: z.string().trim().min(4).max(200),
  date: z.coerce.date(),
  startTime: z.string().trim().min(3).max(30),
  endTime: z.string().trim().min(3).max(30),
  venue: z.string().trim().min(3).max(200),
  address: z.string().trim().min(6).max(500),
  district: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(3000),
  agenda: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  additionalDetails: z.string().trim().max(1000).optional(),
  posterTemplate: z.enum(["navy-gold", "teal-community", "white-institutional"]).default("navy-gold"),
  customLogoUrl: z.string().url().max(2048).optional(),
  imageUrl: z.string().url().max(2048).optional(),
  targetAudience: z.enum(["ALL_MEMBERS_AND_EXECUTIVES", "ONLY_AREA_EXECUTIVES"]).default("ALL_MEMBERS_AND_EXECUTIVES"),
});

function assertAreaPermission(user, area) {
  if (user.role === "AREA_ADMIN" && !user.assignedAreas.includes(area)) {
    throw new HttpError(403, "Meeting is outside your assigned area.");
  }
}

async function notifyMeeting(meeting, verb) {
  let recipients;
  if (meeting.targetAudience === "ONLY_AREA_EXECUTIVES") {
    const areaAdmins = await User.find({ role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: meeting.area }).select("_id");
    recipients = areaAdmins.map(({ _id }) => ({ _id, targetRole: "AREA_EXECUTIVE" }));
  } else {
    const apps = await MembershipApplication.find({
      membershipStatus: "ACTIVE",
      ...(meeting.area === "All Tamil Nadu" ? {} : { area: meeting.area }),
    }).select("user");
    recipients = apps.map((app) => ({ _id: app.user, targetRole: "MEMBER" }));
  }
  const superAdmins = await User.find({ role: "SUPER_ADMIN", status: "ACTIVE" }).select("_id");
  recipients.push(...superAdmins.map(({ _id }) => ({ _id, targetRole: "SUPER_ADMIN" })));
  recipients = [...new Map(recipients.map((recipient) => [String(recipient._id), recipient])).values()];
  if (!recipients.length) return;
  const message = `${meeting.title} (${meeting.date.toISOString().slice(0, 10)}) has been ${verb}.`;
  await Notification.insertMany(recipients.map(({ _id, targetRole }) => ({
    recipient: _id,
    title: `Meeting ${verb}`,
    message,
    category: "MEETING",
    data: {
      meetingId: String(meeting._id),
      area: meeting.area,
      targetAudience: meeting.targetAudience,
      targetRole,
    },
  })));
}

router.get("/", asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.user.role === "AREA_ADMIN") filter.area = { $in: req.user.assignedAreas };
  if (req.user.role === "MEMBER") {
    const activeApps = await MembershipApplication.find({ user: req.user._id, membershipStatus: "ACTIVE" }).select("area");
    const areas = activeApps.map((item) => item.area);
    filter.targetAudience = { $ne: "ONLY_AREA_EXECUTIVES" };
    filter.area = { $in: [...new Set([...areas, "All Tamil Nadu"])] };
  }
  const [items, total] = await Promise.all([
    Meeting.find(filter).populate("createdBy", "ownerName role").sort({ date: 1 }).skip(skip).limit(limit),
    Meeting.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.post("/", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(meetingInput, req.body);
  assertAreaPermission(req.user, input.area);
  const meeting = await Meeting.create({ ...input, createdBy: req.user._id });
  await notifyMeeting(meeting, "scheduled");
  await audit(req, "MEETING_CREATED", "Meeting", meeting.id, { area: meeting.area });
  res.status(201).json({ meeting });
}));

router.patch("/:meetingId", allowRoles("SUPER_ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(meetingInput.partial(), req.body);
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertAreaPermission(req.user, meeting.area);
  assertAreaPermission(req.user, input.area || meeting.area);
  if (req.user.role !== "SUPER_ADMIN" && meeting.status !== "UPCOMING") {
    throw new HttpError(409, "Only upcoming meetings can be edited.");
  }
  Object.assign(meeting, input);
  await meeting.save();
  await notifyMeeting(meeting, "updated");
  await audit(req, "MEETING_UPDATED", "Meeting", meeting.id);
  res.json({ meeting });
}));

router.post("/:meetingId/cancel", allowRoles("SUPER_ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertAreaPermission(req.user, meeting.area);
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
  assertAreaPermission(req.user, meeting.area);
  const records = await Attendance.find({ meeting: meeting._id }).populate("member", "email ownerName");
  res.json({ items: records });
}));

router.put("/:meetingId/attendance/:memberId", allowRoles("SUPER_ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(["PRESENT", "ABSENT", "EXPECTED"]) }), req.body);
  const meeting = await Meeting.findById(req.params.meetingId);
  if (!meeting) throw new HttpError(404, "Meeting not found.");
  assertAreaPermission(req.user, meeting.area);
  const memberAreas = await MembershipApplication.find({
    user: req.params.memberId,
    membershipStatus: "ACTIVE",
  }).distinct("area");
  if (!memberAreas.length || (meeting.area !== "All Tamil Nadu" && !memberAreas.includes(meeting.area))) {
    throw new HttpError(404, "Active member not found in this meeting's area.");
  }
  const record = await Attendance.findOneAndUpdate(
    { meeting: meeting._id, member: req.params.memberId },
    { $set: { status, updatedBy: req.user._id } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ attendance: record });
}));

module.exports = router;

const mongoose = require("mongoose");
const express = require("express");
const fs = require("node:fs/promises");
const { z } = require("zod");
const { hasAreaNameConflict, normalizeAreaName } = require("../areaNames");
const { protect, allowRoles } = require("../auth");
const { getUserProfile } = require("../userProfile");
const {
  User, MembershipApplication, Hostel, Notification, Area, District,
  AreaDocument, Document, Content, Category, ensureContentCategories, License, AuditLog, ContactEnquiry, Meeting, Membership,
} = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");
const { dispatchNotifications } = require("../notificationDispatch");
const { hydrateApplicationsPlan, reconcileApplicationPlan } = require("../membershipPlan");
const { canAccessPrivateDocument } = require("../documentAccess");
const {
  singleUpload,
  multipleUpload,
  createDocumentRecord,
  getDocumentFilePath,
  removeDocumentRecord,
} = require("../uploadStorage");

const router = express.Router();
router.use(protect);

function makeSlug(value) {
  return String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

async function uniqueContentSlug(title, excludeId) {
  const base = makeSlug(title) || "content";
  let slug = base;
  let suffix = 2;
  while (await Content.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${base}-${suffix++}`;
  }
  return slug;
}

function validateGalleryData(data) {
  const imageIds = data.imageDocumentIds;
  if (!Array.isArray(imageIds) || imageIds.length < 1 || imageIds.length > 10 || imageIds.some((id) => typeof id !== "string")) {
    throw new HttpError(400, "Gallery posts require between 1 and 10 images.");
  }
  const primaryImageIndex = data.primaryImageIndex ?? 0;
  if (!Number.isInteger(primaryImageIndex) || primaryImageIndex < 0 || primaryImageIndex >= imageIds.length) {
    throw new HttpError(400, "Choose a valid primary gallery image.");
  }
  if (
    data.primaryImageDocumentId !== undefined &&
    (typeof data.primaryImageDocumentId !== "string" || !imageIds.includes(data.primaryImageDocumentId))
  ) {
    throw new HttpError(400, "Choose a primary image from the gallery.");
  }
  if (
    typeof data.caption !== "string" || !data.caption.trim() ||
    typeof data.category !== "string" || !data.category.trim() ||
    typeof data.aspect !== "string" || !["landscape", "portrait", "square"].includes(data.aspect)
  ) {
    throw new HttpError(400, "Gallery category, caption, and image aspect are required.");
  }
}

function validateNewsData(data) {
  const requiredText = ["excerpt", "category", "publishedLabel", "publishedISO", "readingTime", "author"];
  if (requiredText.some((key) => typeof data[key] !== "string" || !data[key].trim())) {
    throw new HttpError(400, "News excerpt, category, publication details, reading time, and author are required.");
  }
  if (Number.isNaN(Date.parse(data.publishedISO))) {
    throw new HttpError(400, "News published date must be valid.");
  }
  if (!Array.isArray(data.content) || !data.content.some((paragraph) => typeof paragraph === "string" && paragraph.trim())) {
    throw new HttpError(400, "Add at least one News article paragraph.");
  }
  if (
    !(typeof data.coverImageDocumentId === "string" && data.coverImageDocumentId.trim()) &&
    !(typeof data.coverImage === "string" && data.coverImage.trim())
  ) {
    throw new HttpError(400, "A News cover image is required.");
  }
}

router.patch("/me/profile", asyncHandler(async (req, res) => {
  const isAdministrator = ["SUPER_ADMIN", "ADMIN", "AREA_ADMIN"].includes(req.user.role);
  const requiresRegisteredArea = ["SUPER_ADMIN", "ADMIN"].includes(req.user.role);
  const previousApplication = req.user.role === "MEMBER" && req.body.area
    ? await MembershipApplication.findOne({ user: req.user._id }).select("_id area")
    : null;
  const memberProfileInput = z.object({
    ownerName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().regex(/^[+\d\s()-]{10,16}$/).optional(),
    hostelName: z.string().trim().min(2).max(160).optional(),
    hostelCategory: z.enum(["MENS", "WOMENS"]).optional(),
    bedCapacity: z.number().int().min(5).max(5000).optional(),
    district: z.string().trim().min(2).max(80).optional(),
    area: z.string().trim().min(2).max(120).optional(),
    address: z.string().trim().min(10).max(500).optional(),
    pinCode: z.string().trim().regex(/^[1-9]\d{5}$/).optional(),
  });
  const administratorProfileInput =
    memberProfileInput.pick({ ownerName: true, phone: true }).strict();
  const input = isAdministrator
    ? parse(
        requiresRegisteredArea
          ? administratorProfileInput.extend({
              registeredArea: z.string().trim().min(2).max(120),
            })
          : administratorProfileInput,
        req.body
      )
    : parse(memberProfileInput, req.body);
  if (requiresRegisteredArea) {
    const registeredArea = await Area.findOne({
      name: input.registeredArea,
      active: true,
    }).select("name");
    if (!registeredArea) {
      throw new HttpError(400, "Select a valid active Registered Area/Zone.");
    }
    input.registeredArea = registeredArea.name;
  }
  Object.assign(req.user, input);
  await req.user.save();
  const applicationFields = [
    "ownerName", "phone", "hostelName", "hostelCategory", "bedCapacity",
    "district", "area", "address", "pinCode",
  ];
  const applicationUpdates = isAdministrator
    ? {}
    : Object.fromEntries(
    applicationFields
      .filter((field) => input[field] !== undefined)
      .map((field) => [field, input[field]])
  );
  if (Object.keys(applicationUpdates).length) {
    await MembershipApplication.updateMany(
      { user: req.user._id },
      { $set: applicationUpdates }
    );
  }
  const hostelUpdates = isAdministrator
    ? {}
    : Object.fromEntries(
    ["hostelName", "hostelCategory", "bedCapacity", "district", "area", "address", "pinCode"]
      .filter((field) => input[field] !== undefined)
    .map((field) => [
      field === "hostelName" ? "name" : field === "hostelCategory" ? "category" : field,
      input[field],
    ])
  );
  if (Object.keys(hostelUpdates).length) {
    await Hostel.updateOne(
      { owner: req.user._id, isPrimaryBranch: true },
      { $set: hostelUpdates }
    );
  }
  if (
    previousApplication &&
    input.area &&
    previousApplication.area !== input.area
  ) {
    const [admins, areaAdmins] = await Promise.all([
      User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
      User.find({
        role: "AREA_ADMIN",
        status: "ACTIVE",
        assignedAreas: { $in: [previousApplication.area, input.area] },
      }).select("_id role"),
    ]);
    await dispatchNotifications({
      recipients: [
        { _id: req.user._id, targetRole: "MEMBER" },
        ...admins,
        ...areaAdmins,
      ],
      eventKey: `member-area-change:${previousApplication.id}:${Date.now()}`,
      title: "Member area updated",
      message: `${req.user.ownerName} changed their area from ${previousApplication.area} to ${input.area}.`,
      category: "AREA_ASSIGNMENT",
      data: {
        memberId: String(req.user._id),
        applicationId: String(previousApplication._id),
        memberName: req.user.ownerName,
        memberIdNumber: req.user.memberIdNumber,
        memberPhone: req.user.phone,
        memberEmail: req.user.email,
        hostelName: previousApplication.hostelName,
        membershipStatus: previousApplication.membershipStatus,
        previousArea: previousApplication.area,
        area: input.area,
        status: "UPDATED",
      },
    });
  }
  res.json({ user: await getUserProfile(req.user) });
}));

router.get("/me/profile", asyncHandler(async (req, res) => {
  res.json({ user: await getUserProfile(req.user) });
}));

router.get("/me/membership", asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const [memberships, applications] = await Promise.all([
    Membership.find({ owner: req.user._id }).populate("branchIds", "name area district status").sort({ createdAt: -1 }),
    MembershipApplication.find({ user: req.user._id })
      .populate("user", "createdAt")
      .sort({ createdAt: -1 }),
  ]);
  await hydrateApplicationsPlan(applications);
  await reconcileApplicationPlan(req.user._id);
  res.json({ memberships, applications });
}));

router.get("/me/hostels", allowRoles("MEMBER", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const filter = req.user.role === "AREA_ADMIN"
    ? { area: { $in: req.user.assignedAreas } }
    : { owner: req.user._id };
  res.json({ items: await Hostel.find(filter).sort({ createdAt: -1 }) });
}));

router.get("/me/notifications", asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const { page, limit, skip } = pagination(req.query);
  const filter = { recipient: req.user._id };
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.patch("/me/notifications/:notificationId/read", asyncHandler(async (req, res) => {
  const item = await Notification.findOneAndUpdate(
    { _id: req.params.notificationId, recipient: req.user._id },
    { $set: { readAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!item) throw new HttpError(404, "Notification not found.");
  res.json({ notification: item });
}));

router.post("/me/notifications/read-all", asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, readAt: { $exists: false } },
    { $set: { readAt: new Date() } }
  );
  res.json({ modifiedCount: result.modifiedCount });
}));

router.get("/admin/members", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const { page, limit, skip } = pagination(req.query);
  const appFilter = {};
  if (req.query.status) appFilter.membershipStatus = req.query.status;
  if (req.query.area) appFilter.area = req.query.area;
  if (req.user.role === "AREA_ADMIN") {
    appFilter.area = { $in: req.user.assignedAreas };
  }
  const [items, total] = await Promise.all([
    MembershipApplication.find(appFilter)
      .populate("user", "createdAt")
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    MembershipApplication.countDocuments(appFilter),
  ]);
  await hydrateApplicationsPlan(items);
  res.json(pageResult(items, total, page, limit));
}));

router.get("/admin/dashboard", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const applicationFilter = req.user.role === "AREA_ADMIN"
    ? { area: { $in: req.user.assignedAreas } }
    : {};
  const hostelFilter = req.user.role === "AREA_ADMIN"
    ? {
        $or: [
          { owner: req.user._id },
          ...(req.user.assignedAreas.length
            ? [{ area: { $in: req.user.assignedAreas } }]
            : []),
        ],
      }
    : {};
  const hostelIds = await Hostel.find(hostelFilter).distinct("_id");
  const [totalApplications, pendingApplications, activeMembers, totalHostels, pendingLicenses, expiredLicenses, upcomingMeetings, unreadNotifications] = await Promise.all([
    MembershipApplication.countDocuments(applicationFilter),
    MembershipApplication.countDocuments({ ...applicationFilter, applicationStatus: "PENDING_APPROVAL" }),
    MembershipApplication.countDocuments({ ...applicationFilter, membershipStatus: "ACTIVE" }),
    Hostel.countDocuments(hostelFilter),
    License.countDocuments({ hostel: { $in: hostelIds }, status: { $in: ["PENDING_APPROVAL", "PENDING_RENEWAL_APPROVAL"] } }),
    License.countDocuments({ hostel: { $in: hostelIds }, expiryDate: { $lt: new Date() } }),
    Meeting.countDocuments({ ...(req.user.role === "AREA_ADMIN" ? { area: { $in: req.user.assignedAreas } } : {}), status: "UPCOMING", date: { $gte: new Date() } }),
    Notification.countDocuments({ recipient: req.user._id, readAt: { $exists: false } }),
  ]);
  res.json({ totalApplications, pendingApplications, activeMembers, totalHostels, pendingLicenses, expiredLicenses, upcomingMeetings, unreadNotifications });
}));

router.get("/admin/licenses", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const hostelFilter = req.user.role === "AREA_ADMIN"
    ? {
        $or: [
          { owner: req.user._id },
          ...(req.user.assignedAreas.length
            ? [{ area: { $in: req.user.assignedAreas } }]
            : []),
        ],
      }
    : {};
  const hostelIds = await Hostel.find(hostelFilter).distinct("_id");
  const filter = { hostel: { $in: hostelIds } };
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    License.find(filter).populate("hostel", "name area district").populate("document", "kind originalName mimeType size").sort({ expiryDate: 1 }).skip(skip).limit(limit),
    License.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.get("/admin/certificates", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const [items, areaDocuments] = await Promise.all([
    MembershipApplication.find({ membershipStatus: "ACTIVE" }).select(
      "ownerName email phone hostelName district area membershipNumber subscriptionTier validityDate approvedAt"
    ).sort({ ownerName: 1 }),
    AreaDocument.find()
      .populate("areaAdmin", "email ownerName phone")
      .populate("document", "kind originalName mimeType size")
      .populate("history.document", "originalName mimeType size")
      .sort({ createdAt: -1 }),
  ]);
  await hydrateApplicationsPlan(items);
  res.json({ items, areaDocuments });
}));

router.get("/admin/documents", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.applicationId) filter.application = req.query.applicationId;
  if (req.query.hostelId) filter.hostel = req.query.hostelId;
  if (req.query.status) filter.reviewStatus = req.query.status;
  const items = await Document.find(filter).select("-storedName -sha256").populate("owner", "email ownerName").sort({ createdAt: -1 });
  res.json({ items });
}));

router.post("/admin/documents/:documentId/review", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({ decision: z.enum(["APPROVED", "REJECTED"]), reason: z.string().trim().max(1000).optional() }), req.body);
  if (input.decision === "REJECTED" && !input.reason) throw new HttpError(400, "A rejection reason is required.");
  const document = await Document.findByIdAndUpdate(
    req.params.documentId,
    { $set: { reviewStatus: input.decision, rejectionReason: input.decision === "REJECTED" ? input.reason : undefined, reviewedBy: req.user._id, reviewedAt: new Date() } },
    { returnDocument: "after", runValidators: true }
  ).select("-storedName -sha256");
  if (!document) throw new HttpError(404, "Document not found.");
  await audit(req, `DOCUMENT_${input.decision}`, "Document", document.id);
  res.json({ document });
}));

router.get("/admin/audit-logs", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const [items, total] = await Promise.all([
    AuditLog.find().populate("actor", "email ownerName role").sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(),
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.get("/admin/enquiries", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = req.query.status ? { status: req.query.status } : {};
  const [items, total] = await Promise.all([
    ContactEnquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ContactEnquiry.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.patch("/admin/enquiries/:enquiryId", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(["NEW", "IN_PROGRESS", "CLOSED"]) }), req.body);
  const enquiry = await ContactEnquiry.findByIdAndUpdate(req.params.enquiryId, { $set: { status } }, { returnDocument: "after" });
  if (!enquiry) throw new HttpError(404, "Enquiry not found.");
  await audit(req, "ENQUIRY_STATUS_UPDATED", "ContactEnquiry", enquiry.id, { status });
  res.json({ enquiry });
}));

router.patch("/admin/members/:userId/status", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) }), req.body);
  const user = await User.findByIdAndUpdate(req.params.userId, { $set: { status }, $inc: { tokenVersion: 1 } }, { returnDocument: "after" });
  if (!user) throw new HttpError(404, "User not found.");
  const applications = await MembershipApplication.find({ user: user._id }).select("_id area");
  await MembershipApplication.updateMany(
    { user: user._id, membershipStatus: { $in: ["ACTIVE", "SUSPENDED"] } },
    { $set: { membershipStatus: status === "ACTIVE" ? "ACTIVE" : "SUSPENDED" } }
  );
  await Membership.updateMany(
    { owner: user._id, status: { $in: ["ACTIVE", "SUSPENDED"] } },
    { $set: { status: status === "ACTIVE" ? "ACTIVE" : "SUSPENDED" } }
  );
  await audit(req, `MEMBER_${status}`, "User", user.id);
  await dispatchNotifications({
    recipients: [{ _id: user._id, targetRole: "MEMBER" }],
    eventKey: `member-account:${user.id}:${status}:${user.updatedAt?.getTime() ?? Date.now()}`,
    title: status === "ACTIVE" ? "Membership account reinstated" : "Membership account suspended",
    message: status === "ACTIVE"
      ? "Your TNHOA account has been reinstated."
      : "Your TNHOA account has been suspended. Contact the association for assistance.",
    category: "MEMBERSHIP",
    data: {
      memberId: applications[0]?.id ?? user.id,
      applicationId: applications[0]?.id,
    },
  });
  res.json({ user: { id: user.id, email: user.email, status: user.status } });
}));

router.get("/admin/areas", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const filter = req.user.role === "AREA_ADMIN" ? { name: { $in: req.user.assignedAreas } } : {};
  res.json({ items: await Area.find(filter).sort({ district: 1, name: 1 }) });
}));

router.get("/admin/districts", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  res.json({ items: await District.find({ active: true }).sort({ name: 1 }) });
}));

router.post("/admin/districts", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    name: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100).default("Tamil Nadu"),
  }), req.body);
  if (input.type === "NEWS") {
    const required = ["excerpt", "readingTime", "publishedLabel", "publishedISO", "author", "category", "content"];
    if (required.some((key) => {
      const value = input.data[key];
      return value === undefined || value === null || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && value.length === 0);
    })) throw new HttpError(400, "All required news fields must be completed.");
  }
  if (input.slug) {
    const duplicate = await Content.findOne({ slug: input.slug, _id: { $ne: req.params.contentId } }).select("_id");
    if (duplicate) throw new HttpError(409, "This content slug is already in use.");
  }
  if (await District.exists({ name: input.name })) {
    throw new HttpError(409, "This district already exists.");
  }
  const district = await District.create(input);
  await audit(req, "DISTRICT_CREATED", "District", district.id);
  res.status(201).json({ district });
}));

router.post("/admin/areas", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    district: z.string().trim().min(2).max(80),
    name: z.string().trim().min(2).max(120),
    code: z.string().trim().min(2).max(20),
    pincode: z.string().regex(/^[1-9]\d{5}$/).optional(),
    description: z.string().trim().max(500).optional(),
  }), req.body);
  if (!(await District.exists({ name: input.district, active: true }))) {
    throw new HttpError(400, "Select an active district before creating an area.");
  }
  const existingAreas = await Area.find().select("district name").lean();
  if (hasAreaNameConflict(input.name, input.district, existingAreas)) {
    throw new HttpError(409, "An area with this name already exists in this district.");
  }
  const area = await Area.create({
    ...input,
    districtKey: normalizeAreaName(input.district),
    nameKey: normalizeAreaName(input.name),
  });
  await audit(req, "AREA_CREATED", "Area", area.id);
  res.status(201).json({ area });
}));

router.patch("/admin/areas/:areaId", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    district: z.string().trim().min(2).max(80).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    code: z.string().trim().min(2).max(20).optional(),
    pincode: z.string().regex(/^[1-9]\d{5}$/).optional(),
    description: z.string().trim().max(500).optional(),
    active: z.boolean().optional(),
  }), req.body);
  if (input.district && !(await District.exists({ name: input.district, active: true }))) {
    throw new HttpError(400, "Select an active district.");
  }
  let currentArea;
  if (input.name !== undefined || input.district !== undefined) {
    currentArea = await Area.findById(req.params.areaId).select("district name").lean();
    if (!currentArea) throw new HttpError(404, "Area not found.");
    const district = input.district ?? currentArea.district;
    const name = input.name ?? currentArea.name;
    const existingAreas = await Area.find().select("district name").lean();
    if (hasAreaNameConflict(name, district, existingAreas, req.params.areaId)) {
      throw new HttpError(409, "An area with this name already exists in this district.");
    }
  }
  const update = {
    ...input,
    ...(input.district !== undefined ? { districtKey: normalizeAreaName(input.district) } : {}),
    ...(input.name !== undefined ? { nameKey: normalizeAreaName(input.name) } : {}),
  };
  const area = await Area.findByIdAndUpdate(req.params.areaId, { $set: update }, { returnDocument: "after", runValidators: true });
  if (!area) throw new HttpError(404, "Area not found.");
  await audit(req, "AREA_UPDATED", "Area", area.id);
  res.json({ area });
}));

router.get("/admin/area-admins", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const items = await User.find({ role: "AREA_ADMIN" })
    .select("email ownerName phone status assignedAreas memberIdNumber profilePhotoDocument createdAt");
  res.json({ items });
}));

router.get("/admin/administrators", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const items = await User.find({
    role: { $in: ["ADMIN", "SUPER_ADMIN"] },
    status: "ACTIVE",
  }).select("email ownerName phone role designation status assignedAreas memberIdNumber registeredArea profilePhotoDocument createdAt").sort({ ownerName: 1 });
  res.json({ items });
}));

const stateAdminDesignation = z.enum([
  "STATE_PRESIDENT",
  "STATE_SECRETARY",
  "STATE_VICE_PRESIDENT",
  "STATE_JOINT_SECRETARY",
]);

async function assignStateAdministrator({ email, userId, designation, replaceExisting }) {
  const session = await mongoose.startSession();
  let assignedUser;
  try {
    await session.withTransaction(async () => {
      const target = await User.findOne(
        userId ? { _id: userId } : { email }
      ).session(session);
      if (!target) throw new HttpError(404, "Verified account not found.");
      if (!["MEMBER", "ADMIN"].includes(target.role)) {
        throw new HttpError(409, "Only a member or existing State Admin account can be assigned.");
      }

      const isSingleSeat = ["STATE_PRESIDENT", "STATE_SECRETARY"].includes(designation);
      const incumbent = isSingleSeat
        ? await User.findOne({
            role: "ADMIN",
            designation,
            _id: { $ne: target._id },
          }).session(session)
        : null;
      if (incumbent && !replaceExisting) {
        throw new HttpError(409, "This designation is already assigned. Confirm replacement to continue.");
      }
      if (incumbent) {
        incumbent.role = "MEMBER";
        incumbent.designation = undefined;
        incumbent.assignedAreas = [];
        incumbent.tokenVersion += 1;
        await incumbent.save({ session });
      }

      const roleChanged = target.role !== "ADMIN";
      target.role = "ADMIN";
      target.designation = designation;
      target.assignedAreas = [];
      if (roleChanged) target.tokenVersion += 1;
      await target.save({ session });
      assignedUser = target;
    });
  } finally {
    await session.endSession();
  }
  return assignedUser;
}

router.get("/admin/state-admins", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const items = await User.find({ role: "ADMIN" })
    .select("email ownerName phone role designation status assignedAreas memberIdNumber profilePhotoDocument createdAt")
    .sort({ designation: 1, ownerName: 1 });
  res.json({ items });
}));

router.post("/admin/state-admins", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    designation: stateAdminDesignation,
    replaceExisting: z.boolean().default(false),
  }), req.body);
  const user = await assignStateAdministrator(input);
  await audit(req, "STATE_ADMIN_ASSIGNED", "User", user.id, { designation: input.designation });
  res.status(200).json({ user: {
    id: user.id,
    email: user.email,
    ownerName: user.ownerName,
    role: user.role,
    designation: user.designation,
    status: user.status,
  } });
}));

router.patch("/admin/state-admins/:userId", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    designation: stateAdminDesignation,
    replaceExisting: z.boolean().default(false),
  }), req.body);
  const user = await assignStateAdministrator({ userId: req.params.userId, ...input });
  await audit(req, "STATE_ADMIN_UPDATED", "User", user.id, { designation: input.designation });
  res.json({ user: {
    id: user.id,
    email: user.email,
    ownerName: user.ownerName,
    role: user.role,
    designation: user.designation,
    status: user.status,
  } });
}));

router.delete("/admin/state-admins/:userId", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const existing = await User.findOne({
    _id: req.params.userId,
    role: "ADMIN",
  }).select("designation");
  if (!existing) throw new HttpError(404, "State Admin not found.");
  const user = await User.findOneAndUpdate(
    { _id: req.params.userId, role: "ADMIN" },
    {
      $set: { role: "MEMBER", assignedAreas: [] },
      $unset: { designation: "" },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: "after", runValidators: true }
  );
  if (!user) throw new HttpError(404, "State Admin not found.");
  await audit(req, "STATE_ADMIN_REMOVED", "User", user.id, { designation: existing.designation });
  res.status(204).end();
}));

router.patch("/admin/area-admins/:userId/status", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) }), req.body);
  const user = await User.findOneAndUpdate(
    { _id: req.params.userId, role: "AREA_ADMIN" },
    { $set: { status }, $inc: { tokenVersion: 1 } },
    { returnDocument: "after" }
  );
  if (!user) throw new HttpError(404, "Area Admin not found.");
  await dispatchNotifications({
    recipients: [{ _id: user._id, targetRole: "AREA_EXECUTIVE" }],
    eventKey: `area-admin-status:${user.id}:${status}:${user.updatedAt?.getTime() ?? Date.now()}`,
    title: `Area Admin account ${status.toLowerCase()}`,
    message: `Your Area Admin account is now ${status.toLowerCase()}.`,
    category: "AREA_ASSIGNMENT",
    data: {
      memberId: user.id,
      memberName: user.ownerName,
      memberIdNumber: user.memberIdNumber,
      memberEmail: user.email,
      memberPhone: user.phone,
      area: user.assignedAreas[0],
      areas: user.assignedAreas,
      status,
    },
  });
  await audit(req, `AREA_ADMIN_${status}`, "User", user.id);
  res.json({ user: { id: user.id, status } });
}));

router.put("/admin/area-admins/:userId/areas", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { areas } = parse(z.object({ areas: z.array(z.string().trim().min(2)).min(1).max(20) }), req.body);
  const known = await Area.find({ name: { $in: areas }, active: true }).select("name");
  if (known.length !== new Set(areas).size) throw new HttpError(400, "One or more areas do not exist or are inactive.");
  const user = await User.findById(req.params.userId);
  if (!user) throw new HttpError(404, "User not found.");
  if (!["MEMBER", "AREA_ADMIN"].includes(user.role)) {
    throw new HttpError(409, "Remove this statewide administrator before assigning an Area Admin role.");
  }
  const previousAreas = [...(user.assignedAreas ?? [])];
  const roleChanged = user.role !== "AREA_ADMIN";
  if (roleChanged) {
    const passportPhoto = await Document.findOne({
      owner: user._id,
      kind: "passportPhoto",
      mimeType: /^image\//,
    })
      .sort({ createdAt: -1 })
      .select("_id");
    if (passportPhoto) user.profilePhotoDocument = passportPhoto._id;
  }
  user.role = "AREA_ADMIN";
  user.designation = undefined;
  user.assignedAreas = [...new Set(areas)];
  if (roleChanged) user.tokenVersion += 1;
  await user.save();
  const statewideAdmins = await User.find({
    role: { $in: ["ADMIN", "SUPER_ADMIN"] },
    status: "ACTIVE",
  }).select("_id role");
  await dispatchNotifications({
    recipients: [{ _id: user._id, targetRole: "AREA_EXECUTIVE" }, ...statewideAdmins],
    eventKey: `area-admin-assigned:${user.id}:${user.updatedAt?.getTime() ?? Date.now()}`,
    title: "Area Admin assignment updated",
    message: `${user.ownerName} is assigned to ${user.assignedAreas.join(", ")}.`,
    category: "AREA_ASSIGNMENT",
    data: {
      memberId: user.id,
      memberName: user.ownerName,
      memberIdNumber: user.memberIdNumber,
      memberEmail: user.email,
      memberPhone: user.phone,
      previousAreas,
      area: user.assignedAreas[0],
      areas: user.assignedAreas,
      status: user.status,
    },
  });
  await audit(req, "AREA_ADMIN_ASSIGNED", "User", user.id, { areas: user.assignedAreas });
  res.json({ user: { id: user.id, email: user.email, role: user.role, assignedAreas: user.assignedAreas } });
}));

router.delete("/admin/area-admins/:userId", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const currentUser = await User.findOne({
    _id: req.params.userId,
    role: "AREA_ADMIN",
  }).select("_id ownerName email phone memberIdNumber assignedAreas");
  const user = await User.findOneAndUpdate(
    { _id: req.params.userId, role: "AREA_ADMIN" },
    {
      $set: { role: "MEMBER", assignedAreas: [] },
      $unset: { designation: "" },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: "after" }
  );
  if (!user) throw new HttpError(404, "Area Admin not found.");
  const statewideAdmins = await User.find({
    role: { $in: ["ADMIN", "SUPER_ADMIN"] },
    status: "ACTIVE",
  }).select("_id role");
  await dispatchNotifications({
    recipients: [{ _id: user._id, targetRole: "MEMBER" }, ...statewideAdmins],
    eventKey: `area-admin-removed:${user.id}:${user.updatedAt?.getTime() ?? Date.now()}`,
    title: "Area Admin assignment removed",
    message: "Your Area Admin assignment has been removed.",
    category: "AREA_ASSIGNMENT",
    data: {
      memberId: user.id,
      memberName: currentUser?.ownerName,
      memberIdNumber: currentUser?.memberIdNumber,
      memberEmail: currentUser?.email,
      memberPhone: currentUser?.phone,
      previousAreas: currentUser?.assignedAreas ?? [],
      status: "REMOVED",
    },
  });
  await audit(req, "AREA_ADMIN_REMOVED", "User", user.id);
  res.status(204).end();
}));

const profileUpload = singleUpload("profiles", {
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
});
const documentUpload = singleUpload("documents");

router.get("/me/profile-photo", asyncHandler(async (req, res) => {
  if (!req.user.profilePhotoDocument) throw new HttpError(404, "Profile photo not found.");
  const document = await Document.findOne({
    _id: req.user.profilePhotoDocument,
    owner: req.user._id,
    kind: { $in: ["profilePhoto", "passportPhoto"] },
    mimeType: /^image\//,
  }).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Profile photo not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Profile photo file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "private, max-age=300",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/admin/profile-photos/:userId", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const profile = await User.findById(req.params.userId)
    .select("role profilePhotoDocument assignedAreas")
    .lean();
  if (!profile || !profile.profilePhotoDocument) {
    throw new HttpError(404, "Profile photo not found.");
  }
  if (req.user.role === "AREA_ADMIN") {
    const assignedAreas = req.user.assignedAreas ?? [];
    const isOwnAreaAdminProfile =
      profile.role === "AREA_ADMIN" &&
      String(req.params.userId) === String(req.user._id);
    const memberInArea = profile.role === "MEMBER" && assignedAreas.length
      ? await MembershipApplication.exists({
          user: profile._id,
          area: { $in: assignedAreas },
        })
      : false;
    if (!isOwnAreaAdminProfile && !memberInArea) {
      throw new HttpError(403, "You cannot access this profile photo.");
    }
  }
  const document = await Document.findOne({
    _id: profile.profilePhotoDocument,
    owner: req.params.userId,
    kind: { $in: ["profilePhoto", "passportPhoto"] },
    mimeType: /^image\//,
  }).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Administrator profile photo not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Profile photo file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "private, max-age=300",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.post("/me/profile-photo", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN", "MEMBER"), profileUpload, asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A profile image file is required.");
  let previous;
  let document;
  try {
    previous = req.user.profilePhotoDocument
      ? await Document.findById(req.user.profilePhotoDocument).select("+storedName +storagePath")
      : null;
    document = await createDocumentRecord(req.file, {
      owner: req.user._id,
      kind: "profilePhoto",
    });
  } catch (error) {
    throw error;
  }
  try {
    req.user.profilePhotoDocument = document._id;
    await req.user.save();
  } catch (error) {
    await removeDocumentRecord(await Document.findById(document._id).select("+storedName +storagePath"));
    throw error;
  }
  req.markUploadPersisted();
  if (previous?.kind === "profilePhoto" && !previous.application) {
    await removeDocumentRecord(previous);
  }
  await audit(req, "PROFILE_PHOTO_UPDATED", "User", req.user.id);
  res.json({ user: await getUserProfile(req.user) });
}));

router.delete("/me/profile-photo", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN", "MEMBER"), asyncHandler(async (req, res) => {
  if (!req.user.profilePhotoDocument) throw new HttpError(404, "Profile photo not found.");
  const document = await Document.findOne({
    _id: req.user.profilePhotoDocument,
    owner: req.user._id,
    kind: "profilePhoto",
  }).select("+storedName +storagePath");
  req.user.profilePhotoDocument = undefined;
  await req.user.save();
  if (document) await removeDocumentRecord(document);
  await audit(req, "PROFILE_PHOTO_REMOVED", "User", req.user.id);
  res.json({ user: await getUserProfile(req.user) });
}));

router.get("/area-documents", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const filter = req.user.role === "AREA_ADMIN" ? { areaAdmin: req.user._id } : {};
  if (req.query.status) filter.status = req.query.status;
  res.json({ items: await AreaDocument.find(filter)
    .populate("areaAdmin", "email ownerName phone")
    .populate("document", "kind originalName mimeType size")
    .populate("history.document", "originalName mimeType size")
    .sort({ createdAt: -1 }) });
}));

router.post("/area-documents", allowRoles("AREA_ADMIN"), documentUpload, asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A document file is required.");
  let input;
  try {
    input = parse(z.object({
      area: z.string().trim().min(2),
      documentName: z.string().trim().min(2).max(160),
      licenseType: z.enum(["FSSAI", "BUILDING_STABILITY", "FIRE_SAFETY", "SANITARY", "SINGLE_WINDOW", "OTHER"]).default("OTHER"),
      licenseNumber: z.string().trim().max(100).optional(),
      issueDate: z.coerce.date().optional(),
      expiryDate: z.coerce.date().optional(),
      notes: z.string().trim().max(1000).optional(),
    }), req.body);
  } catch (error) {
    throw error;
  }
  if (!req.user.assignedAreas.includes(input.area)) {
    throw new HttpError(403, "Area is outside your assignment.");
  }
  const doc = await createDocumentRecord(req.file, {
    owner: req.user._id,
    kind: "OTHER",
  });
  let areaDocument;
  try {
    areaDocument = await AreaDocument.create({
      ...input,
      areaAdmin: req.user._id,
      document: doc._id,
      history: [{ action: "UPLOADED", actor: req.user._id, document: doc._id }],
    });
  } catch (error) {
    await removeDocumentRecord(doc);
    throw error;
  }
  req.markUploadPersisted();
  const superAdmins = await User.find({
    role: "SUPER_ADMIN",
    status: "ACTIVE",
  }).select("_id role");
  await dispatchNotifications({
    recipients: [{ _id: req.user._id, role: "AREA_ADMIN" }, ...superAdmins],
    eventKey: `area-document-submitted:${areaDocument.id}:${areaDocument.updatedAt?.getTime() ?? Date.now()}`,
    title: "Area certificate submitted",
    message: `${areaDocument.documentName} for ${areaDocument.area} was submitted for review.`,
    category: "AREA_ADMIN_DOCUMENT",
    data: {
      areaDocumentId: String(areaDocument._id),
      areaAdminName: req.user.ownerName,
      documentName: areaDocument.documentName,
      licenseType: areaDocument.licenseType,
      licenseNumber: areaDocument.licenseNumber,
      issueDate: areaDocument.issueDate?.toISOString?.(),
      expiryDate: areaDocument.expiryDate?.toISOString?.(),
      submissionDate: areaDocument.createdAt?.toISOString?.(),
      status: areaDocument.status,
      area: areaDocument.area,
    },
  });
  res.status(201).json({ areaDocument });
}));

router.post("/area-documents/:documentId/renew", allowRoles("AREA_ADMIN"), documentUpload, asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A document file is required.");
  const areaDocument = await AreaDocument.findOne({ _id: req.params.documentId, areaAdmin: req.user._id });
  if (!areaDocument) throw new HttpError(404, "Area document not found.");
  let input;
  try {
    input = parse(z.object({
      documentName: z.string().trim().min(2).max(160).optional(),
      licenseType: z.enum(["FSSAI", "BUILDING_STABILITY", "FIRE_SAFETY", "SANITARY", "SINGLE_WINDOW", "OTHER"]).optional(),
      licenseNumber: z.string().trim().max(100).optional(),
      issueDate: z.coerce.date().optional(),
      expiryDate: z.coerce.date().optional(),
      notes: z.string().trim().max(1000).optional(),
    }), req.body);
  } catch (error) {
    throw error;
  }
  const document = await createDocumentRecord(req.file, {
    owner: req.user._id,
    kind: "OTHER",
  });
  Object.assign(areaDocument, input);
  areaDocument.document = document._id;
  areaDocument.status = "PENDING";
  areaDocument.isRenewal = true;
  areaDocument.rejectionReason = undefined;
  areaDocument.reviewedBy = undefined;
  areaDocument.reviewedAt = undefined;
  areaDocument.history.push({ action: "RENEWED", actor: req.user._id, document: document._id });
  try {
    await areaDocument.save();
  } catch (error) {
    await removeDocumentRecord(document);
    throw error;
  }
  req.markUploadPersisted();
  res.status(201).json({ areaDocument });
}));

async function downloadAreaDocument(req, res, areaDocument, fileId) {
  if (
    req.user.role === "AREA_ADMIN" &&
    String(areaDocument.areaAdmin) !== String(req.user._id)
  ) {
    throw new HttpError(403, "You cannot access this area document.");
  }
  const isReferenced = String(areaDocument.document) === String(fileId) ||
    areaDocument.history.some((entry) => String(entry.document ?? "") === String(fileId));
  if (!isReferenced) throw new HttpError(404, "Area document file not found.");
  const document = await Document.findById(fileId)
    .select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Area document file not found.");
  if (!canAccessPrivateDocument(req.user, document, { areaDocument })) {
    throw new HttpError(403, "You cannot access this document.");
  }
  res.download(getDocumentFilePath(document), document.originalName);
}

router.get("/area-documents/:documentId/download", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const areaDocument = await AreaDocument.findById(req.params.documentId);
  if (!areaDocument) throw new HttpError(404, "Area document not found.");
  await downloadAreaDocument(req, res, areaDocument, areaDocument.document);
}));

router.get("/area-documents/:documentId/files/:fileId/download", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const areaDocument = await AreaDocument.findById(req.params.documentId);
  if (!areaDocument) throw new HttpError(404, "Area document not found.");
  await downloadAreaDocument(req, res, areaDocument, req.params.fileId);
}));

router.post("/admin/area-documents/:documentId/review", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({ decision: z.enum(["APPROVED", "REJECTED"]), reason: z.string().trim().max(1000).optional() }), req.body);
  if (input.decision === "REJECTED" && !input.reason) throw new HttpError(400, "A rejection reason is required.");
  const pendingAreaDocument = await AreaDocument.findOne({
    _id: req.params.documentId,
    status: "PENDING",
  }).select("document");
  if (!pendingAreaDocument) throw new HttpError(404, "Pending area document not found.");
  const areaDocument = await AreaDocument.findOneAndUpdate(
    { _id: req.params.documentId, status: "PENDING" },
    { $set: { status: input.decision, rejectionReason: input.decision === "REJECTED" ? input.reason : undefined, reviewedBy: req.user._id, reviewedAt: new Date() },
      $push: { history: { action: input.decision, actor: req.user._id, document: pendingAreaDocument.document, reason: input.reason } } },
    { returnDocument: "after", runValidators: true }
  );
  if (!areaDocument) throw new HttpError(404, "Pending area document not found.");
  await dispatchNotifications({
    recipients: [{ _id: areaDocument.areaAdmin, role: "AREA_ADMIN" }],
    eventKey: `area-document-review:${areaDocument.id}:${input.decision}:${areaDocument.updatedAt?.getTime() ?? Date.now()}`,
    title: `Area document ${input.decision.toLowerCase()}`,
    message: input.decision === "APPROVED" ? `${areaDocument.documentName} was approved.` : `${areaDocument.documentName} was rejected: ${input.reason}`,
    category: "AREA_ADMIN_DOCUMENT",
    data: {
      areaDocumentId: areaDocument.id,
      documentName: areaDocument.documentName,
      licenseType: areaDocument.licenseType,
      licenseNumber: areaDocument.licenseNumber,
      issueDate: areaDocument.issueDate?.toISOString?.(),
      expiryDate: areaDocument.expiryDate?.toISOString?.(),
      status: areaDocument.status,
      rejectionReason: input.decision === "REJECTED" ? input.reason : undefined,
      area: areaDocument.area,
    },
  });
  await audit(req, `AREA_DOCUMENT_${input.decision}`, "AreaDocument", areaDocument.id);
  res.json({ areaDocument });
}));

router.get("/admin/categories", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const type = z.enum(["NEWS", "EVENT", "GALLERY"]).parse(req.query.type);
  await ensureContentCategories(type);
  const items = await Category.find({ type }).sort({ name: 1 });
  res.json({ items: items.map((item) => ({ id: item.id, name: item.name, type: item.type })) });
}));

router.post("/admin/categories", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    name: z.string().trim().min(2).max(100),
    type: z.enum(["NEWS", "EVENT", "GALLERY"]),
  }), req.body);
  await ensureContentCategories(input.type);
  const existing = await Category.findOne({
    type: input.type,
    name: new RegExp(`^${input.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
  });
  if (existing) throw new HttpError(409, "This category already exists.");
  const category = await Category.create(input);
  await audit(req, "CATEGORY_CREATED", "Category", category.id, { name: category.name, type: category.type });
  res.status(201).json({ item: { id: category.id, name: category.name, type: category.type } });
}));

router.get("/admin/content-media/:documentId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const documentId = req.params.documentId;
  const referenced = await Content.exists({
    $or: [
      { "data.imageDocumentId": documentId },
      { "data.imageDocumentIds": documentId },
      { "data.coverImageDocumentId": documentId },
      { "data.posterDocumentId": documentId },
      { "data.attachmentDocumentId": documentId },
    ],
  });
  if (!referenced) throw new HttpError(404, "Content image not found.");
  const document = await Document.findOne({
    _id: documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Content image not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Content image file not found.");
    throw error;
  }
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/admin/content/type/:type", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const type = z.enum(["NEWS", "EVENT", "GALLERY", "REGULATION"]).parse(req.params.type.toUpperCase());
  const filter = { type };
  if (req.query.status && req.query.status !== "ALL") {
    filter.status = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).parse(req.query.status);
  }
  if (req.query.q) {
    const search = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { title: search },
      { slug: search },
      { "data.category": search },
      { "data.caption": search },
      { "data.excerpt": search },
    ];
  }
  const paged = req.query.page !== undefined || req.query.limit !== undefined ||
    req.query.q !== undefined || req.query.status !== undefined || req.query.sort !== undefined;
  const { page, limit, skip } = pagination(req.query);
  const sort = z.enum(["updated", "newest", "title"]).parse(req.query.sort ?? "updated");
  const contentSorts = {
    updated: { updatedAt: -1 },
    newest: { publishAt: -1, createdAt: -1 },
    title: { title: 1, _id: 1 },
  };
  const [items, total, counts] = await Promise.all([
    Content.find(filter).sort(contentSorts[sort]).skip(paged ? skip : 0).limit(paged ? limit : 0),
    paged ? Content.countDocuments(filter) : Promise.resolve(undefined),
    paged ? Promise.all([
      Content.countDocuments({ type }),
      Content.countDocuments({ type, status: "PUBLISHED" }),
      Content.countDocuments({ type, status: "DRAFT" }),
      Content.countDocuments({ type, status: "ARCHIVED" }),
    ]) : Promise.resolve(undefined),
  ]);
  const mapped = items.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      type: item.type,
      status: item.status,
      publishAt: item.publishAt,
      showOnHomepage: item.showOnHomepage,
      data: item.data,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  res.json(paged
    ? {
        ...pageResult(mapped, total, page, limit),
        counts: {
          total: counts[0],
          published: counts[1],
          draft: counts[2],
          archived: counts[3],
        },
      }
    : { items: mapped });
}));

const contentImageTypes = ["image/jpeg", "image/png", "image/webp"];

router.post("/admin/content/upload", allowRoles("SUPER_ADMIN", "ADMIN"), singleUpload("content", { allowedMimeTypes: contentImageTypes }), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A content image is required.");
  const document = await createDocumentRecord(req.file, {
    owner: req.user._id,
    kind: "OTHER",
  });
  req.markUploadPersisted();
  res.status(201).json({ documentId: String(document._id) });
}));

router.post("/admin/content/uploads", allowRoles("SUPER_ADMIN", "ADMIN"), multipleUpload("content", "files", 10, {
  allowedMimeTypes: contentImageTypes,
  maxFileSizeMb: 15,
  maxRequestSizeMb: 160,
  maxFields: 0,
  maxParts: 10,
  fileSizeErrorMessage: "Each gallery image must be 15 MB or smaller.",
  requestSizeErrorMessage: "A gallery batch must be 160 MB or smaller (up to 10 images at 15 MB each).",
}), asyncHandler(async (req, res) => {
  const documents = [];
  try {
    for (const file of req.files) {
      documents.push(await createDocumentRecord(file, {
        owner: req.user._id,
        kind: "OTHER",
      }));
    }
  } catch (error) {
    const cleanupResults = await Promise.allSettled(documents.map(removeDocumentRecord));
    for (const result of cleanupResults) {
      if (result.status === "rejected") {
        console.error("Could not clean up a partially persisted content image.", result.reason);
      }
    }
    throw error;
  }
  req.markUploadsPersisted();
  res.status(201).json({ documentIds: documents.map((document) => String(document._id)) });
}));

router.delete("/admin/content/upload/:documentId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    owner: req.user._id,
    kind: "OTHER",
  }).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Content image not found.");
  const inUse = await Content.exists({
    $or: [
      { "data.imageDocumentId": String(document._id) },
      { "data.imageDocumentIds": String(document._id) },
      { "data.coverImageDocumentId": String(document._id) },
      { "data.posterDocumentId": String(document._id) },
      { "data.attachmentDocumentId": String(document._id) },
    ],
  });
  if (inUse) throw new HttpError(409, "This image is already attached to published or draft content.");
  await removeDocumentRecord(document);
  res.status(204).end();
}));

router.post("/admin/content", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    type: z.enum(["NEWS", "EVENT", "GALLERY", "REGULATION"]),
    slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(180).optional(),
    title: z.string().trim().min(2).max(200),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
    publishAt: z.coerce.date().optional(),
    showOnHomepage: z.boolean().default(false),
    data: z.record(z.string(), z.unknown()),
  }), req.body);
  if (input.type === "NEWS") validateNewsData(input.data);
  if (input.type === "GALLERY") {
    validateGalleryData(input.data);
  }
  if (input.showOnHomepage) {
    const limit = input.type === "NEWS" ? 4 : input.type === "GALLERY" ? 6 : 0;
    if (!limit) throw new HttpError(400, "Homepage selection is not available for this content type.");
    if (await Content.countDocuments({ type: input.type, showOnHomepage: true }) >= limit) {
      throw new HttpError(409, `Only ${limit} ${input.type.toLowerCase()} posts can be displayed on the homepage.`);
    }
  }
  const slug = await uniqueContentSlug(input.title);
  const item = await Content.create({ ...input, slug, author: req.user._id });
  await audit(req, "CONTENT_CREATED", "Content", item.id, { type: item.type });
  res.status(201).json({ item });
}));

router.patch("/admin/content/:contentId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(180).optional(),
    title: z.string().trim().min(2).max(200).optional(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
    publishAt: z.coerce.date().optional(),
    showOnHomepage: z.boolean().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
  }), req.body);
  const itemBefore = await Content.findById(req.params.contentId);
  if (!itemBefore) throw new HttpError(404, "Content not found.");
  const nextType = itemBefore.type;
  if (input.data && nextType === "NEWS") validateNewsData(input.data);
  if (input.data && nextType === "GALLERY") {
    validateGalleryData(input.data);
  }
  const nextHomepage = input.showOnHomepage ?? itemBefore.showOnHomepage;
  if (nextHomepage) {
    const limit = nextType === "NEWS" ? 4 : nextType === "GALLERY" ? 6 : 0;
    if (!limit) throw new HttpError(400, "Homepage selection is not available for this content type.");
    if (!itemBefore.showOnHomepage && await Content.countDocuments({ type: nextType, showOnHomepage: true }) >= limit) {
      throw new HttpError(409, `Only ${limit} ${nextType.toLowerCase()} posts can be displayed on the homepage.`);
    }
  }
  if (input.title || input.slug) {
    const requestedSlug = input.slug || makeSlug(input.title);
    const duplicate = await Content.findOne({ slug: requestedSlug, _id: { $ne: req.params.contentId } }).select("_id");
    input.slug = duplicate ? await uniqueContentSlug(input.title || itemBefore.title, req.params.contentId) : requestedSlug;
  }
  const item = await Content.findByIdAndUpdate(req.params.contentId, { $set: input }, { returnDocument: "after", runValidators: true });
  if (!item) throw new HttpError(404, "Content not found.");
  await audit(req, "CONTENT_UPDATED", "Content", item.id);
  res.json({ item });
}));

router.delete("/admin/content/:contentId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const item = await Content.findById(req.params.contentId);
  if (!item) throw new HttpError(404, "Content not found.");
  const documentIds = [
    item.data?.imageDocumentId,
    ...(Array.isArray(item.data?.imageDocumentIds) ? item.data.imageDocumentIds : []),
    item.data?.coverImageDocumentId,
    item.data?.posterDocumentId,
    item.data?.attachmentDocumentId,
  ].filter(Boolean).map(String);
  await item.deleteOne();
  for (const documentId of new Set(documentIds)) {
    const document = await Document.findOne({ _id: documentId, owner: req.user._id, kind: "OTHER" }).select("+storedName +storagePath");
    if (document) {
      const inUse = await Content.exists({
        $or: [
          { "data.imageDocumentId": documentId },
          { "data.imageDocumentIds": documentId },
          { "data.coverImageDocumentId": documentId },
          { "data.posterDocumentId": documentId },
          { "data.attachmentDocumentId": documentId },
        ],
      });
      if (!inUse) await removeDocumentRecord(document);
    }
  }
  await audit(req, "CONTENT_DELETED", "Content", item.id, { type: item.type });
  res.status(204).end();
}));

module.exports = router;
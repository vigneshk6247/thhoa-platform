const crypto = require("node:crypto");
const mongoose = require("mongoose");
const fs = require("node:fs/promises");
const path = require("node:path");
const express = require("express");
const multer = require("multer");
const { z } = require("zod");
const { config } = require("../config");
const { matchesDeclaredFileType } = require("../fileValidation");
const { protect, allowRoles } = require("../auth");
const { Area, District, MembershipApplication, Membership, Hostel, Document, User } = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");
const { dispatchNotifications } = require("../notificationDispatch");

const router = express.Router();
router.use(protect);

async function includeApplicationDocuments(applications) {
  if (!applications.length) return applications;
  const documents = await Document.find({
    application: { $in: applications.map((application) => application._id) },
  })
    .select("application kind originalName mimeType size createdAt")
    .sort({ createdAt: 1 });
  const byApplication = new Map();
  for (const document of documents) {
    const applicationId = String(document.application);
    const current = byApplication.get(applicationId) ?? [];
    current.push({
      id: document.id,
      kind: document.kind,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      uploadedAt: document.createdAt,
    });
    byApplication.set(applicationId, current);
  }
  return applications.map((application) => ({
    ...application.toObject(),
    documents: byApplication.get(String(application._id)) ?? [],
  }));
}

const applicationInput = z.object({
  ownerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[+\d\s()-]{10,16}$/),
  hostelName: z.string().trim().min(2).max(160),
  hostelCategory: z.enum(["MENS", "WOMENS"]),
  bedCapacity: z.number().int().min(5).max(5000),
  subscriptionTier: z.enum(["ORDINARY_ANNUAL", "ELITE_LIFETIME"]),
  district: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(120),
  address: z.string().trim().min(10).max(500),
  pinCode: z.string().trim().regex(/^[1-9]\d{5}$/),
});

function newApplicationRef() {
  return `TNHOA-${new Date().getUTCFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

router.post("/", allowRoles("MEMBER", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(applicationInput, req.body);
  const [district, area] = await Promise.all([
    District.exists({ name: input.district, active: true }),
    Area.exists({
      district: input.district,
      name: input.area,
      active: true,
    }),
  ]);
  if (!district) throw new HttpError(400, "Select an active district.");
  if (!area) throw new HttpError(400, "Select an active area in the chosen district.");
  const existing = await MembershipApplication.findOne({
    user: req.user._id,
    applicationStatus: { $in: ["PAYMENT_PENDING", "PENDING_APPROVAL"] },
  });
  if (existing) throw new HttpError(409, "You already have an application in progress.", { applicationId: existing.id });

  const application = await MembershipApplication.create({
    ...input,
    user: req.user._id,
    email: req.user.email,
    applicationRef: newApplicationRef(),
    applicationStatus: "PAYMENT_PENDING",
    paymentStatus: "UNPAID",
    membershipStatus: "INACTIVE",
  });
  const [admins, areaAdmins] = await Promise.all([
    User.find({
      role: { $in: ["ADMIN", "SUPER_ADMIN"] },
      status: "ACTIVE",
    }).select("_id role"),
    User.find({
      role: "AREA_ADMIN",
      status: "ACTIVE",
      assignedAreas: input.area,
    }).select("_id role"),
  ]);
  await dispatchNotifications({
    recipients: [
      { _id: req.user._id, targetRole: "MEMBER" },
      ...admins,
      ...areaAdmins,
    ],
    eventKey: `membership-registration:${application.id}`,
    title: "New member registration",
    message: `${application.ownerName} submitted a membership registration for ${application.hostelName} in ${application.area}.`,
    category: "REGISTRATION",
    data: {
      applicationId: String(application._id),
      memberId: String(req.user._id),
      hostelName: application.hostelName,
      area: application.area,
    },
  });
  res.status(201).json({ application });
}));

router.get("/mine", asyncHandler(async (req, res) => {
  const applications = await MembershipApplication.find({ user: req.user._id })
    .populate("user", "memberIdNumber")
    .sort({ createdAt: -1 });
  res.json({ items: await includeApplicationDocuments(applications) });
}));

router.get("/:applicationId/documents", asyncHandler(async (req, res) => {
  const application = await MembershipApplication.findOne({
    _id: req.params.applicationId,
    user: req.user._id,
  }).select("_id");
  if (!application) throw new HttpError(404, "Application not found.");
  const documents = await Document.find({ application: application._id })
    .select("kind originalName mimeType size reviewStatus createdAt")
    .sort({ createdAt: 1 });
  res.json({
    items: documents.map((document) => ({
      id: document.id,
      kind: document.kind,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      reviewStatus: document.reviewStatus,
      uploadedAt: document.createdAt,
    })),
  });
}));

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
    const allowed = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
    callback(allowed.includes(file.mimetype) ? null : new HttpError(415, "Only PDF, JPEG, PNG, or WebP files are accepted."), allowed.includes(file.mimetype));
  },
});

router.post("/:applicationId/documents", allowRoles("MEMBER", "AREA_ADMIN"), upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A document file is required.");
  const app = await MembershipApplication.findOne({ _id: req.params.applicationId, user: req.user._id });
  if (!app) {
    await fs.rm(req.file.path, { force: true });
    throw new HttpError(404, "Application not found.");
  }
  let kind;
  try {
    kind = z.enum(["passportPhoto", "nameBoardPhoto", "aadhaarCard", "hostelLicence", "OTHER"]).parse(req.body.kind);
  } catch (error) {
    await fs.rm(req.file.path, { force: true });
    throw error;
  }
  const buffer = await fs.readFile(req.file.path);
  if (!matchesDeclaredFileType(req.file, buffer)) {
    await fs.rm(req.file.path, { force: true });
    throw new HttpError(415, "File content does not match its declared type.");
  }
  const document = await Document.create({
    owner: req.user._id,
    application: app._id,
    kind,
    originalName: path.basename(req.file.originalname),
    storedName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
  });
  res.status(201).json({
    document: {
      id: document.id, kind: document.kind, originalName: document.originalName,
      mimeType: document.mimeType, size: document.size, reviewStatus: document.reviewStatus,
    },
  });
}));

router.get("/documents/:documentId/download", asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.documentId).select("+storedName");
  if (!document) throw new HttpError(404, "Document not found.");
  const canReview = ["SUPER_ADMIN", "ADMIN"].includes(req.user.role);
  const ownsDocument = String(document.owner) === String(req.user._id);
  if (!canReview && !ownsDocument) throw new HttpError(403, "You cannot access this document.");
  res.download(path.resolve(config.uploadDir, document.storedName), document.originalName);
}));

router.get("/documents/:documentId/preview", asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.documentId).select("+storedName");
  if (!document || document.kind !== "passportPhoto" || !document.mimeType.startsWith("image/")) {
    throw new HttpError(404, "Profile photo not found.");
  }
  const ownsDocument = String(document.owner) === String(req.user._id);
  const canReview = ["SUPER_ADMIN", "ADMIN"].includes(req.user.role);
  const application = document.application
    ? await MembershipApplication.findById(document.application).select("area")
    : null;
  const areaAdminCanReview = req.user.role === "AREA_ADMIN" &&
    application &&
    req.user.assignedAreas.includes(application.area);
  if (!ownsDocument && !canReview && !areaAdminCanReview) {
    throw new HttpError(403, "You cannot access this profile photo.");
  }
  const filePath = path.resolve(config.uploadDir, document.storedName);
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

router.get("/admin", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (req.query.status) filter.applicationStatus = req.query.status;
  if (req.query.area) filter.area = req.query.area;
  if (req.user.role === "AREA_ADMIN") {
    if (!req.user.assignedAreas.length) return res.json(pageResult([], 0, page, limit));
    filter.area = { $in: req.user.assignedAreas.map(String) };
  }
  const [applications, total] = await Promise.all([
    MembershipApplication.find(filter)
      .populate("user", "memberIdNumber role")
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    MembershipApplication.countDocuments(filter),
  ]);
  const items = await includeApplicationDocuments(applications);
  res.json(pageResult(items, total, page, limit));
}));

router.post("/admin/:applicationId/approve", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { validityDate: requestedValidity } = parse(
    z.object({ validityDate: z.coerce.date().optional() }),
    req.body
  );
  const session = await mongoose.startSession();
  let application;
  try {
    await session.withTransaction(async () => {
      const now = new Date();
      const current = await MembershipApplication.findOne({
        _id: req.params.applicationId,
        applicationStatus: "PENDING_APPROVAL",
        paymentStatus: "SUCCESS",
      }).session(session);
      if (!current) throw new HttpError(409, "Application is not eligible for approval.");
      const membershipNumber = `TNHOA-M-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const defaultValidity = new Date(now);
      defaultValidity.setUTCFullYear(defaultValidity.getUTCFullYear() + 1);
      const validityDate = requestedValidity ||
        (current.subscriptionTier === "ELITE_LIFETIME" ? undefined : defaultValidity);
      application = await MembershipApplication.findOneAndUpdate(
        { _id: req.params.applicationId, applicationStatus: "PENDING_APPROVAL", paymentStatus: "SUCCESS" },
        {
          $set: {
            applicationStatus: "APPROVED",
            membershipStatus: "ACTIVE",
            reviewedAt: now,
            reviewedBy: req.user._id,
            membershipNumber,
            validityDate,
          },
        },
        { returnDocument: "after", runValidators: true, session }
      );
      if (!application) throw new HttpError(409, "Application is not eligible for approval.");

      const nameBoardDocument = await Document.findOne({
        application: application._id,
        kind: "nameBoardPhoto",
        mimeType: /^image\//,
      }).sort({ createdAt: 1 }).session(session);
      const [hostel] = await Hostel.create([{
        owner: application.user,
        name: application.hostelName,
        category: application.hostelCategory,
        bedCapacity: application.bedCapacity,
        district: application.district,
        area: application.area,
        address: application.address,
        pinCode: application.pinCode,
        contactNumber: application.phone,
        status: "ACTIVE",
        isPrimaryBranch: true,
        mediaMigrated: true,
        photos: nameBoardDocument
          ? [{
              mediaId: `application-${nameBoardDocument.id}`,
              label: "Hostel Name Board",
              document: nameBoardDocument._id,
              uploadedAt: nameBoardDocument.createdAt,
            }]
          : [],
      }], { session });
      if (nameBoardDocument) {
        await Document.updateOne(
          { _id: nameBoardDocument._id },
          { $set: { hostel: hostel._id } },
          { session }
        );
      }
      await Membership.create([{
        owner: application.user,
        application: application._id,
        membershipNumber: application.membershipNumber,
        tier: application.subscriptionTier,
        status: "ACTIVE",
        activatedAt: now,
        validityDate: application.validityDate,
        branchIds: [hostel._id],
      }], { session });
      await dispatchNotifications({
        recipients: [{ _id: application.user, targetRole: "MEMBER" }],
        eventKey: `membership-approved:${application.id}`,
        title: "Membership application approved",
        message: `Your application ${application.applicationRef} has been approved.`,
        category: "MEMBERSHIP",
        data: {
          applicationId: application.id,
          memberId: String(application._id),
          membershipNumber: application.membershipNumber,
          area: application.area,
        },
        session,
      });
    });
  } finally {
    await session.endSession();
  }
  await audit(req, "APPLICATION_APPROVED", "MembershipApplication", application.id);
  res.json({ application });
}));

router.post("/admin/:applicationId/reject", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const { reason } = parse(z.object({ reason: z.string().trim().min(3).max(1000) }), req.body);
  const application = await MembershipApplication.findOneAndUpdate(
    { _id: req.params.applicationId, applicationStatus: "PENDING_APPROVAL" },
    { $set: { applicationStatus: "REJECTED", membershipStatus: "REJECTED", rejectionReason: reason, reviewedAt: new Date(), reviewedBy: req.user._id } },
    { returnDocument: "after", runValidators: true }
  );
  if (!application) throw new HttpError(409, "Application is not awaiting review.");
  await dispatchNotifications({
    recipients: [{ _id: application.user, targetRole: "MEMBER" }],
    eventKey: `membership-rejected:${application.id}`,
    title: "Membership application update",
    message: `Your application was not approved: ${reason}`,
    category: "MEMBERSHIP",
    data: {
      applicationId: application.id,
      memberId: String(application._id),
      area: application.area,
    },
  });
  await audit(req, "APPLICATION_REJECTED", "MembershipApplication", application.id, { reason });
  res.json({ application });
}));

module.exports = router;

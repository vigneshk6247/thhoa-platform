const crypto = require("node:crypto");
const mongoose = require("mongoose");
const fs = require("node:fs/promises");
const express = require("express");
const { z } = require("zod");
const { protect, allowRoles } = require("../auth");
const {
  Area,
  District,
  MembershipApplication,
  Membership,
  Payment,
  Hostel,
  Document,
  User,
  AreaDocument,
  License,
  Meeting,
} = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");
const { dispatchNotifications } = require("../notificationDispatch");
const { canAccessPrivateDocument } = require("../documentAccess");
const {
  getMembershipValidityDate,
  hydrateApplicationsPlan,
  reconcileApplicationPlan,
} = require("../membershipPlan");
const {
  singleUpload,
  createDocumentRecord,
  relocateUploadedFile,
  getDocumentFilePath,
  removeUploadedFile,
  removeDocumentRecord,
  validateAndHashUpload,
} = require("../uploadStorage");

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
      memberName: application.ownerName,
      memberIdNumber: req.user.memberIdNumber,
      memberPhone: application.phone,
      memberEmail: req.user.email,
      hostelName: application.hostelName,
      hostelCategory: application.hostelCategory,
      area: application.area,
      district: application.district,
      registrationDate: req.user.createdAt?.toISOString?.(),
      membershipStatus: application.membershipStatus,
      status: application.applicationStatus,
    },
  });
  res.status(201).json({ application });
}));

router.get("/mine", asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const applications = await MembershipApplication.find({ user: req.user._id })
    .populate("user", "memberIdNumber createdAt")
    .sort({ createdAt: -1 });
  await hydrateApplicationsPlan(applications);
  await reconcileApplicationPlan(req.user._id);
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

router.post("/:applicationId/documents", allowRoles("MEMBER", "AREA_ADMIN"), singleUpload("documents"), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A document file is required.");
  const app = await MembershipApplication.findOne({ _id: req.params.applicationId, user: req.user._id });
  if (!app) throw new HttpError(404, "Application not found.");
  const kind = z.enum(["passportPhoto", "nameBoardPhoto", "aadhaarCard", "hostelLicence", "OTHER"]).parse(req.body.kind);
  if (kind === "passportPhoto") await relocateUploadedFile(req.file, "profiles");
  const { sha256 } = await validateAndHashUpload(req.file);
  const duplicate = await Document.findOne({
    application: app._id,
    kind,
    sha256,
  });
  if (duplicate) {
    await removeUploadedFile(req.file);
    req.markUploadPersisted();
    return res.status(200).json({
      document: {
        id: duplicate.id,
        kind: duplicate.kind,
        originalName: duplicate.originalName,
        mimeType: duplicate.mimeType,
        size: duplicate.size,
        reviewStatus: duplicate.reviewStatus,
      },
    });
  }
  const previousDocuments = await Document.find({
    application: app._id,
    kind,
  }).select("+storedName +storagePath");
  const document = await createDocumentRecord(req.file, {
    owner: req.user._id,
    application: app._id,
    kind,
  });
  req.markUploadPersisted();
  const existingHostelId = previousDocuments.find((item) => item.hostel)?.hostel;
  if (existingHostelId) {
    document.hostel = existingHostelId;
    await document.save();
    await Promise.all([
      Hostel.updateMany(
        { logoDocument: { $in: previousDocuments.map((item) => item._id) } },
        { $set: { logoDocument: document._id } }
      ),
      Hostel.updateMany(
        { "photos.document": { $in: previousDocuments.map((item) => item._id) } },
        { $set: { "photos.$[photo].document": document._id } },
        { arrayFilters: [{ "photo.document": { $in: previousDocuments.map((item) => item._id) } }] }
      ),
    ]);
  }
  for (const previous of previousDocuments) {
    const [hostelUse, licenseUse, meetingUse, areaDocumentUse, userUse] = await Promise.all([
      Hostel.exists({
        $or: [{ logoDocument: previous._id }, { "photos.document": previous._id }],
      }),
      License.exists({
        $or: [{ document: previous._id }, { "history.document": previous._id }],
      }),
      Meeting.exists({
        $or: [{ customLogoDocument: previous._id }, { imageDocument: previous._id }],
      }),
      AreaDocument.exists({
        $or: [{ document: previous._id }, { "history.document": previous._id }],
      }),
      User.exists({ profilePhotoDocument: previous._id }),
    ]);
    if (!hostelUse && !licenseUse && !meetingUse && !areaDocumentUse && !userUse) {
      await removeDocumentRecord(previous);
    }
  }
  res.status(201).json({
    document: {
      id: document.id, kind: document.kind, originalName: document.originalName,
      mimeType: document.mimeType, size: document.size, reviewStatus: document.reviewStatus,
    },
  });
}));

router.delete("/documents/:documentId", allowRoles("MEMBER", "AREA_ADMIN", "SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.documentId)
    .select("+storedName +storagePath");
  if (!document || !document.application) throw new HttpError(404, "Application document not found.");
  const application = await MembershipApplication.findById(document.application)
    .select("user area applicationStatus");
  if (!application) throw new HttpError(404, "Application not found.");
  if (
    req.user.role !== "SUPER_ADMIN" &&
    String(application.user) !== String(req.user._id)
  ) {
    throw new HttpError(403, "You can only delete your own application documents.");
  }
  if (!canAccessPrivateDocument(req.user, document, { application })) {
    throw new HttpError(403, "You cannot delete this document.");
  }
  if (req.user.role !== "SUPER_ADMIN" && application.applicationStatus !== "PAYMENT_PENDING") {
    throw new HttpError(409, "Submitted application documents cannot be deleted.");
  }
  const [hostelUse, licenseUse, meetingUse, areaDocumentUse, userUse] = await Promise.all([
    Hostel.exists({
      $or: [{ logoDocument: document._id }, { "photos.document": document._id }],
    }),
    License.exists({
      $or: [{ document: document._id }, { "history.document": document._id }],
    }),
    Meeting.exists({
      $or: [{ customLogoDocument: document._id }, { imageDocument: document._id }],
    }),
    AreaDocument.exists({
      $or: [{ document: document._id }, { "history.document": document._id }],
    }),
    User.exists({ profilePhotoDocument: document._id }),
  ]);
  if (hostelUse || licenseUse || meetingUse || areaDocumentUse || userUse) {
    throw new HttpError(409, "This document is referenced by an active record and cannot be deleted.");
  }
  await removeDocumentRecord(document);
  res.status(204).end();
}));

router.get("/documents/:documentId/download", asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.documentId).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Document not found.");
  const [application, hostel, areaDocument] = await Promise.all([
    document.application ? MembershipApplication.findById(document.application).select("area") : null,
    document.hostel ? Hostel.findById(document.hostel).select("area") : null,
    AreaDocument.findOne({ document: document._id }).select("area"),
  ]);
  if (!canAccessPrivateDocument(req.user, document, { application, hostel, areaDocument })) {
    throw new HttpError(403, "You cannot access this document.");
  }
  res.download(getDocumentFilePath(document), document.originalName);
}));

router.get("/documents/:documentId/preview", asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.documentId).select("+storedName +storagePath");
  if (!document || document.kind !== "passportPhoto" || !document.mimeType.startsWith("image/")) {
    throw new HttpError(404, "Profile photo not found.");
  }
  const application = document.application
    ? await MembershipApplication.findById(document.application).select("area")
    : null;
  if (!canAccessPrivateDocument(req.user, document, { application })) {
    throw new HttpError(403, "You cannot access this profile photo.");
  }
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

router.get("/admin", allowRoles("SUPER_ADMIN", "ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  res.set("Cache-Control", "private, no-store");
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
      .populate("user", "memberIdNumber role profilePhotoDocument createdAt")
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    MembershipApplication.countDocuments(filter),
  ]);
  await hydrateApplicationsPlan(applications);
  const items = await includeApplicationDocuments(applications);
  res.json(pageResult(items, total, page, limit));
}));

router.post("/admin/:applicationId/approve", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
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
      const registrationPayment =
        current.subscriptionTier === "ELITE_LIFETIME"
          ? null
          : await Payment.findOne({
              application: current._id,
              purpose: "APPLICATION",
              status: "SUCCESS",
            })
              .sort({ paidAt: -1, processedAt: -1 })
              .session(session);
      const paidAt =
        current.paidAt ??
        registrationPayment?.paidAt;
      if (current.subscriptionTier !== "ELITE_LIFETIME" && !paidAt) {
        throw new HttpError(409, "The registration payment date is missing.");
      }
      const profile = await User.findById(current.user)
        .select("createdAt")
        .session(session);
      if (!profile) throw new HttpError(404, "Member profile not found.");
      const membershipNumber = `TNHOA-M-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const validityDate = getMembershipValidityDate(
        current.subscriptionTier,
        paidAt,
      );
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
        activatedAt: paidAt ?? now,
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
          memberId: String(application.user),
          memberName: application.ownerName,
          memberPhone: application.phone,
          memberEmail: application.email,
          hostelName: application.hostelName,
          hostelCategory: application.hostelCategory,
          district: application.district,
          membershipNumber: application.membershipNumber,
          membershipId: application.membershipNumber,
          membershipStatus: application.membershipStatus,
          status: application.applicationStatus,
          validityDate: application.validityDate?.toISOString?.(),
          registrationDate: profile.createdAt?.toISOString?.(),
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
  const profile = await User.findById(application.user).select("createdAt");
  await dispatchNotifications({
    recipients: [{ _id: application.user, targetRole: "MEMBER" }],
    eventKey: `membership-rejected:${application.id}`,
    title: "Membership application update",
    message: `Your application was not approved: ${reason}`,
    category: "MEMBERSHIP",
    data: {
      applicationId: application.id,
      memberId: String(application.user),
      memberName: application.ownerName,
      memberPhone: application.phone,
      memberEmail: application.email,
      hostelName: application.hostelName,
      hostelCategory: application.hostelCategory,
      district: application.district,
      membershipId: application.membershipNumber,
      membershipStatus: application.membershipStatus,
      status: application.applicationStatus,
      registrationDate: profile?.createdAt?.toISOString?.(),
      area: application.area,
    },
  });
  await audit(req, "APPLICATION_REJECTED", "MembershipApplication", application.id, { reason });
  res.json({ application });
}));

module.exports = router;

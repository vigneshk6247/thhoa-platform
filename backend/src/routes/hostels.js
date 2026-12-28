const express = require("express");
const { z } = require("zod");
const { protect, allowRoles } = require("../auth");
const { Hostel, MembershipApplication, License, Document, User } = require("../models");
const { HttpError, asyncHandler, parse, pagination, pageResult, audit } = require("../http");
const { dispatchNotifications } = require("../notificationDispatch");
const { canAccessPrivateDocument } = require("../documentAccess");
const {
  canManageHostel,
  isDirectHostelAdmin,
} = require("../hostelPermissions");
const {
  singleUpload,
  createDocumentRecord,
  relocateUploadedFile,
  getDocumentFilePath,
  removeDocumentRecord,
} = require("../uploadStorage");

const router = express.Router();
router.use(protect);

const hostelInput = z.object({
  name: z.string().trim().min(2).max(160),
  category: z.enum(["MENS", "WOMENS"]),
  bedCapacity: z.number().int().min(5).max(5000),
  district: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(120),
  address: z.string().trim().min(10).max(500),
  pinCode: z.string().trim().regex(/^[1-9]\d{5}$/),
  contactNumber: z.string().trim().regex(/^[+\d\s()-]{10,16}$/),
  additionalInfo: z.string().trim().max(600).optional(),
});

async function findHostelForMutation(req, hostelId) {
  const hostel = await Hostel.findById(hostelId);
  if (!hostel) return null;
  if (!canManageHostel(req.user, hostel)) {
    throw new HttpError(403, "You cannot modify this hostel.");
  }
  return hostel;
}

const authorizeHostelUpload = asyncHandler(async (req, res, next) => {
  const hostel = await findHostelForMutation(req, req.params.hostelId);
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  req.authorizedHostel = hostel;
  next();
});

async function removeUnreferencedHostelMedia(document) {
  if (!document || document.application) return;
  const [hostelUse, licenseUse] = await Promise.all([
    Hostel.exists({
      $or: [{ logoDocument: document._id }, { "photos.document": document._id }],
    }),
    License.exists({
      $or: [{ document: document._id }, { "history.document": document._id }],
    }),
  ]);
  if (!hostelUse && !licenseUse) await removeDocumentRecord(document);
}

async function attachLegacyHostelMedia(hostels) {
  const migrationTargets = hostels.filter((hostel) => !hostel.mediaMigrated);
  if (!migrationTargets.length) return;
  const documentsByHostel = new Map();
  const documents = await Document.find({
    hostel: { $in: migrationTargets.map((hostel) => hostel._id) },
    kind: { $in: ["OTHER", "nameBoardPhoto"] },
    mimeType: /^image\//,
  }).sort({ createdAt: 1 });
  for (const document of documents) {
    const key = String(document.hostel);
    const current = documentsByHostel.get(key) ?? [];
    current.push(document);
    documentsByHostel.set(key, current);
  }

  const primaryHostels = migrationTargets.filter((hostel) => hostel.isPrimaryBranch);
  if (primaryHostels.length) {
    const applications = await MembershipApplication.find({
      user: { $in: primaryHostels.map((hostel) => hostel.owner) },
      applicationStatus: "APPROVED",
    }).sort({ createdAt: -1 }).select("_id user");
    const primaryByOwner = new Map(
      primaryHostels.map((hostel) => [String(hostel.owner), hostel])
    );
    const applicationByOwner = new Map();
    for (const application of applications) {
      const ownerId = String(application.user);
      if (primaryByOwner.has(ownerId) && !applicationByOwner.has(ownerId)) {
        applicationByOwner.set(ownerId, application);
      }
    }
    const applicationById = new Map(
      Array.from(applicationByOwner, ([ownerId, application]) => [
        String(application._id),
        ownerId,
      ])
    );
    const applicationDocuments = await Document.find({
      application: {
        $in: Array.from(applicationByOwner.values()).map((application) => application._id),
      },
      kind: "nameBoardPhoto",
      mimeType: /^image\//,
    }).sort({ createdAt: 1 });
    for (const document of applicationDocuments) {
      const ownerId = applicationById.get(String(document.application));
      const hostel = ownerId ? primaryByOwner.get(ownerId) : undefined;
      if (!hostel) continue;
      if (String(document.hostel ?? "") !== String(hostel._id)) {
        await Document.updateOne(
          { _id: document._id },
          { $set: { hostel: hostel._id } }
        );
        document.hostel = hostel._id;
      }
      const key = String(hostel._id);
      const current = documentsByHostel.get(key) ?? [];
      current.push(document);
      documentsByHostel.set(key, current);
    }
  }

  for (const hostel of migrationTargets) {
    const usedIds = new Set([
      ...(hostel.logoDocument ? [String(hostel.logoDocument)] : []),
      ...hostel.photos.map((photo) => String(photo.document)),
    ]);
    const unlinked = (documentsByHostel.get(String(hostel._id)) ?? [])
      .filter((document) => !usedIds.has(String(document._id)));
    if (!hostel.logoDocument && unlinked.length) {
      const logo = unlinked.find((document) => document.kind === "OTHER");
      if (logo) hostel.logoDocument = logo._id;
    }
    const logoId = hostel.logoDocument ? String(hostel.logoDocument) : undefined;
    const existingIds = new Set(hostel.photos.map((photo) => String(photo.document)));
    for (const document of unlinked) {
      if (hostel.photos.length >= 5) break;
      if (String(document._id) === logoId) continue;
      if (existingIds.has(String(document._id))) continue;
      hostel.photos.push({
        mediaId: `legacy-${document.id}`,
        label: document.kind === "nameBoardPhoto" ? "Hostel Name Board" : "Hostel Photo",
        document: document._id,
        uploadedAt: document.createdAt,
      });
      existingIds.add(String(document._id));
    }
    hostel.mediaMigrated = true;
    await hostel.save();
  }
}

router.get("/", asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = {};
  if (["SUPER_ADMIN", "ADMIN"].includes(req.user.role)) {
    if (req.query.area) filter.area = req.query.area;
    if (req.query.status) filter.status = req.query.status;
  } else if (req.user.role === "AREA_ADMIN") {
    filter.$or = [
      { owner: req.user._id },
      ...(req.user.assignedAreas.length
        ? [{ area: { $in: req.user.assignedAreas } }]
        : []),
    ];
  } else {
    filter.owner = req.user._id;
  }
  const [items, total] = await Promise.all([
    Hostel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Hostel.countDocuments(filter),
  ]);
  await attachLegacyHostelMedia(items);
  await Hostel.populate(items, [
    { path: "owner", select: "ownerName email role memberIdNumber" },
    { path: "logoDocument", select: "originalName mimeType size createdAt" },
    { path: "photos.document", select: "originalName mimeType size createdAt" },
  ]);
  res.json(pageResult(items, total, page, limit));
}));

router.post("/", asyncHandler(async (req, res) => {
  const directAdminRegistration = isDirectHostelAdmin(req.user.role);
  if (!["MEMBER", "AREA_ADMIN"].includes(req.user.role) && !directAdminRegistration) {
    throw new HttpError(403, "Only member, Area Admin, Admin, and Super Admin accounts may register their own hostels.");
  }
  const input = parse(hostelInput, req.body);
  const membership = directAdminRegistration
    ? null
    : await MembershipApplication.findOne({
        user: req.user._id,
        membershipStatus: "ACTIVE",
      }).select("area");
  if (!directAdminRegistration && !membership) {
    throw new HttpError(403, "An active membership is required to add another branch.");
  }
  const assignedAreas = req.user.assignedAreas ?? [];
  const alreadyPaidInArea = directAdminRegistration
    ? false
    : await Hostel.exists({
        owner: req.user._id,
        area: input.area,
        feePaid: { $gt: 0 },
      });
  const isFreeArea = directAdminRegistration || (req.user.role === "AREA_ADMIN"
    ? assignedAreas.includes(input.area) || Boolean(alreadyPaidInArea)
    : membership.area === input.area || Boolean(alreadyPaidInArea));
  if (!isFreeArea) {
    throw new HttpError(402, "A new-area branch must be registered through the branch payment flow and approved by a Super Admin.");
  }
  const hostel = await Hostel.create({
    ...input,
    owner: req.user._id,
    status: "ACTIVE",
    mediaMigrated: true,
  });
  const [areaAdmins, statewideAdmins, application] = await Promise.all([
    User.find({ role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: hostel.area }).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
    MembershipApplication.findOne({ user: req.user._id }).select("_id"),
  ]);
  await dispatchNotifications({
    recipients: [req.user, ...areaAdmins, ...statewideAdmins],
    eventKey: `hostel-created:${hostel.id}`,
    title: "New hostel added",
    message: `${hostel.name} was added in ${hostel.area}.`,
    category: "HOSTEL",
    data: {
      hostelId: String(hostel._id),
      ownerId: String(hostel.owner),
      applicationId: application?.id,
      memberId: String(req.user._id),
      memberName: req.user.ownerName,
      memberIdNumber: req.user.memberIdNumber,
      memberPhone: req.user.phone,
      memberEmail: req.user.email,
      hostelName: hostel.name,
      hostelCategory: hostel.category,
      district: hostel.district,
      area: hostel.area,
      status: hostel.status,
      registrationDate: req.user.createdAt?.toISOString?.(),
    },
  });
  res.status(201).json({ hostel });
}));

router.post("/:hostelId/review", allowRoles("SUPER_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(
    z.object({
      decision: z.enum(["APPROVED", "REJECTED"]),
      reason: z.string().trim().max(1000).optional(),
    }),
    req.body
  );
  if (input.decision === "REJECTED" && !input.reason) {
    throw new HttpError(400, "A rejection reason is required.");
  }
  const hostel = await Hostel.findOne({
    _id: req.params.hostelId,
    status: "PENDING_VERIFICATION",
  });
  if (!hostel) throw new HttpError(404, "Pending hostel branch not found.");
  hostel.status = input.decision === "APPROVED" ? "ACTIVE" : "REJECTED";
  hostel.rejectionReason = input.decision === "REJECTED" ? input.reason : undefined;
  hostel.reviewedBy = req.user._id;
  hostel.reviewedAt = new Date();
  await hostel.save();
  const [owner, areaAdmins, statewideAdmins, application] = await Promise.all([
    User.findById(hostel.owner).select("_id role ownerName email phone memberIdNumber createdAt"),
    User.find({ role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: hostel.area }).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
    MembershipApplication.findOne({ user: hostel.owner })
      .sort({ createdAt: -1 })
      .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt"),
  ]);
  await dispatchNotifications({
    recipients: [owner, ...areaAdmins, ...statewideAdmins].filter(Boolean),
    eventKey: `hostel-review:${hostel.id}:${input.decision}`,
    title: `Hostel branch ${input.decision.toLowerCase()}`,
    message: input.decision === "APPROVED"
      ? `${hostel.name} in ${hostel.area} has been approved.`
      : `${hostel.name} in ${hostel.area} was rejected: ${input.reason}`,
    category: "HOSTEL",
    data: {
      hostelId: String(hostel._id),
      ownerId: String(hostel.owner),
      applicationId: application?.id,
      memberId: String(hostel.owner),
      memberName: owner?.ownerName ?? application?.ownerName,
      memberIdNumber: owner?.memberIdNumber,
      memberPhone: owner?.phone ?? application?.phone,
      memberEmail: owner?.email ?? application?.email,
      membershipId: application?.membershipNumber ?? application?.applicationRef,
      membershipStatus: application?.membershipStatus,
      hostelName: hostel.name,
      hostelCategory: hostel.category,
      district: hostel.district,
      area: hostel.area,
      status: hostel.status,
      registrationDate: owner?.createdAt?.toISOString?.(),
    },
  });
  await audit(req, `HOSTEL_BRANCH_${input.decision}`, "Hostel", hostel.id, {
    area: hostel.area,
    reason: input.reason,
  });
  res.json({ hostel });
}));

router.patch("/:hostelId", asyncHandler(async (req, res) => {
  const hostel = await findHostelForMutation(req, req.params.hostelId);
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  const input = parse(hostelInput.partial(), req.body);
  Object.assign(hostel, input);
  await hostel.save();
  res.json({ hostel });
}));

router.post("/:hostelId/documents", authorizeHostelUpload, singleUpload("hostels"), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "A document file is required.");
  const hostel = req.authorizedHostel;
  let kind;
  let media;
  kind = z.enum(["passportPhoto", "nameBoardPhoto", "aadhaarCard", "hostelLicence", "OTHER"]).parse(req.body.kind);
  if (req.body.mediaType !== undefined) {
    media = parse(z.object({
      mediaType: z.enum(["LOGO", "PHOTO"]),
      mediaId: z.string().trim().min(1).max(100),
      label: z.string().trim().min(1).max(100),
    }), req.body);
  }
  if (media && !req.file.mimetype.startsWith("image/")) {
    throw new HttpError(415, "Hostel logo and photo uploads must be images.");
  }
  const existingPhoto = media?.mediaType === "PHOTO"
    ? hostel.photos.find((photo) => photo.mediaId === media.mediaId)
    : undefined;
  if (media?.mediaType === "PHOTO" && !existingPhoto && hostel.photos.length >= 5) {
    throw new HttpError(400, "A hostel may have at most five photographs.");
  }
  if (kind === "hostelLicence") await relocateUploadedFile(req.file, "documents");
  if (kind === "passportPhoto") await relocateUploadedFile(req.file, "profiles");
  const document = await createDocumentRecord(req.file, {
    owner: req.user._id,
    hostel: hostel._id,
    kind,
  });
  let previousDocument;
  try {
    if (media?.mediaType === "LOGO") {
      if (hostel.logoDocument) {
        previousDocument = await Document.findById(hostel.logoDocument)
          .select("+storedName +storagePath");
      }
      hostel.logoDocument = document._id;
      hostel.mediaMigrated = true;
      await hostel.save();
    } else if (media?.mediaType === "PHOTO") {
      if (existingPhoto?.document) {
        previousDocument = await Document.findById(existingPhoto.document)
          .select("+storedName +storagePath");
      }
      const photo = {
        mediaId: media.mediaId,
        label: media.label,
        document: document._id,
        uploadedAt: new Date(),
      };
      if (existingPhoto) {
        existingPhoto.set(photo);
      } else {
        hostel.photos.push(photo);
      }
      hostel.mediaMigrated = true;
      await hostel.save();
    }
  } catch (error) {
    await removeDocumentRecord(document);
    throw error;
  }
  req.markUploadPersisted();
  if (previousDocument && String(previousDocument._id) !== String(document._id)) {
    await removeUnreferencedHostelMedia(previousDocument);
  }
  res.status(201).json({
    document: {
      id: document.id,
      kind,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      reviewStatus: document.reviewStatus,
      mediaType: media?.mediaType,
      mediaId: media?.mediaId,
    },
  });
}));

router.delete("/:hostelId/media/:mediaId", asyncHandler(async (req, res) => {
  const hostel = await findHostelForMutation(req, req.params.hostelId);
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  let previousDocument;
  if (req.params.mediaId === "logo") {
    if (!hostel.logoDocument) throw new HttpError(404, "Hostel logo not found.");
    previousDocument = await Document.findById(hostel.logoDocument)
      .select("+storedName +storagePath");
    hostel.logoDocument = undefined;
  } else {
    const photoIndex = hostel.photos.findIndex((photo) => photo.mediaId === req.params.mediaId);
    if (photoIndex < 0) throw new HttpError(404, "Hostel photograph not found.");
    previousDocument = await Document.findById(hostel.photos[photoIndex].document)
      .select("+storedName +storagePath");
    hostel.photos.splice(photoIndex, 1);
  }
  await hostel.save();
  await removeUnreferencedHostelMedia(previousDocument);
  res.status(204).end();
}));

router.delete("/documents/:documentId", asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    owner: req.user._id,
    kind: "hostelLicence",
  }).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Hostel document not found.");
  const [licenseUse, mediaUse] = await Promise.all([
    License.exists({
      $or: [{ document: document._id }, { "history.document": document._id }],
    }),
    Hostel.exists({
      $or: [{ logoDocument: document._id }, { "photos.document": document._id }],
    }),
  ]);
  if (licenseUse || mediaUse) {
    throw new HttpError(409, "This document is attached to an active hostel record.");
  }
  await removeDocumentRecord(document);
  res.status(204).end();
}));

router.get("/:hostelId/licenses", asyncHandler(async (req, res) => {
  const hostel = await Hostel.findById(req.params.hostelId);
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  const canReview = ["SUPER_ADMIN", "ADMIN"].includes(req.user.role);
  const inArea = req.user.role === "AREA_ADMIN" && req.user.assignedAreas.includes(hostel.area);
  if (!canReview && !inArea && String(hostel.owner) !== String(req.user._id)) {
    throw new HttpError(403, "You cannot access licenses for this hostel.");
  }
  res.json({ items: await License.find({ hostel: hostel._id }).populate("document", "kind originalName mimeType size reviewStatus") });
}));

router.post("/:hostelId/licenses", allowRoles("MEMBER", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    type: z.enum(["FSSAI", "BUILDING_STABILITY", "FIRE_SAFETY", "SANITARY", "SINGLE_WINDOW"]),
    licenseNumber: z.string().trim().min(1).max(100),
    issueDate: z.coerce.date(),
    expiryDate: z.coerce.date(),
    documentId: z.string().regex(/^[a-f\d]{24}$/i),
  }), req.body);
  if (input.expiryDate <= input.issueDate) throw new HttpError(400, "Expiry date must be after issue date.");
  const hostel = await Hostel.findOne({ _id: req.params.hostelId, owner: req.user._id });
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  const document = await Document.findOne({ _id: input.documentId, owner: req.user._id, hostel: hostel._id });
  if (!document) throw new HttpError(400, "Upload and attach a document for this hostel first.");
  const license = await License.create({
    ...input,
    owner: req.user._id,
    hostel: hostel._id,
    document: document._id,
    status: "PENDING_APPROVAL",
    history: [{ action: "UPLOADED", licenseNumber: input.licenseNumber, issueDate: input.issueDate, expiryDate: input.expiryDate, document: document._id, actor: req.user._id }],
  });
  const [areaAdmins, statewideAdmins] = await Promise.all([
    User.find({ role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: hostel.area }).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
  ]);
  const application = await MembershipApplication.findOne({ user: req.user._id })
    .sort({ createdAt: -1 })
    .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt");
  await dispatchNotifications({
    recipients: [req.user, ...areaAdmins, ...statewideAdmins],
    eventKey: `license-uploaded:${license.id}`,
    title: "License submitted for review",
    message: `${input.type} license ${input.licenseNumber} was submitted for review.`,
    category: "LICENSE_APPROVAL",
    data: {
      licenseId: String(license._id),
      hostelId: String(hostel._id),
      licenseType: input.type,
      licenseNumber: input.licenseNumber,
      issueDate: input.issueDate.toISOString(),
      expiryDate: input.expiryDate.toISOString(),
      memberId: String(req.user._id),
      memberName: req.user.ownerName,
      memberIdNumber: req.user.memberIdNumber,
      memberPhone: req.user.phone,
      memberEmail: req.user.email,
      membershipId: application?.membershipNumber ?? application?.applicationRef,
      membershipStatus: application?.membershipStatus,
      hostelName: hostel.name,
      hostelCategory: hostel.category,
      district: hostel.district,
      registrationDate: req.user.createdAt?.toISOString?.(),
      status: license.status,
      area: hostel.area,
    },
  });
  res.status(201).json({ license });
}));

router.post("/:hostelId/licenses/:licenseId/renew", allowRoles("MEMBER", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({
    licenseNumber: z.string().trim().min(1).max(100),
    issueDate: z.coerce.date(),
    expiryDate: z.coerce.date(),
    documentId: z.string().regex(/^[a-f\d]{24}$/i),
  }), req.body);
  if (input.expiryDate <= input.issueDate) throw new HttpError(400, "Expiry date must be after issue date.");
  const hostel = await Hostel.findOne({ _id: req.params.hostelId, owner: req.user._id });
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  const license = await License.findOne({ _id: req.params.licenseId, hostel: hostel._id, owner: req.user._id });
  if (!license) throw new HttpError(404, "License not found.");
  const document = await Document.findOne({ _id: input.documentId, owner: req.user._id, hostel: hostel._id });
  if (!document) throw new HttpError(400, "Upload and attach a renewal document for this hostel first.");
  license.licenseNumber = input.licenseNumber;
  license.issueDate = input.issueDate;
  license.expiryDate = input.expiryDate;
  license.document = document._id;
  license.status = "PENDING_RENEWAL_APPROVAL";
  license.rejectionReason = undefined;
  license.reviewedAt = undefined;
  license.reviewedBy = undefined;
  license.history.push({ action: "RENEWAL_SUBMITTED", licenseNumber: input.licenseNumber, issueDate: input.issueDate, expiryDate: input.expiryDate, document: document._id, actor: req.user._id });
  await license.save();
  const [areaAdmins, statewideAdmins] = await Promise.all([
    User.find({ role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: hostel.area }).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
  ]);
  const application = await MembershipApplication.findOne({ user: req.user._id })
    .sort({ createdAt: -1 })
    .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt");
  await dispatchNotifications({
    recipients: [req.user, ...areaAdmins, ...statewideAdmins],
    eventKey: `license-renewal:${license.id}:${license.updatedAt?.getTime() ?? Date.now()}`,
    title: "License renewal submitted",
    message: `${license.type} license renewal was submitted for review.`,
    category: "LICENSE_RENEWAL",
    data: {
      licenseId: String(license._id),
      hostelId: String(hostel._id),
      licenseType: license.type,
      licenseNumber: license.licenseNumber,
      issueDate: license.issueDate.toISOString(),
      expiryDate: license.expiryDate.toISOString(),
      memberId: String(req.user._id),
      memberName: req.user.ownerName,
      memberIdNumber: req.user.memberIdNumber,
      memberPhone: req.user.phone,
      memberEmail: req.user.email,
      membershipId: application?.membershipNumber ?? application?.applicationRef,
      membershipStatus: application?.membershipStatus,
      hostelName: hostel.name,
      hostelCategory: hostel.category,
      district: hostel.district,
      registrationDate: req.user.createdAt?.toISOString?.(),
      status: license.status,
      area: hostel.area,
    },
  });
  res.status(201).json({ license });
}));

router.post("/:hostelId/licenses/:licenseId/review", allowRoles("SUPER_ADMIN", "AREA_ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(z.object({ decision: z.enum(["APPROVED", "REJECTED"]), reason: z.string().trim().max(1000).optional() }), req.body);
  if (input.decision === "REJECTED" && !input.reason) throw new HttpError(400, "A rejection reason is required.");
  const hostel = await Hostel.findById(req.params.hostelId);
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  if (req.user.role === "AREA_ADMIN" && !req.user.assignedAreas.includes(hostel.area)) throw new HttpError(403, "Hostel is outside your assigned area.");
  const license = await License.findOne({ _id: req.params.licenseId, hostel: hostel._id });
  if (!license) throw new HttpError(404, "License not found.");
  if (req.user.role === "AREA_ADMIN" && license.status !== "PENDING_RENEWAL_APPROVAL") {
    throw new HttpError(403, "Area Admins may review renewals only.");
  }
  if (req.user.role === "SUPER_ADMIN" && license.status !== "PENDING_APPROVAL") {
    throw new HttpError(409, "This license is not awaiting first-time review.");
  }
  license.status = input.decision;
  license.rejectionReason = input.decision === "REJECTED" ? input.reason : undefined;
  license.reviewedBy = req.user._id;
  license.reviewedAt = new Date();
  license.history.push({ action: input.decision, licenseNumber: license.licenseNumber, issueDate: license.issueDate, expiryDate: license.expiryDate, document: license.document, actor: req.user._id, reason: input.reason });
  await license.save();
  const [owner, areaAdmins, statewideAdmins, application] = await Promise.all([
    User.findById(license.owner).select("_id role ownerName email phone memberIdNumber createdAt"),
    User.find({ role: "AREA_ADMIN", status: "ACTIVE", assignedAreas: hostel.area }).select("_id role"),
    User.find({ role: { $in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" }).select("_id role"),
    MembershipApplication.findOne({ user: license.owner })
      .sort({ createdAt: -1 })
      .select("_id ownerName email phone hostelName hostelCategory district area membershipNumber applicationRef membershipStatus createdAt"),
  ]);
  await dispatchNotifications({
    recipients: [owner, ...areaAdmins, ...statewideAdmins].filter(Boolean),
    eventKey: `license-review:${license.id}:${input.decision}:${license.updatedAt?.getTime() ?? Date.now()}`,
    title: `License ${input.decision.toLowerCase()}`,
    message: input.decision === "APPROVED" ? `${license.type} license was approved.` : `${license.type} license was rejected: ${input.reason}`,
    category: "LICENSE_APPROVAL",
    data: {
      licenseId: String(license._id),
      hostelId: String(hostel._id),
      applicationId: application?.id,
      memberId: String(license.owner),
      memberName: owner?.ownerName ?? application?.ownerName,
      memberIdNumber: owner?.memberIdNumber,
      memberPhone: owner?.phone ?? application?.phone,
      memberEmail: owner?.email ?? application?.email,
      membershipId: application?.membershipNumber ?? application?.applicationRef,
      membershipStatus: application?.membershipStatus,
      hostelName: hostel.name,
      hostelCategory: hostel.category,
      district: hostel.district,
      licenseType: license.type,
      licenseNumber: license.licenseNumber,
      issueDate: license.issueDate.toISOString(),
      expiryDate: license.expiryDate.toISOString(),
      registrationDate: owner?.createdAt?.toISOString?.(),
      status: license.status,
      area: hostel.area,
    },
  });
  await audit(req, `LICENSE_${input.decision}`, "License", license.id, { type: license.type });
  res.json({ license });
}));

router.get("/documents/:documentId/download", asyncHandler(async (req, res) => {
  const document = await Document.findById(req.params.documentId).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Document not found.");
  const hostel = document.hostel
    ? await Hostel.findById(document.hostel).select("area")
    : null;
  if (!canAccessPrivateDocument(req.user, document, { hostel })) {
    throw new HttpError(403, "You cannot access this document.");
  }
  res.download(getDocumentFilePath(document), document.originalName);
}));

module.exports = router;

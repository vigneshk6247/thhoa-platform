const express = require("express");
const fs = require("node:fs/promises");
const { z } = require("zod");
const { protect, allowRoles } = require("../auth");
const { Event, Document, Content } = require("../models");
const { HttpError, asyncHandler, parse, audit, pagination, pageResult } = require("../http");
const { eventGalleryFields, publicGalleryPopulateOptions } = require("../eventGallery");
const {
  singleUpload,
  createDocumentRecord,
  getDocumentFilePath,
  removeDocumentRecord,
} = require("../uploadStorage");

const router = express.Router();

function eventDto(event) {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    category: event.category,
    publicationStatus: event.publicationStatus,
    status: event.publicationStatus,
    eventStatus: event.eventStatus,
    eventDate: event.eventDate,
    dateLabel: event.dateLabel,
    startTime: event.startTime,
    endTime: event.endTime,
    timeLabel: event.timeLabel,
    location: event.location,
    description: event.description,
    agenda: event.agenda ?? [],
    coverDocumentId: event.coverDocument ? String(event.coverDocument._id ?? event.coverDocument) : undefined,
    ...eventGalleryFields(event),
    publishAt: event.publishAt,
    showOnHomepage: event.showOnHomepage,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

const eventInput = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(180),
  category: z.string().trim().min(2).max(100),
  publicationStatus: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  eventStatus: z.enum(["UPCOMING", "COMPLETED", "CANCELLED", "DATES_TBA"]).default("DATES_TBA"),
  eventDate: z.coerce.date().nullable().optional(),
  dateLabel: z.string().trim().max(120).optional(),
  startTime: z.string().trim().max(30).optional(),
  endTime: z.string().trim().max(30).optional(),
  timeLabel: z.string().trim().max(120).optional(),
  location: z.string().trim().max(300).optional(),
  description: z.string().trim().max(3000).optional(),
  agenda: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  coverDocumentId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  galleryId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  publishAt: z.coerce.date().nullable().optional(),
  showOnHomepage: z.boolean().default(false),
});

async function validateCoverDocument(req, documentId, currentDocument) {
  if (!documentId) return null;
  if (currentDocument && String(documentId) === String(currentDocument._id ?? currentDocument)) {
    return currentDocument._id ?? currentDocument;
  }
  const document = await Document.findOne({
    _id: documentId,
    owner: req.user._id,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("_id");
  if (!document) throw new HttpError(400, "Upload a valid event cover image first.");
  return document._id;
}

async function validateGalleryReference(galleryId) {
  if (!galleryId) return null;
  const gallery = await Content.findOne({ _id: galleryId, type: "GALLERY" }).select("_id");
  if (!gallery) throw new HttpError(400, "Select an existing gallery.");
  return gallery._id;
}

router.get("/", asyncHandler(async (req, res) => {
  const now = new Date();
  const items = await Event.find({
    publicationStatus: "PUBLISHED",
    $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: now } }],
  })
    .populate("coverDocument", "_id")
    .populate(publicGalleryPopulateOptions(now))
    .sort({ eventDate: 1, publishAt: -1, createdAt: -1 })
    .limit(100);
  res.json({ items: items.map(eventDto) });
}));

router.get("/cover/:documentId", asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Event cover not found.");
  const used = await Event.exists({ coverDocument: document._id, publicationStatus: "PUBLISHED" });
  if (!used) throw new HttpError(404, "Published event cover not found.");
  const filePath = getDocumentFilePath(document);
  await fs.access(filePath).catch((error) => {
    if (error.code === "ENOENT") throw new HttpError(404, "Event cover file not found.");
    throw error;
  });
  res.set({ "Cache-Control": "public, max-age=3600", "Cross-Origin-Resource-Policy": "cross-origin" });
  res.type(document.mimeType).sendFile(filePath);
}));

router.use(protect);

router.get("/admin/cover/:documentId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document || !(await Event.exists({ coverDocument: document._id }))) {
    throw new HttpError(404, "Event cover not found.");
  }
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Event cover file not found.");
    throw error;
  }
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/admin", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    filter.publicationStatus = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).parse(req.query.status);
  }
  if (req.query.q) {
    const search = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { title: search },
      { slug: search },
      { category: search },
      { location: search },
      { description: search },
    ];
  }
  const paged = req.query.page !== undefined || req.query.limit !== undefined ||
    req.query.q !== undefined || req.query.status !== undefined || req.query.sort !== undefined;
  const { page, limit, skip } = pagination(req.query);
  const sort = z.enum(["updated", "date", "title"]).parse(req.query.sort ?? "updated");
  const eventSorts = {
    updated: { updatedAt: -1 },
    date: { eventDate: 1, updatedAt: -1 },
    title: { title: 1, _id: 1 },
  };
  const query = Event.find(filter)
    .populate("coverDocument", "_id")
    .populate("gallery", "_id title slug type status")
    .sort(eventSorts[sort]);
  const [items, total, counts] = await Promise.all([
    query.skip(paged ? skip : 0).limit(paged ? limit : 200),
    paged ? Event.countDocuments(filter) : Promise.resolve(undefined),
    paged ? Promise.all([
      Event.countDocuments(),
      Event.countDocuments({ publicationStatus: "PUBLISHED" }),
      Event.countDocuments({ publicationStatus: "DRAFT" }),
      Event.countDocuments({ publicationStatus: "ARCHIVED" }),
    ]) : Promise.resolve(undefined),
  ]);
  const mapped = items.map(eventDto);
  res.json(paged
    ? { ...pageResult(mapped, total, page, limit), counts: { total: counts[0], published: counts[1], draft: counts[2], archived: counts[3] } }
    : { items: mapped });
}));

const eventImageTypes = ["image/jpeg", "image/png", "image/webp"];
router.post("/upload", allowRoles("SUPER_ADMIN", "ADMIN"), singleUpload("content", { allowedMimeTypes: eventImageTypes }), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, "An event cover image is required.");
  const document = await createDocumentRecord(req.file, { owner: req.user._id, kind: "OTHER" });
  req.markUploadPersisted();
  res.status(201).json({ documentId: String(document._id) });
}));

router.delete("/upload/:documentId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.documentId, owner: req.user._id, kind: "OTHER" }).select("+storedName +storagePath");
  if (!document) throw new HttpError(404, "Event cover not found.");
  if (await Event.exists({ coverDocument: document._id })) throw new HttpError(409, "This cover image is attached to an event.");
  await removeDocumentRecord(document);
  res.status(204).end();
}));

router.post("/", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(eventInput, req.body);
  if (input.eventStatus !== "DATES_TBA" && (!input.eventDate || !input.startTime || !input.endTime)) {
    throw new HttpError(400, "Event date and time are required unless dates are TBA.");
  }
  if (!input.location || !input.description || !input.coverDocumentId) {
    throw new HttpError(400, "Event location, description, and cover image are required.");
  }
  if (input.eventStatus === "DATES_TBA") {
    input.eventDate = null;
    input.startTime = undefined;
    input.endTime = undefined;
    input.dateLabel = undefined;
    input.timeLabel = "Schedule TBA";
  }
  if (input.showOnHomepage && await Event.countDocuments({ showOnHomepage: true }) >= 3) {
    throw new HttpError(409, "Only 3 events can be displayed on the homepage.");
  }
  if (await Event.exists({ slug: input.slug })) throw new HttpError(409, "This event slug is already in use.");
  const coverDocument = await validateCoverDocument(req, input.coverDocumentId);
  const galleryId = input.galleryId;
  const eventFields = { ...input };
  delete eventFields.galleryId;
  delete eventFields.coverDocumentId;
  const gallery = await validateGalleryReference(galleryId);
  const event = await Event.create({
    ...eventFields,
    gallery,
    coverDocument,
    createdBy: req.user._id,
  });
  await audit(req, "EVENT_CREATED", "Event", event.id, { category: event.category });
  res.status(201).json({ item: eventDto(event) });
}));

router.patch("/:eventId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const input = parse(eventInput.partial(), req.body);
  const galleryId = input.galleryId;
  if (input.slug) {
    const duplicate = await Event.findOne({ slug: input.slug, _id: { $ne: req.params.eventId } }).select("_id");
    if (duplicate) throw new HttpError(409, "This event slug is already in use.");
  }
  const event = await Event.findById(req.params.eventId);
  if (!event) throw new HttpError(404, "Event not found.");
  let coverDocument;
  if (Object.prototype.hasOwnProperty.call(input, "coverDocumentId")) {
    coverDocument = await validateCoverDocument(req, input.coverDocumentId, event.coverDocument);
  }
  let gallery;
  if (Object.prototype.hasOwnProperty.call(input, "galleryId")) {
    gallery = await validateGalleryReference(galleryId);
  }
  const nextStatus = input.eventStatus ?? event.eventStatus;
  if (nextStatus === "DATES_TBA") {
    input.eventDate = null;
    input.startTime = undefined;
    input.endTime = undefined;
    input.dateLabel = undefined;
    input.timeLabel = "Schedule TBA";
  }
  const nextCoverDocument = Object.prototype.hasOwnProperty.call(input, "coverDocumentId")
    ? coverDocument
    : event.coverDocument;
  if (
    (nextStatus !== "DATES_TBA" && !(input.eventDate ?? event.eventDate)) ||
    !(input.location ?? event.location)?.trim() ||
    !(input.description ?? event.description)?.trim() ||
    !nextCoverDocument
  ) {
    throw new HttpError(400, "Event date, location, description, and cover image are required.");
  }
  const nextHomepage = input.showOnHomepage ?? event.showOnHomepage;
  if (nextHomepage && !event.showOnHomepage && await Event.countDocuments({ showOnHomepage: true }) >= 3) {
    throw new HttpError(409, "Only 3 events can be displayed on the homepage.");
  }
  const eventFields = { ...input };
  delete eventFields.galleryId;
  delete eventFields.coverDocumentId;
  Object.assign(
    event,
    eventFields,
    coverDocument !== undefined ? { coverDocument } : {},
    gallery !== undefined ? { gallery } : {},
  );
  await event.save();
  await audit(req, "EVENT_UPDATED", "Event", event.id);
  res.json({ item: eventDto(event) });
}));

router.delete("/:eventId", allowRoles("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) throw new HttpError(404, "Event not found.");
  const coverId = event.coverDocument;
  await event.deleteOne();
  if (coverId) {
    const document = await Document.findOne({ _id: coverId, owner: req.user._id, kind: "OTHER" }).select("+storedName +storagePath");
    if (document && !(await Event.exists({ coverDocument: document._id }))) await removeDocumentRecord(document);
  }
  await audit(req, "EVENT_DELETED", "Event", event.id);
  res.status(204).end();
}));

module.exports = router;

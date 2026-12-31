const express = require("express");
const fs = require("node:fs/promises");
const { z } = require("zod");
const { config } = require("../config");
const { Area, ContactEnquiry, Content, District, Document, Hostel, Meeting, Event } = require("../models");
const { HttpError, asyncHandler, parse, pagination, pageResult } = require("../http");
const { getAmountForTier } = require("../payments");
const { getDocumentFilePath } = require("../uploadStorage");
const { eventGalleryFields, publicGalleryPopulateOptions } = require("../eventGallery");

const router = express.Router();

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/areas", asyncHandler(async (req, res) => {
  const items = await Area.find({ active: true })
    .select("district name code pincode")
    .sort({ district: 1, name: 1 });
  res.json({ items });
}));

router.get("/categories", asyncHandler(async (req, res) => {
  const type = z.enum(["NEWS", "EVENT", "GALLERY"]).parse(req.query.type);
  const now = new Date();
  const filter = type === "EVENT"
    ? {
        publicationStatus: "PUBLISHED",
        $or: [
          { publishAt: { $exists: false } },
          { publishAt: null },
          { publishAt: { $lte: now } },
        ],
      }
    : {
        type,
        status: "PUBLISHED",
        $or: [
          { publishAt: { $exists: false } },
          { publishAt: null },
          { publishAt: { $lte: now } },
        ],
      };
  const categoryPath = type === "EVENT" ? "category" : "data.category";
  const categoryNames = await (type === "EVENT" ? Event : Content).distinct(
    categoryPath,
    filter
  );
  const items = [...new Set(
    categoryNames
      .filter((name) => typeof name === "string" && name.trim())
      .map((name) => name.trim())
  )]
    .sort((left, right) => left.localeCompare(right))
    .map((name) => ({ name, type }));
  res.json({ items });
}));

router.get("/districts", asyncHandler(async (req, res) => {
  const items = await District.find({ active: true }).sort({ name: 1 });
  res.json({ items });
}));

router.get("/meeting-logos/:documentId", asyncHandler(async (req, res) => {
  const meetingUsesLogo = await Meeting.exists({
    customLogoDocument: req.params.documentId,
  });
  if (!meetingUsesLogo) throw new HttpError(404, "Meeting logo not found.");
  const document = await Document.findOne({
    _id: req.params.documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Meeting logo not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Meeting logo file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "public, max-age=3600",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/hostels/:hostelId/media/:mediaId", asyncHandler(async (req, res) => {
  const hostel = await Hostel.findById(req.params.hostelId).select("logoDocument photos");
  if (!hostel) throw new HttpError(404, "Hostel not found.");
  const documentId = req.params.mediaId === "logo"
    ? hostel.logoDocument
    : hostel.photos.find((photo) => photo.mediaId === req.params.mediaId)?.document;
  if (!documentId) throw new HttpError(404, "Hostel media not found.");
  const document = await Document.findOne({
    _id: documentId,
    hostel: hostel._id,
    mimeType: /^image\//,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Hostel media not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Hostel media file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "public, max-age=3600",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/meetings/:meetingId/poster", asyncHandler(async (req, res) => {
  const meeting = await Meeting.findById(req.params.meetingId).select("imageDocument");
  if (!meeting?.imageDocument) throw new HttpError(404, "Meeting poster not found.");
  const document = await Document.findOne({
    _id: meeting.imageDocument,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Meeting poster not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Meeting poster file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "public, max-age=3600",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/membership/plans", (req, res) => {
  res.json({
    currency: "INR",
    paymentMode: config.paymentMode,
    razorpayConfigured: Boolean(config.razorpayKeyId && config.razorpayKeySecret),
    plans: [
      { tier: "ORDINARY_ANNUAL", amountPaise: getAmountForTier("ORDINARY_ANNUAL"), validity: "ANNUAL" },
      { tier: "ELITE_LIFETIME", amountPaise: getAmountForTier("ELITE_LIFETIME"), validity: "LIFETIME" },
    ],
    branchFeePaise: config.branchFeePaise,
    note: "Fees are server-configured. Confirm official association fees before enabling real payments.",
  });
});

router.get("/events", asyncHandler(async (req, res) => {
  const now = new Date();
  const filter = {
    publicationStatus: "PUBLISHED",
    $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: now } }],
  };
  if (req.query.homepage === "true") {
    filter.showOnHomepage = true;
  }
  if (req.query.category) filter.category = String(req.query.category);
  if (req.query.status === "DATES_TBA") {
    filter.eventStatus = { $in: ["UPCOMING", "DATES_TBA"] };
  } else if (["UPCOMING", "COMPLETED"].includes(req.query.status)) {
    filter.eventStatus = req.query.status;
  }
  if (req.query.q) {
    const search = new RegExp(escapeRegex(req.query.q), "i");
    filter.$and = [{ $or: [{ title: search }, { description: search }, { location: search }] }];
  }
  const paged = req.query.page !== undefined || req.query.limit !== undefined ||
    req.query.q !== undefined || req.query.category !== undefined || req.query.status !== undefined ||
    req.query.sort !== undefined;
  const { page, limit, skip } = pagination(req.query);
  const eventSort = z.enum(["date_asc", "date_desc", "newest"]).parse(req.query.sort ?? "date_asc");
  const eventSorts = {
    date_asc: { eventDate: 1, publishAt: -1, createdAt: -1 },
    date_desc: { eventDate: -1, publishAt: -1, createdAt: -1 },
    newest: { createdAt: -1, eventDate: 1 },
  };
  const query = Event.find(filter)
    .populate("coverDocument", "_id")
    .populate(publicGalleryPopulateOptions(now))
    .sort(eventSorts[eventSort]);
  const [items, total] = await Promise.all([
    query.skip(paged ? skip : 0).limit(req.query.homepage === "true" ? 3 : paged ? limit : 100),
    paged ? Event.countDocuments(filter) : Promise.resolve(undefined),
  ]);
  const payload = {
    items: items.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      category: item.category,
      publicationStatus: item.publicationStatus,
      eventStatus: item.eventStatus,
      eventDate: item.eventDate,
      dateLabel: item.dateLabel,
      startTime: item.startTime,
      endTime: item.endTime,
      timeLabel: item.timeLabel,
      location: item.location,
      description: item.description,
      agenda: item.agenda ?? [],
      coverDocumentId: item.coverDocument ? String(item.coverDocument._id) : undefined,
      ...eventGalleryFields(item),
      publishAt: item.publishAt,
      showOnHomepage: item.showOnHomepage,
    })),
  };
  res.json(paged ? pageResult(payload.items, total, page, limit) : payload);
}));

router.get("/events/cover/:documentId", asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Event cover not found.");
  if (!(await Event.exists({ coverDocument: document._id, publicationStatus: "PUBLISHED" }))) {
    throw new HttpError(404, "Published event cover not found.");
  }
  const filePath = getDocumentFilePath(document);
  await fs.access(filePath).catch((error) => {
    if (error.code === "ENOENT") throw new HttpError(404, "Event cover file not found.");
    throw error;
  });
  res.set({ "Cache-Control": "public, max-age=3600", "Cross-Origin-Resource-Policy": "cross-origin" });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/events/:slug", asyncHandler(async (req, res) => {
  const item = await Event.findOne({
    slug: req.params.slug,
    publicationStatus: "PUBLISHED",
    $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: new Date() } }],
  })
    .populate("coverDocument", "_id")
    .populate(publicGalleryPopulateOptions());
  if (!item) throw new HttpError(404, "Published event not found.");
  res.json({
    item: {
      id: item.id,
      slug: item.slug,
      title: item.title,
      category: item.category,
      publicationStatus: item.publicationStatus,
      eventStatus: item.eventStatus,
      eventDate: item.eventDate,
      dateLabel: item.dateLabel,
      startTime: item.startTime,
      endTime: item.endTime,
      timeLabel: item.timeLabel,
      location: item.location,
      description: item.description,
      agenda: item.agenda ?? [],
      coverDocumentId: item.coverDocument ? String(item.coverDocument._id) : undefined,
      ...eventGalleryFields(item),
      publishAt: item.publishAt,
    },
  });
}));

router.get("/meetings", asyncHandler(async (req, res) => {
  const meetings = await Meeting.find({
    status: { $in: ["UPCOMING", "COMPLETED"] },
  })
    .populate("imageDocument", "originalName")
    .sort({ date: -1, createdAt: -1 })
    .limit(100);

  const items = meetings.map((meeting) => ({
    id: meeting.id,
    slug: meeting.id,
    title: meeting.title,
    status: meeting.status,
    data: {
      slug: meeting.id,
      category: "General Body Meeting",
      date: meeting.date?.toISOString?.() ?? "",
      displayDate: meeting.date ? meeting.date.toLocaleDateString("en-IN", { dateStyle: "long" }) : "",
      displayTime: `${meeting.startTime} – ${meeting.endTime}`,
      time: `${meeting.startTime} – ${meeting.endTime}`,
      venue: meeting.venue,
      location: meeting.address ? `${meeting.venue}, ${meeting.address}` : meeting.venue,
      description: meeting.description,
      agenda: meeting.agenda ?? [],
      posterDocumentId: meeting.imageDocument ? String(meeting.imageDocument._id) : undefined,
    },
  }));
  res.json({ items });
}));

router.get("/meetings/poster/:documentId", asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Meeting poster not found.");
  const meetingUsesImage = await Meeting.exists({ imageDocument: document._id });
  if (!meetingUsesImage) throw new HttpError(404, "Meeting poster not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Meeting poster file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "public, max-age=3600",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/content/:type", asyncHandler(async (req, res) => {
  const type = z.enum(["NEWS", "EVENT", "GALLERY", "REGULATION"]).parse(req.params.type.toUpperCase());
  const filter = {
    type,
    status: "PUBLISHED",
    $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: new Date() } }],
  };
  if (req.query.homepage === "true") {
    filter.showOnHomepage = true;
  }
  if (req.query.category) filter["data.category"] = String(req.query.category);
  if (req.query.q) {
    const search = new RegExp(escapeRegex(req.query.q), "i");
    filter.$and = [{
      $or: [
        { title: search },
        { "data.excerpt": search },
        { "data.caption": search },
        { "data.category": search },
      ],
    }];
  }
  const paged = req.query.page !== undefined || req.query.limit !== undefined ||
    req.query.q !== undefined || req.query.category !== undefined || req.query.sort !== undefined;
  const { page, limit, skip } = pagination(req.query);
  const contentSort = z.enum(["newest", "oldest", "title"]).parse(req.query.sort ?? "newest");
  const contentSorts = {
    newest: { publishAt: -1, createdAt: -1 },
    oldest: { publishAt: 1, createdAt: 1 },
    title: { title: 1, _id: 1 },
  };
  const homepageLimit = req.query.homepage === "true"
    ? (type === "NEWS" ? 4 : type === "GALLERY" ? 6 : 100)
    : 100;
  const [items, total] = await Promise.all([
    Content.find(filter)
      .sort(contentSorts[contentSort])
      .skip(paged ? skip : 0)
      .limit(paged ? limit : homepageLimit),
    paged ? Content.countDocuments(filter) : Promise.resolve(undefined),
  ]);
  const payload = {
    items: items.map((item) => ({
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
    })),
  };
  res.json(paged ? pageResult(payload.items, total, page, limit) : payload);
}));

router.get("/content-media/:documentId", asyncHandler(async (req, res) => {
  const documentId = req.params.documentId;
  const content = await Content.findOne({
    status: "PUBLISHED",
    $or: [
      { "data.imageDocumentId": documentId },
      { "data.coverImageDocumentId": documentId },
      { "data.imageDocumentIds": documentId },
      { "data.posterDocumentId": documentId },
      { "data.attachmentDocumentId": documentId },
    ],
  }).select("_id");
  if (!content) throw new HttpError(404, "Published content media not found.");
  const document = await Document.findOne({
    _id: documentId,
    kind: "OTHER",
    mimeType: /^image\/(jpeg|png|webp)$/,
  }).select("+storedName +storagePath mimeType");
  if (!document) throw new HttpError(404, "Published content media not found.");
  const filePath = getDocumentFilePath(document);
  try {
    await fs.access(filePath);
  } catch (error) {
    if (error.code === "ENOENT") throw new HttpError(404, "Published content media file not found.");
    throw error;
  }
  res.set({
    "Cache-Control": "public, max-age=3600",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.type(document.mimeType).sendFile(filePath);
}));

router.get("/content/:type/:slug", asyncHandler(async (req, res) => {
  const type = z.enum(["NEWS", "EVENT", "GALLERY", "REGULATION"]).parse(req.params.type.toUpperCase());
  const item = await Content.findOne({
    type,
    slug: req.params.slug,
    status: "PUBLISHED",
    $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: new Date() } }],
  });
  if (!item) throw new HttpError(404, "Published content not found.");
  res.json({
    item: {
      id: item.id,
      slug: item.slug,
      title: item.title,
      type: item.type,
      status: item.status,
      publishAt: item.publishAt,
      data: item.data,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    },
  });
}));

router.post("/enquiries", asyncHandler(async (req, res) => {
  const input = parse(z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    phone: z.string().trim().regex(/^[+\d\s()-]{10,16}$/),
    subject: z.string().trim().min(3).max(200),
    message: z.string().trim().min(10).max(5000),
  }), req.body);
  const enquiry = await ContactEnquiry.create(input);
  res.status(201).json({ id: enquiry.id, message: "Your enquiry has been received." });
}));

module.exports = router;

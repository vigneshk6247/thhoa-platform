const express = require("express");
const fs = require("node:fs/promises");
const { z } = require("zod");
const { config } = require("../config");
const { Area, ContactEnquiry, Content, District, Document, Hostel, Meeting } = require("../models");
const { HttpError, asyncHandler, parse } = require("../http");
const { getAmountForTier } = require("../payments");
const { getDocumentFilePath } = require("../uploadStorage");

const router = express.Router();

router.get("/areas", asyncHandler(async (req, res) => {
  const items = await Area.find({ active: true }).select("district name code").sort({ district: 1, name: 1 });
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

router.get("/content/:type", asyncHandler(async (req, res) => {
  const type = z.enum(["NEWS", "EVENT", "GALLERY", "REGULATION"]).parse(req.params.type.toUpperCase());
  const items = await Content.find({
    type,
    status: "PUBLISHED",
    $or: [{ publishAt: { $exists: false } }, { publishAt: null }, { publishAt: { $lte: new Date() } }],
  }).sort({ publishAt: -1, createdAt: -1 });
  res.json({ items });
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
  res.json({ item });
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

const mongoose = require("mongoose");
const { normalizeAreaName } = require("./areaNames");

const { Schema, model } = mongoose;
const opts = { timestamps: true, versionKey: false };

const sequenceSchema = new Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true, default: 0 },
  },
  { versionKey: false },
);
const Sequence = model("Sequence", sequenceSchema);

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["MEMBER", "AREA_ADMIN", "ADMIN", "SUPER_ADMIN"],
      default: "MEMBER",
    },
    designation: {
      type: String,
      enum: [
        "STATE_PRESIDENT",
        "STATE_SECRETARY",
        "STATE_VICE_PRESIDENT",
        "STATE_JOINT_SECRETARY",
      ],
      default: undefined,
    },
    memberIdNumber: { type: String },
    profilePhotoDocument: { type: Schema.Types.ObjectId, ref: "Document" },
    status: { type: String, enum: ["ACTIVE", "SUSPENDED"], default: "ACTIVE" },
    emailVerifiedAt: { type: Date, required: true },
    ownerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    registeredArea: { type: String, trim: true },
    assignedAreas: [{ type: String }],
    tokenVersion: { type: Number, default: 0 },
  },
  opts,
);

async function allocateMemberIdNumber() {
  const counter = await Sequence.findOneAndUpdate(
    { _id: "memberIdNumber" },
    { $inc: { sequence: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  return formatMemberIdNumber(counter.sequence);
}

function formatMemberIdNumber(sequence) {
  return `TNHOA-${String(sequence).padStart(3, "0")}`;
}

userSchema.pre("validate", async function assignMemberIdNumber() {
  if (!this.memberIdNumber) {
    this.memberIdNumber = await allocateMemberIdNumber();
  }
});

const otpRegistrationSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, select: false },
    ownerName: String,
    phone: String,
    purpose: {
      type: String,
      enum: ["REGISTRATION", "EMAIL_CHANGE", "PASSWORD_RESET"],
      default: "REGISTRATION",
      required: true,
    },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    otpHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true, expires: 0 },
    lastSentAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  opts,
);
userSchema.index(
  { role: 1, designation: 1 },
  {
    unique: true,
    partialFilterExpression: {
      role: "ADMIN",
      $or: [
        { designation: "STATE_PRESIDENT" },
        { designation: "STATE_SECRETARY" },
      ],
    },
  },
);
userSchema.index({ memberIdNumber: 1 }, { unique: true, sparse: true });

const User = model("User", userSchema);

async function ensureUserMemberIdNumbers() {
  const assignedUsers = await User.find({
    memberIdNumber: { $regex: /^TNHOA-\d+$/ },
  }).select("memberIdNumber").lean();
  const currentMaximum = assignedUsers.reduce((maximum, user) => {
    const value = Number(user.memberIdNumber.slice("TNHOA-".length));
    return Number.isSafeInteger(value) ? Math.max(maximum, value) : maximum;
  }, 0);

  await Sequence.findOneAndUpdate(
    { _id: "memberIdNumber" },
    { $max: { sequence: currentMaximum } },
    { upsert: true, returnDocument: "after" },
  );

  const usersWithoutIds = await User.find({
    $or: [
      { memberIdNumber: { $exists: false } },
      { memberIdNumber: null },
      { memberIdNumber: "" },
    ],
  }).sort({ createdAt: 1, _id: 1 }).select("_id").lean();

  for (const user of usersWithoutIds) {
    const memberIdNumber = await allocateMemberIdNumber();
    await User.updateOne(
      {
        _id: user._id,
        $or: [
          { memberIdNumber: { $exists: false } },
          { memberIdNumber: null },
          { memberIdNumber: "" },
        ],
      },
      { $set: { memberIdNumber } },
    );
  }
}

const applicationSchema = new Schema(
  {
    applicationRef: { type: String, required: true, unique: true },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ownerName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    hostelName: { type: String, required: true },
    hostelCategory: {
      type: String,
      enum: ["MENS", "WOMENS"],
      required: function requiredForNewApplication() { return this.isNew; },
    },
    bedCapacity: { type: Number, required: true, min: 5, max: 5000 },
    subscriptionTier: {
      type: String,
      enum: ["ORDINARY_ANNUAL", "ELITE_LIFETIME"],
      required: true,
    },
    district: { type: String, required: true },
    area: { type: String, required: true },
    address: { type: String, required: true },
    pinCode: { type: String, required: true },
    applicationStatus: {
      type: String,
      enum: [
        "DRAFT",
        "PAYMENT_PENDING",
        "PENDING_APPROVAL",
        "APPROVED",
        "REJECTED",
      ],
      default: "PAYMENT_PENDING",
    },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PENDING", "SUCCESS", "FAILED", "CANCELLED"],
      default: "UNPAID",
    },
    membershipStatus: {
      type: String,
      enum: ["INACTIVE", "PENDING", "WAITING_FOR_APPROVAL", "ACTIVE", "REJECTED", "SUSPENDED"],
      default: "INACTIVE",
    },
    submittedAt: Date,
    paidAt: Date,
    reviewedAt: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    rejectionReason: String,
    membershipNumber: String,
    validityDate: Date,
    amountPaidPaise: Number,
  },
  opts,
);

const hostelSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["MENS", "WOMENS"],
      required: function requiredForNewHostel() { return this.isNew; },
    },
    bedCapacity: { type: Number, required: true, min: 5, max: 5000 },
    district: { type: String, required: true },
    area: { type: String, required: true },
    address: { type: String, required: true },
    pinCode: { type: String, required: true },
    contactNumber: { type: String, required: true },
    additionalInfo: { type: String, maxlength: 600 },
    logoDocument: { type: Schema.Types.ObjectId, ref: "Document" },
    mediaMigrated: { type: Boolean, default: false },
    photos: [
      {
        _id: false,
        mediaId: { type: String, required: true },
        label: { type: String, required: true },
        document: {
          type: Schema.Types.ObjectId,
          ref: "Document",
          required: true,
        },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ["PENDING_VERIFICATION", "ACTIVE", "REJECTED", "SUSPENDED"],
      default: "PENDING_VERIFICATION",
    },
    rejectionReason: String,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    isPrimaryBranch: { type: Boolean, default: false },
    paymentRef: String,
    feePaid: Number,
  },
  opts,
);

const membershipSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    application: {
      type: Schema.Types.ObjectId,
      ref: "MembershipApplication",
      required: true,
      unique: true,
    },
    membershipNumber: { type: String, required: true, unique: true },
    tier: {
      type: String,
      enum: ["ORDINARY_ANNUAL", "ELITE_LIFETIME"],
      required: true,
    },
    status: {
      type: String,
      enum: ["ACTIVE", "WAITING_FOR_APPROVAL", "SUSPENDED", "EXPIRED"],
      default: "ACTIVE",
      index: true,
    },
    activatedAt: { type: Date, required: true },
    validityDate: Date,
    branchIds: [{ type: Schema.Types.ObjectId, ref: "Hostel" }],
  },
  opts,
);

const documentSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    application: {
      type: Schema.Types.ObjectId,
      ref: "MembershipApplication",
      index: true,
    },
    hostel: { type: Schema.Types.ObjectId, ref: "Hostel", index: true },
    kind: {
      type: String,
      required: true,
      enum: [
        "passportPhoto",
        "nameBoardPhoto",
        "aadhaarCard",
        "hostelLicence",
        "profilePhoto",
        "OTHER",
      ],
    },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true, select: false },
    storagePath: { type: String, select: false },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    sha256: { type: String, required: true },
    reviewStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    expiryDate: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    rejectionReason: String,
  },
  opts,
);

const paymentSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    application: {
      type: Schema.Types.ObjectId,
      ref: "MembershipApplication",
      required: true,
      index: true,
    },
    membership: { type: Schema.Types.ObjectId, ref: "Membership" },
    purpose: {
      type: String,
      enum: ["APPLICATION", "RENEWAL", "BRANCH", "SUBSCRIPTION"],
      default: "APPLICATION",
    },
    provider: { type: String, enum: ["RAZORPAY"], required: true },
    status: {
      type: String,
      enum: ["CREATED", "PENDING", "SUCCESS", "FAILED", "CANCELLED"],
      default: "CREATED",
    },
    amountPaise: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    receipt: { type: String, required: true, unique: true },
    providerOrderId: { type: String, sparse: true, unique: true },
    providerPaymentId: { type: String, sparse: true, unique: true },
    paidAt: Date,
    processedAt: Date,
    metadata: Schema.Types.Mixed,
  },
  opts,
);

const licenseSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    hostel: {
      type: Schema.Types.ObjectId,
      ref: "Hostel",
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "FSSAI",
        "BUILDING_STABILITY",
        "FIRE_SAFETY",
        "SANITARY",
        "SINGLE_WINDOW",
      ],
    },
    licenseNumber: { type: String, required: true },
    issueDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true, index: true },
    document: { type: Schema.Types.ObjectId, ref: "Document", required: true },
    status: {
      type: String,
      enum: [
        "PENDING_APPROVAL",
        "PENDING_RENEWAL_APPROVAL",
        "APPROVED",
        "REJECTED",
      ],
      default: "PENDING_APPROVAL",
    },
    rejectionReason: String,
    history: [
      {
        action: String,
        licenseNumber: String,
        issueDate: Date,
        expiryDate: Date,
        document: { type: Schema.Types.ObjectId, ref: "Document" },
        actor: { type: Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
        reason: String,
      },
    ],
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
  },
  opts,
);

const areaSchema = new Schema(
  {
    district: { type: String, required: true, trim: true },
    districtKey: { type: String, select: false },
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, select: false },
    code: { type: String, required: true, uppercase: true, trim: true },
    pincode: { type: String, match: /^[1-9]\d{5}$/ },
    description: String,
    active: { type: Boolean, default: true },
  },
  opts,
);
areaSchema.pre("validate", function setAreaNameKey() {
  this.districtKey = normalizeAreaName(this.district);
  this.nameKey = normalizeAreaName(this.name);
});
areaSchema.index({ district: 1, code: 1 }, { unique: true });
areaSchema.index({ districtKey: 1, nameKey: 1 }, { unique: true, sparse: true });

const districtSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    state: { type: String, required: true, default: "Tamil Nadu", trim: true },
    pincode: { type: String, match: /^[1-9]\d{5}$/ },
    active: { type: Boolean, default: true },
  },
  opts,
);

const meetingSchema = new Schema(
  {
    title: { type: String, required: true },
    date: { type: Date, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    venue: { type: String, required: true },
    address: { type: String, required: true },
    district: { type: String, required: true },
    area: { type: String, required: true, index: true },
    areas: [{ type: String }],
    description: { type: String, required: true },
    agenda: [String],
    additionalDetails: String,
    posterTemplate: {
      type: String,
      enum: ["navy-gold", "teal-community", "white-institutional"],
      default: "navy-gold",
    },
    customLogoUrl: String,
    customLogoDocument: { type: Schema.Types.ObjectId, ref: "Document" },
    imageUrl: String,
    imageDocument: { type: Schema.Types.ObjectId, ref: "Document" },
    targetAudience: {
      type: String,
      enum: ["ALL_MEMBERS_AND_EXECUTIVES", "ONLY_AREA_EXECUTIVES"],
      default: "ALL_MEMBERS_AND_EXECUTIVES",
    },
    status: {
      type: String,
      enum: ["UPCOMING", "COMPLETED", "CANCELLED"],
      default: "UPCOMING",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    createdByRole: {
      type: String,
      enum: ["SUPER_ADMIN", "ADMIN", "AREA_ADMIN"],
    },
    attendanceStatus: {
      type: String,
      enum: ["NOT_STARTED", "OPEN", "CLOSED"],
      default: "NOT_STARTED",
    },
    attendanceStartedAt: Date,
    attendanceStartedBy: { type: Schema.Types.ObjectId, ref: "User" },
    attendanceStoppedAt: Date,
    attendanceStoppedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  opts,
);

const attendanceSchema = new Schema(
  {
    meeting: { type: Schema.Types.ObjectId, ref: "Meeting", required: true },
    member: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["PRESENT", "ABSENT", "EXPECTED"],
      default: "EXPECTED",
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    checkedInAt: Date,
    recordedBy: { type: Schema.Types.ObjectId, ref: "User" },
    verificationMethod: {
      type: String,
      enum: ["QR", "MANUAL", "LEGACY"],
      default: "LEGACY",
    },
    manualReason: { type: String, maxlength: 500 },
  },
  opts,
);
attendanceSchema.index({ meeting: 1, member: 1 }, { unique: true });

const notificationSchema = new Schema(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: { type: String, required: true },
    data: Schema.Types.Mixed,
    readAt: Date,
    dedupeKey: { type: String, unique: true, sparse: true },
  },
  opts,
);

const enquirySchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ["NEW", "IN_PROGRESS", "CLOSED"],
      default: "NEW",
    },
  },
  opts,
);

const areaDocumentSchema = new Schema(
  {
    areaAdmin: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    area: { type: String, required: true, index: true },
    documentName: { type: String, required: true },
    licenseType: {
      type: String,
      enum: [
        "FSSAI",
        "BUILDING_STABILITY",
        "FIRE_SAFETY",
        "SANITARY",
        "SINGLE_WINDOW",
        "OTHER",
      ],
      default: "OTHER",
    },
    licenseNumber: String,
    issueDate: Date,
    expiryDate: Date,
    document: { type: Schema.Types.ObjectId, ref: "Document", required: true },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    isRenewal: { type: Boolean, default: false },
    notes: String,
    rejectionReason: String,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    history: [
      {
        action: String,
        actor: { type: Schema.Types.ObjectId, ref: "User" },
        document: { type: Schema.Types.ObjectId, ref: "Document" },
        at: { type: Date, default: Date.now },
        reason: String,
      },
    ],
  },
  opts,
);

const auditSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: String,
    details: Schema.Types.Mixed,
    ip: String,
  },
  { ...opts, versionKey: false },
);

const contentSchema = new Schema(
  {
    slug: { type: String, unique: true, sparse: true },
    title: { type: String, required: true },
    type: {
      type: String,
      enum: ["NEWS", "EVENT", "GALLERY", "REGULATION"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    publishAt: Date,
    data: { type: Schema.Types.Mixed, required: true },
    showOnHomepage: { type: Boolean, default: false, index: true },
    author: { type: Schema.Types.ObjectId, ref: "User" },
  },
  opts,
);

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, required: true, enum: ["NEWS", "EVENT", "GALLERY"], index: true },
  },
  opts,
);
categorySchema.index({ type: 1, name: 1 }, { unique: true });
const Category = model("Category", categorySchema);
const CATEGORY_DEFAULTS = {
  NEWS: ["Policy & Licensing", "Circulars", "Meeting Notices", "Industry Updates"],
  EVENT: ["General Body Meeting", "Workshop & Compliance", "Zonal Meet", "Safety & Hygiene"],
  GALLERY: ["Association Meetings", "Workshops & Awareness Programs", "Hostel & PG Facilities", "Member & Community Activities"],
};

async function prepareCategoryTypes() {
  const indexes = await Category.collection.indexes();
  if (indexes.some((index) => index.name === "name_1")) {
    await Category.collection.dropIndex("name_1");
  }
  const legacyCategories = await Category.find({ type: { $exists: false } }).select("name").lean();
  for (const legacy of legacyCategories) {
    const type = Object.entries(CATEGORY_DEFAULTS)
      .find(([, names]) => names.includes(legacy.name))?.[0] ?? "NEWS";
    await Category.updateOne({ _id: legacy._id }, { $set: { type } });
  }
}

async function ensureContentCategories(type) {
  await prepareCategoryTypes();
  for (const name of CATEGORY_DEFAULTS[type]) {
    await Category.updateOne({ type, name }, { $setOnInsert: { type, name } }, { upsert: true });
  }
}

const eventSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      trim: true,
      default: "General Body Meeting",
    },
    showOnHomepage: { type: Boolean, default: false, index: true },
    publicationStatus: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    eventStatus: {
      type: String,
      enum: ["UPCOMING", "COMPLETED", "CANCELLED", "DATES_TBA"],
      default: "DATES_TBA",
    },
    eventDate: Date,
    dateLabel: { type: String, trim: true, maxlength: 120 },
    startTime: { type: String, trim: true, maxlength: 30 },
    endTime: { type: String, trim: true, maxlength: 30 },
    timeLabel: { type: String, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 300 },
    description: { type: String, trim: true, maxlength: 3000 },
    agenda: [{ type: String, trim: true, maxlength: 300 }],
    coverDocument: { type: Schema.Types.ObjectId, ref: "Document" },
    gallery: { type: Schema.Types.ObjectId, ref: "Content" },
    publishAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  opts,
);
eventSchema.index({ eventDate: 1, publicationStatus: 1 });

module.exports = {
  User,
  Sequence,
  ensureUserMemberIdNumbers,
  formatMemberIdNumber,
  OtpRegistration: model("OtpRegistration", otpRegistrationSchema),
  MembershipApplication: model("MembershipApplication", applicationSchema),
  Membership: model("Membership", membershipSchema),
  Hostel: model("Hostel", hostelSchema),
  Document: model("Document", documentSchema),
  Payment: model("Payment", paymentSchema),
  License: model("License", licenseSchema),
  Area: model("Area", areaSchema),
  District: model("District", districtSchema),
  Meeting: model("Meeting", meetingSchema),
  Attendance: model("Attendance", attendanceSchema),
  Notification: model("Notification", notificationSchema),
  ContactEnquiry: model("ContactEnquiry", enquirySchema),
  AreaDocument: model("AreaDocument", areaDocumentSchema),
  AuditLog: model("AuditLog", auditSchema),
  Content: model("Content", contentSchema),
  Category,
  prepareCategoryTypes,
  ensureContentCategories,
  Event: model("AssociationEvent", eventSchema),
};

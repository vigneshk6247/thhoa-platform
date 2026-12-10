import { LICENSE_LABELS, relativeIsoDate } from "@/lib/licenseHelpers";
import type {
  HostelLicenseRecord,
  LicenseApprovalStatus,
  LicenseType,
  MemberAccount,
} from "@/types/portal";

function makeApprovedLicense(
  type: LicenseType,
  licenseNumber: string,
  issueOffsetDays: number,
  expiryOffsetDays: number,
  previewUrl = "/images/post1.jpeg",
  opts?: {
    approvedByName?: string;
    approvedByRole?: "SUPER_ADMIN" | "AREA_EXECUTIVE";
    renewalFromNumber?: string;
    renewalFromExpiry?: string;
  }
): HostelLicenseRecord {
  const uploadedAt = `${relativeIsoDate(issueOffsetDays + 2)}T10:00:00.000Z`;
  const approvedAt = `${relativeIsoDate(issueOffsetDays + 4)}T15:30:00.000Z`;
  const issueDate = relativeIsoDate(issueOffsetDays);
  const expiryDate = relativeIsoDate(expiryOffsetDays);
  const history: HostelLicenseRecord["history"] = [];

  if (opts?.renewalFromNumber && opts?.renewalFromExpiry) {
    history.push({
      id: `hist-prev-${type}-${licenseNumber}`,
      action: "APPROVED",
      licenseNumber: opts.renewalFromNumber,
      issueDate: relativeIsoDate(issueOffsetDays - 365),
      expiryDate: opts.renewalFromExpiry,
      fileName: `${type.toLowerCase()}-previous-cycle.pdf`,
      mimeType: "application/pdf",
      previewUrl: "/images/post2.jpeg",
      uploadedAt: `${relativeIsoDate(issueOffsetDays - 360)}T09:00:00.000Z`,
      actorName: "State Secretariat (Super Admin)",
      actorRole: "SUPER_ADMIN",
      reviewedAt: `${relativeIsoDate(issueOffsetDays - 358)}T11:00:00.000Z`,
    });
  }

  history.unshift({
    id: `hist-curr-${type}-${licenseNumber}`,
    action: opts?.approvedByRole === "AREA_EXECUTIVE" ? "RENEWAL_APPROVED" : "APPROVED",
    licenseNumber,
    issueDate,
    expiryDate,
    fileName: `${type.toLowerCase()}-${licenseNumber.toLowerCase()}.jpg`,
    mimeType: "image/jpeg",
    previewUrl,
    uploadedAt,
    actorName: opts?.approvedByName ?? "State Secretariat (Super Admin)",
    actorRole: opts?.approvedByRole ?? "SUPER_ADMIN",
    reviewedAt: approvedAt,
  });

  return {
    type,
    label: LICENSE_LABELS[type],
    licenseNumber,
    issueDate,
    expiryDate,
    fileName: `${type.toLowerCase()}-${licenseNumber.toLowerCase()}.jpg`,
    fileSize: 245000,
    mimeType: "image/jpeg",
    previewUrl,
    uploadedAt,
    approvalStatus: "APPROVED",
    approvedByName: opts?.approvedByName ?? "State Secretariat (Super Admin)",
    approvedByRole: opts?.approvedByRole ?? "SUPER_ADMIN",
    approvedAt,
    history,
  };
}

function makePendingLicense(
  type: LicenseType,
  licenseNumber: string,
  approvalStatus: Extract<
    LicenseApprovalStatus,
    "PENDING_APPROVAL" | "PENDING_RENEWAL_APPROVAL" | "REJECTED"
  >,
  ownerName: string,
  expiryOffsetDays = 365,
  rejectionReason?: string
): HostelLicenseRecord {
  const issueDate = relativeIsoDate(-4);
  const expiryDate = relativeIsoDate(expiryOffsetDays);
  const uploadedAt = `${relativeIsoDate(-2)}T11:30:00.000Z`;
  const history: HostelLicenseRecord["history"] = [];

  if (
    approvalStatus === "PENDING_RENEWAL_APPROVAL" ||
    (approvalStatus === "REJECTED" && rejectionReason?.toLowerCase().includes("renewal"))
  ) {
    history.push({
      id: `hist-old-${type}-${licenseNumber}`,
      action: "APPROVED",
      licenseNumber: `${licenseNumber}-OLD`,
      issueDate: relativeIsoDate(-390),
      expiryDate: relativeIsoDate(-12),
      fileName: `${type.toLowerCase()}-expired-cycle.jpg`,
      mimeType: "image/jpeg",
      previewUrl: "/images/tem1.png",
      uploadedAt: `${relativeIsoDate(-385)}T10:00:00.000Z`,
      actorName: "State Secretariat (Super Admin)",
      actorRole: "SUPER_ADMIN",
      reviewedAt: `${relativeIsoDate(-382)}T14:00:00.000Z`,
    });
  }

  history.unshift({
    id: `hist-sub-${type}-${licenseNumber}`,
    action:
      approvalStatus === "PENDING_RENEWAL_APPROVAL"
        ? "RENEWAL_SUBMITTED"
        : approvalStatus === "REJECTED"
          ? "REJECTED"
          : "UPLOADED",
    licenseNumber,
    issueDate,
    expiryDate,
    fileName: `${type.toLowerCase()}-${licenseNumber.toLowerCase()}.jpg`,
    mimeType: "image/jpeg",
    previewUrl: "/images/post2.jpeg",
    uploadedAt,
    actorName: ownerName,
    actorRole: "MEMBER",
    ...(rejectionReason ? { rejectionReason } : {}),
  });

  return {
    type,
    label: LICENSE_LABELS[type],
    licenseNumber,
    issueDate,
    expiryDate,
    fileName: `${type.toLowerCase()}-${licenseNumber.toLowerCase()}.jpg`,
    fileSize: 280000,
    mimeType: "image/jpeg",
    previewUrl: "/images/post2.jpeg",
    uploadedAt,
    approvalStatus,
    isRenewalSubmission: approvalStatus === "PENDING_RENEWAL_APPROVAL",
    rejectionReason,
    history,
  };
}

/**
 * Attaches comprehensive demo licenses covering all statuses, workflows,
 * Men's (4 docs) & Women's (5 docs + Single Window) categories, expiry windows, and renewal history.
 */
export const seedLicensesByMemberId: Record<
  string,
  Partial<Record<LicenseType, HostelLicenseRecord>>
> = {
  // TN001: K. Manikandan (Men's Hostel — Chennai OMR) -> All 4 uploaded, 1 Expiring Soon (18d), 1 Approved Renewal with history
  "member-demo-approved": {
    FSSAI: makeApprovedLicense("FSSAI", "TN-FSSAI-1042", -120, 245),
    BUILDING_STABILITY: makeApprovedLicense(
      "BUILDING_STABILITY",
      "TN-BLD-1042-R2",
      -20,
      345,
      "/images/tem1.png",
      {
        approvedByName: "M. Aravind",
        approvedByRole: "AREA_EXECUTIVE",
        renewalFromNumber: "TN-BLD-1042-R1",
        renewalFromExpiry: relativeIsoDate(-25),
      }
    ),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "TN-FIRE-1042", -347, 18),
    SANITARY: makeApprovedLicense("SANITARY", "TN-SAN-1042", -90, 275),
  },

  // TN002: P. Lakshmi (Women's Hostel — Sholinganallur) -> 4 First-time Pending Approval, 1 Not Uploaded
  "member-demo-pending": {
    FSSAI: makePendingLicense("FSSAI", "TN-FSSAI-1089", "PENDING_APPROVAL", "P. Lakshmi"),
    BUILDING_STABILITY: makePendingLicense(
      "BUILDING_STABILITY",
      "TN-BLD-1089",
      "PENDING_APPROVAL",
      "P. Lakshmi"
    ),
    FIRE_SAFETY: makePendingLicense(
      "FIRE_SAFETY",
      "TN-FIRE-1089",
      "PENDING_APPROVAL",
      "P. Lakshmi"
    ),
    SANITARY: makePendingLicense(
      "SANITARY",
      "TN-SAN-1089",
      "PENDING_APPROVAL",
      "P. Lakshmi"
    ),
    // SINGLE_WINDOW intentionally Not Uploaded
  },

  // TN003: R. Suresh (Men's Hostel — Chennai OMR) -> 1 Expired (-10d), 1 Pending Renewal Approval for M. Aravind
  "member-suresh-omr": {
    FSSAI: makeApprovedLicense("FSSAI", "TN-FSSAI-1015", -375, -10),
    BUILDING_STABILITY: makePendingLicense(
      "BUILDING_STABILITY",
      "TN-BLD-1015-R2",
      "PENDING_RENEWAL_APPROVAL",
      "R. Suresh"
    ),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "TN-FIRE-1015", -60, 305),
    SANITARY: makeApprovedLicense("SANITARY", "TN-SAN-1015", -340, 25),
  },

  // TN004: V. Karthikeyan (Men's Hostel — Tambaram) -> Missing uploads & Rejected first-time upload
  "member-karthikeyan-tambaram": {
    FSSAI: makePendingLicense(
      "FSSAI",
      "TN-FSSAI-1102",
      "REJECTED",
      "V. Karthikeyan",
      300,
      "Uploaded FSSAI PDF scan is blurry; please re-upload clear certificate."
    ),
    FIRE_SAFETY: makePendingLicense(
      "FIRE_SAFETY",
      "TN-FIRE-1102",
      "PENDING_APPROVAL",
      "V. Karthikeyan"
    ),
  },

  // TN005: S. Anandakumar (Men's Hostel — Velachery) -> Expiring within 30d + Approved
  "member-anand-velachery": {
    FSSAI: makeApprovedLicense("FSSAI", "TN-FSSAI-1064", -80, 285),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "TN-BLD-1064", -353, 12),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "TN-FIRE-1064", -75, 290),
    SANITARY: makeApprovedLicense("SANITARY", "TN-SAN-1064", -110, 255),
  },

  // TN006: M. Muruganandam (Men's Hostel — Guduvanchery) -> Not Uploaded all 4
  "member-murugan-guduvanchery": {},

  // TN007: T. Prakashraj (Women's Hostel — Coimbatore Gandhipuram) -> All 5 Approved incl. Single Window (with 1 expiring soon)
  "member-prakash-coimbatore": {
    FSSAI: makeApprovedLicense("FSSAI", "CBE-FSSAI-1071", -95, 270),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "CBE-BLD-1071", -120, 245),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "CBE-FIRE-1071", -345, 20),
    SANITARY: makeApprovedLicense("SANITARY", "CBE-SAN-1071", -60, 305),
    SINGLE_WINDOW: makeApprovedLicense("SINGLE_WINDOW", "CBE-SW-1071", -45, 320),
  },

  // TN008: R. Vigneshwaran (Men's Hostel — Madurai KK Nagar) -> 1 Expired, others Approved
  "member-vigneshwaran-madurai": {
    FSSAI: makeApprovedLicense("FSSAI", "MDU-FSSAI-1114", -100, 265),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "MDU-BLD-1114", -85, 280),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "MDU-FIRE-1114", -380, -15),
    SANITARY: makeApprovedLicense("SANITARY", "MDU-SAN-1114", -90, 275),
  },

  // TN009: S. Kavitha (Women's Hostel — Madurai KK Nagar) -> Rejected Renewal on Single Window + Pending Renewal on Fire Safety
  "member-kavitha-madurai": {
    FSSAI: makeApprovedLicense("FSSAI", "MDU-FSSAI-1128", -120, 245),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "MDU-BLD-1128", -110, 255),
    FIRE_SAFETY: makePendingLicense(
      "FIRE_SAFETY",
      "MDU-FIRE-1128-R2",
      "PENDING_RENEWAL_APPROVAL",
      "S. Kavitha"
    ),
    SANITARY: makeApprovedLicense("SANITARY", "MDU-SAN-1128", -337, 28),
    SINGLE_WINDOW: makePendingLicense(
      "SINGLE_WINDOW",
      "MDU-SW-1128-R2",
      "REJECTED",
      "S. Kavitha",
      365,
      "Renewal Single Window copy does not show District Collector endorsement stamp."
    ),
  },

  // TN010: M. Selvam (Men's Hostel — Madurai KK Nagar) -> First-time pending approvals
  "member-selvam-madurai": {
    FSSAI: makePendingLicense("FSSAI", "MDU-FSSAI-1141", "PENDING_APPROVAL", "M. Selvam"),
    BUILDING_STABILITY: makePendingLicense(
      "BUILDING_STABILITY",
      "MDU-BLD-1141",
      "PENDING_APPROVAL",
      "M. Selvam"
    ),
  },

  // TN011: G. Balakumar (Men's Hostel — Maraimalai Nagar) -> All 4 Approved & valid
  "member-balakumar-maraimalai": {
    FSSAI: makeApprovedLicense("FSSAI", "CGL-FSSAI-1132", -40, 325),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "CGL-BLD-1132", -35, 330),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "CGL-FIRE-1132", -50, 315),
    SANITARY: makeApprovedLicense("SANITARY", "CGL-SAN-1132", -30, 335),
  },

  // TN012: N. Saravanan (Men's Hostel — Kanchipuram) -> Expiring Soon (7d) & Missing Sanitary
  "member-saravanan-kanchipuram": {
    FSSAI: makeApprovedLicense("FSSAI", "KPM-FSSAI-1136", -358, 7),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "KPM-BLD-1136", -100, 265),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "KPM-FIRE-1136", -85, 280),
  },

  // TN013: K. Rajeshkumar (Men's Hostel — Tiruvallur Avadi) -> 1 Expired (-20d), others valid
  "member-rajesh-avadi": {
    FSSAI: makeApprovedLicense("FSSAI", "TLR-FSSAI-1139", -110, 255),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "TLR-BLD-1139", -95, 270),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "TLR-FIRE-1139", -385, -20),
    SANITARY: makeApprovedLicense("SANITARY", "TLR-SAN-1139", -90, 275),
  },

  // TN014: R. Meenakshi (Women's Hostel — Sholinganallur) -> Women's Hostel with Pending Renewal for S. Prabhakaran
  "member-meenakshi-sholinganallur": {
    FSSAI: makeApprovedLicense("FSSAI", "SHL-FSSAI-1150", -55, 310),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "SHL-BLD-1150", -340, 25),
    FIRE_SAFETY: makePendingLicense(
      "FIRE_SAFETY",
      "SHL-FIRE-1150-R2",
      "PENDING_RENEWAL_APPROVAL",
      "R. Meenakshi"
    ),
    SANITARY: makeApprovedLicense("SANITARY", "SHL-SAN-1150", -65, 300),
    SINGLE_WINDOW: makePendingLicense(
      "SINGLE_WINDOW",
      "SHL-SW-1150-R2",
      "PENDING_RENEWAL_APPROVAL",
      "R. Meenakshi"
    ),
  },

  // TN015: K. Deepika (Women's Hostel — Chennai Tambaram) -> Approved Renewal + All 5 valid
  "member-deepika-tambaram": {
    FSSAI: makeApprovedLicense("FSSAI", "TBM-FSSAI-1162", -45, 320),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "TBM-BLD-1162", -70, 295),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "TBM-FIRE-1162", -80, 285),
    SANITARY: makeApprovedLicense(
      "SANITARY",
      "TBM-SAN-1162-R2",
      -10,
      355,
      "/images/post1.jpeg",
      {
        approvedByName: "D. Balaji",
        approvedByRole: "AREA_EXECUTIVE",
        renewalFromNumber: "TBM-SAN-1162-R1",
        renewalFromExpiry: relativeIsoDate(-15),
      }
    ),
    SINGLE_WINDOW: makeApprovedLicense("SINGLE_WINDOW", "TBM-SW-1162", -355, 10),
  },

  // TN016: P. Divya (Women's Hostel — Guduvanchery) -> 1 Expired Single Window + 1 Missing + Pending Renewal for N. Senthil Kumar
  "member-divya-guduvanchery": {
    FSSAI: makeApprovedLicense("FSSAI", "GDV-FSSAI-1174", -60, 305),
    BUILDING_STABILITY: makePendingLicense(
      "BUILDING_STABILITY",
      "GDV-BLD-1174-R2",
      "PENDING_RENEWAL_APPROVAL",
      "P. Divya"
    ),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "GDV-FIRE-1174", -50, 315),
    // SANITARY Not Uploaded
    SINGLE_WINDOW: makeApprovedLicense("SINGLE_WINDOW", "GDV-SW-1174", -372, -7),
  },

  // TN017: ABC Hostel Owner (Multi-Area Men's Hostel) -> All 4 Statutory Licenses Approved
  "member-abc-owner": {
    FSSAI: makeApprovedLicense("FSSAI", "ABC-FSSAI-2017", -30, 335),
    BUILDING_STABILITY: makeApprovedLicense("BUILDING_STABILITY", "ABC-BLD-2017", -28, 337),
    FIRE_SAFETY: makeApprovedLicense("FIRE_SAFETY", "ABC-FIRE-2017", -25, 340),
    SANITARY: makeApprovedLicense("SANITARY", "ABC-SAN-2017", -22, 343),
  },
};

export function attachSeedLicenses(members: MemberAccount[]): MemberAccount[] {
  return members.map((member) => ({
    ...member,
    licenses: member.licenses ?? seedLicensesByMemberId[member.id] ?? {},
  }));
}

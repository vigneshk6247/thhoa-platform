import * as XLSX from "xlsx";
import { isAreaCoveredByAdmin } from "@/lib/portalHelpers";
import type {
  AreaAdminAssignment,
  HostelCategory,
  HostelLicenseRecord,
  LicenseEffectiveStatus,
  LicenseType,
  MemberAccount,
  MemberNotification,
} from "@/types/portal";
import { formatDisplayDate } from "@/lib/portalHelpers";

export const COMMON_LICENSE_TYPES: LicenseType[] = [
  "FSSAI",
  "BUILDING_STABILITY",
  "FIRE_SAFETY",
  "SANITARY",
];

export const ALL_LICENSE_TYPES: LicenseType[] = [
  "FSSAI",
  "BUILDING_STABILITY",
  "FIRE_SAFETY",
  "SANITARY",
  "SINGLE_WINDOW",
];

export const LICENSE_LABELS: Record<LicenseType, string> = {
  FSSAI: "FSSAI License",
  BUILDING_STABILITY: "Building Stability Certificate",
  FIRE_SAFETY: "Fire & Safety Certificate",
  SANITARY: "Sanitary Certificate",
  SINGLE_WINDOW: "Single Window License",
};

export const LICENSE_STATUS_LABELS: Record<LicenseEffectiveStatus, string> = {
  NOT_UPLOADED: "Not Uploaded",
  PENDING_APPROVAL: "Pending Approval",
  PENDING_RENEWAL_APPROVAL: "Pending Renewal Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRING_SOON: "Expiring Soon",
  EXPIRED: "Expired",
};

/**
 * Returns an ISO YYYY-MM-DD date offset from today in local calendar days.
 */
export function relativeIsoDate(offsetDays: number): string {
  const now = new Date();
  const utc = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays
  );
  return new Date(utc).toISOString().slice(0, 10);
}

/**
 * Infers Men's or Women's hostel category if not explicitly assigned.
 */
export function inferHostelCategory(
  member: Pick<MemberAccount, "hostelCategory" | "hostelName">
): HostelCategory {
  if (member.hostelCategory === "WOMENS" || member.hostelCategory === "MENS") {
    return member.hostelCategory;
  }
  if (/women|ladies|girls|female/i.test(member.hostelName)) {
    return "WOMENS";
  }
  return "MENS";
}

/**
 * Returns exact license document requirements for the hostel category:
 * - Men's Hostel: 4 common licenses (no Single Window License)
 * - Women's Hostel: 4 common + Single Window License (5 total)
 */
export function getRequiredLicenseTypes(
  category: HostelCategory
): LicenseType[] {
  return category === "WOMENS"
    ? ALL_LICENSE_TYPES
    : COMMON_LICENSE_TYPES;
}

/**
 * Computes exact remaining days from today until an ISO YYYY-MM-DD expiry date.
 * Negative values indicate an already expired license.
 */
export function getDaysRemaining(expiryDate?: string): number | null {
  if (!expiryDate) return null;
  const parts = expiryDate.split("-").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  const expUtc = Date.UTC(y, m - 1, d);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((expUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Computes effective license status from upload state, approval status, and expiry date.
 */
export function computeLicenseEffectiveStatus(
  license?: HostelLicenseRecord
): LicenseEffectiveStatus {
  if (!license || !license.fileName || license.approvalStatus === "NOT_UPLOADED") {
    return "NOT_UPLOADED";
  }
  if (license.approvalStatus === "PENDING_APPROVAL") {
    return "PENDING_APPROVAL";
  }
  if (license.approvalStatus === "PENDING_RENEWAL_APPROVAL") {
    return "PENDING_RENEWAL_APPROVAL";
  }
  if (license.approvalStatus === "REJECTED") {
    return "REJECTED";
  }

  // Approved license: evaluate expiry window strictly
  const remaining = getDaysRemaining(license.expiryDate);
  if (remaining !== null) {
    if (remaining < 0) return "EXPIRED";
    if (remaining <= 30) return "EXPIRING_SOON";
  }
  return "APPROVED";
}

export function getMemberLicenseRecord(
  member: MemberAccount,
  type: LicenseType
): HostelLicenseRecord {
  const existing = member.licenses?.[type];
  if (existing) return existing;
  return {
    type,
    label: LICENSE_LABELS[type],
    approvalStatus: "NOT_UPLOADED",
    history: [],
  };
}

/**
 * Summarizes overall license compliance across all required licenses of a member.
 */
export function computeOverallLicenseStatus(
  member: MemberAccount
): LicenseEffectiveStatus {
  const category = inferHostelCategory(member);
  const required = getRequiredLicenseTypes(category);
  const statuses = required.map((type) =>
    computeLicenseEffectiveStatus(member.licenses?.[type])
  );

  if (statuses.includes("EXPIRED")) return "EXPIRED";
  if (statuses.includes("PENDING_RENEWAL_APPROVAL")) {
    return "PENDING_RENEWAL_APPROVAL";
  }
  if (statuses.includes("PENDING_APPROVAL")) return "PENDING_APPROVAL";
  if (statuses.includes("EXPIRING_SOON")) return "EXPIRING_SOON";
  if (statuses.includes("REJECTED")) return "REJECTED";
  if (statuses.includes("NOT_UPLOADED")) return "NOT_UPLOADED";
  return "APPROVED";
}

/**
 * Finds the earliest expiry date across uploaded licenses for table overview.
 */
export function getNearestLicenseExpiry(member: MemberAccount): string | null {
  const category = inferHostelCategory(member);
  const required = getRequiredLicenseTypes(category);
  const dates = required
    .map((type) => member.licenses?.[type]?.expiryDate)
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates[0] ?? null;
}

export interface LicenseFilterCriteria {
  search?: string;
  district?: string;
  area?: string;
  hostelCategory?: "ALL" | HostelCategory;
  licenseType?: "ALL" | LicenseType;
  status?: "ALL" | LicenseEffectiveStatus;
}

/**
 * Filters members against district, area, category, license type, license status, and search text.
 */
export function filterMembersByLicenseCriteria<T extends MemberAccount>(
  members: T[],
  criteria: LicenseFilterCriteria
): T[] {
  const q = (criteria.search ?? "").trim().toLowerCase();

  return members.filter((member) => {
    const category = inferHostelCategory(member);
    if (
      criteria.district &&
      criteria.district !== "All" &&
      member.district.trim().toLowerCase() !==
        criteria.district.trim().toLowerCase()
    ) {
      return false;
    }

    if (
      criteria.area &&
      criteria.area !== "All" &&
      member.area.trim().toLowerCase() !== criteria.area.trim().toLowerCase()
    ) {
      return false;
    }

    if (
      criteria.hostelCategory &&
      criteria.hostelCategory !== "ALL" &&
      category !== criteria.hostelCategory
    ) {
      return false;
    }

    if (q) {
      const memId = (member.membershipNumber ?? member.applicationRef).toLowerCase();
      const hit =
        member.ownerName.toLowerCase().includes(q) ||
        member.hostelName.toLowerCase().includes(q) ||
        member.area.toLowerCase().includes(q) ||
        member.district.toLowerCase().includes(q) ||
        member.phone.toLowerCase().includes(q) ||
        memId.includes(q);
      if (!hit) return false;
    }

    const applicableTypes = getRequiredLicenseTypes(category);

    if (criteria.licenseType && criteria.licenseType !== "ALL") {
      if (!applicableTypes.includes(criteria.licenseType)) {
        return false;
      }
      const st = computeLicenseEffectiveStatus(
        member.licenses?.[criteria.licenseType]
      );
      if (criteria.status && criteria.status !== "ALL") {
        return st === criteria.status;
      }
      return true;
    }

    if (criteria.status && criteria.status !== "ALL") {
      return applicableTypes.some(
        (type) =>
          computeLicenseEffectiveStatus(member.licenses?.[type]) ===
          criteria.status
      );
    }

    return true;
  });
}

export interface LicenseStatsSummary {
  totalMembers: number;
  totalLicenses: number;
  approvedLicenses: number;
  pendingFirstTimeApprovals: number;
  pendingRenewalApprovals: number;
  expiredLicenses: number;
  expiringWithin30Days: number;
  notUploadedLicenses: number;
  rejectedLicenses: number;
  byDistrict: {
    district: string;
    members: number;
    expired: number;
    expiringSoon: number;
    pending: number;
    notUploaded: number;
  }[];
  byArea: {
    area: string;
    members: number;
    expired: number;
    expiringSoon: number;
    pending: number;
    notUploaded: number;
  }[];
}

/**
 * Computes statewide or area-scoped dashboard license statistics and district/area breakdowns.
 */
export function computeMemberLicenseStats(
  members: MemberAccount[]
): LicenseStatsSummary {
  let totalLicenses = 0;
  let approvedLicenses = 0;
  let pendingFirstTimeApprovals = 0;
  let pendingRenewalApprovals = 0;
  let expiredLicenses = 0;
  let expiringWithin30Days = 0;
  let notUploadedLicenses = 0;
  let rejectedLicenses = 0;

  const districtMap = new Map<
    string,
    {
      district: string;
      members: number;
      expired: number;
      expiringSoon: number;
      pending: number;
      notUploaded: number;
    }
  >();
  const areaMap = new Map<
    string,
    {
      area: string;
      members: number;
      expired: number;
      expiringSoon: number;
      pending: number;
      notUploaded: number;
    }
  >();

  for (const member of members) {
    const category = inferHostelCategory(member);
    const required = getRequiredLicenseTypes(category);

    const dEntry = districtMap.get(member.district) ?? {
      district: member.district,
      members: 0,
      expired: 0,
      expiringSoon: 0,
      pending: 0,
      notUploaded: 0,
    };
    dEntry.members += 1;

    const aEntry = areaMap.get(member.area) ?? {
      area: member.area,
      members: 0,
      expired: 0,
      expiringSoon: 0,
      pending: 0,
      notUploaded: 0,
    };
    aEntry.members += 1;

    for (const type of required) {
      totalLicenses += 1;
      const eff = computeLicenseEffectiveStatus(member.licenses?.[type]);
      switch (eff) {
        case "APPROVED":
          approvedLicenses += 1;
          break;
        case "PENDING_APPROVAL":
          pendingFirstTimeApprovals += 1;
          dEntry.pending += 1;
          aEntry.pending += 1;
          break;
        case "PENDING_RENEWAL_APPROVAL":
          pendingRenewalApprovals += 1;
          dEntry.pending += 1;
          aEntry.pending += 1;
          break;
        case "EXPIRED":
          expiredLicenses += 1;
          dEntry.expired += 1;
          aEntry.expired += 1;
          break;
        case "EXPIRING_SOON":
          expiringWithin30Days += 1;
          dEntry.expiringSoon += 1;
          aEntry.expiringSoon += 1;
          break;
        case "NOT_UPLOADED":
          notUploadedLicenses += 1;
          dEntry.notUploaded += 1;
          aEntry.notUploaded += 1;
          break;
        case "REJECTED":
          rejectedLicenses += 1;
          break;
      }
    }

    districtMap.set(member.district, dEntry);
    areaMap.set(member.area, aEntry);
  }

  return {
    totalMembers: members.length,
    totalLicenses,
    approvedLicenses,
    pendingFirstTimeApprovals,
    pendingRenewalApprovals,
    expiredLicenses,
    expiringWithin30Days,
    notUploadedLicenses,
    rejectedLicenses,
    byDistrict: Array.from(districtMap.values()).sort((a, b) =>
      a.district.localeCompare(b.district)
    ),
    byArea: Array.from(areaMap.values()).sort((a, b) =>
      a.area.localeCompare(b.area)
    ),
  };
}

/**
 * Automatically builds non-duplicating 30-day expiry & expired license alerts
 * for both the Area Executive Admin and Super Admin.
 */
export function build30DayLicenseNotifications(
  members: MemberAccount[],
  areaAdmins: AreaAdminAssignment[],
  existingNotifications: MemberNotification[]
): MemberNotification[] {
  const existingIds = new Set(existingNotifications.map((n) => n.id));
  const today = new Date().toISOString().slice(0, 10);
  const generated: MemberNotification[] = [];

  for (const member of members) {
    const category = inferHostelCategory(member);
    const required = getRequiredLicenseTypes(category);
    const membershipId = member.membershipNumber ?? member.applicationRef;
    const matchingAreaExecs = areaAdmins.filter(
      (e) => e.active && isAreaCoveredByAdmin(member.area, e)
    );

    for (const type of required) {
      const lic = member.licenses?.[type];
      if (!lic || !lic.expiryDate) continue;
      const eff = computeLicenseEffectiveStatus(lic);
      if (eff !== "EXPIRING_SOON" && eff !== "EXPIRED") continue;

      const remaining = getDaysRemaining(lic.expiryDate) ?? 0;
      const licenseLabel = LICENSE_LABELS[type];
      const statusLabel = LICENSE_STATUS_LABELS[eff];
      const alertTitle = `License Expiry Alert – ${member.hostelName}`;
      const message =
        eff === "EXPIRED"
          ? `${licenseLabel} of ${member.hostelName} (${membershipId} • ${member.ownerName}) expired ${Math.abs(remaining)} day(s) ago on ${formatDisplayDate(lic.expiryDate)}. District: ${member.district}, Area: ${member.area}.`
          : `${licenseLabel} of ${member.hostelName} (${membershipId} • ${member.ownerName}) will expire in ${remaining} day(s) on ${formatDisplayDate(lic.expiryDate)}. District: ${member.district}, Area: ${member.area}.`;

      // 1. Personal Notification for Hostel Owner Member
      const memberNotifId = `notif-lic-${eff.toLowerCase()}-mem-${member.id}-${type}-${lic.expiryDate}`;
      if (!existingIds.has(memberNotifId)) {
        existingIds.add(memberNotifId);
        generated.push({
          id: memberNotifId,
          title:
            eff === "EXPIRED"
              ? `Action Required: ${licenseLabel} Expired`
              : `License Expiring Soon: ${licenseLabel}`,
          message:
            eff === "EXPIRED"
              ? `Your ${licenseLabel} for ${member.hostelName} expired ${Math.abs(remaining)} day(s) ago on ${formatDisplayDate(lic.expiryDate)}. Please upload a renewed license from Documents.`
              : `Your ${licenseLabel} for ${member.hostelName} will expire in ${remaining} day(s) on ${formatDisplayDate(lic.expiryDate)}. Please prepare for renewal.`,
          timestamp: eff === "EXPIRED" ? "Expired" : `${remaining}d remaining`,
          notificationDate: today,
          read: false,
          type: "warning",
          area: member.area,
          targetMemberId: member.id,
          targetRole: "MEMBER",
          category: "LICENCE_EXPIRY",
          licenseType: type,
          licenseExpiryDate: lic.expiryDate,
          remainingDays: remaining,
        });
      }

      // 2. Notification for All Active Area Executive Admins Covering This Area
      for (const areaExec of matchingAreaExecs) {
        const execNotifId = `notif-lic-${eff.toLowerCase()}-exec-${member.id}-${areaExec.id}-${type}-${lic.expiryDate}`;
        if (!existingIds.has(execNotifId)) {
          existingIds.add(execNotifId);
          generated.push({
            id: execNotifId,
            title: alertTitle,
            message,
            timestamp: eff === "EXPIRED" ? "Expired" : `${remaining}d remaining`,
            notificationDate: today,
            read: false,
            type: "warning",
            area: member.area,
            targetAdminId: areaExec.id,
            targetRole: "AREA_EXECUTIVE",
            category: "LICENCE_EXPIRY",
            licenseType: type,
            licenseExpiryDate: lic.expiryDate,
            remainingDays: remaining,
          });
        }
      }

      const superNotifId = `notif-lic-${eff.toLowerCase()}-super-${member.id}-${type}-${lic.expiryDate}`;
      if (!existingIds.has(superNotifId)) {
        existingIds.add(superNotifId);
        generated.push({
          id: superNotifId,
          title: `${alertTitle} [${statusLabel}]`,
          message,
          timestamp: eff === "EXPIRED" ? "Expired" : `${remaining}d remaining`,
          notificationDate: today,
          read: false,
          type: "warning",
          area: member.area,
          targetRole: "SUPER_ADMIN",
          category: "LICENCE_EXPIRY",
          licenseType: type,
          licenseExpiryDate: lic.expiryDate,
          remainingDays: remaining,
        });
      }
    }
  }

  return generated;
}

/**
 * Generates and downloads an Excel (.xlsx) report for the currently filtered member license records.
 */
export function exportLicensesToExcel(
  members: MemberAccount[],
  filenamePrefix: string
): { exportedCount: number; filename: string } {
  const today = new Date().toISOString().slice(0, 10);
  const filename = `${filenamePrefix}-${today}.xlsx`;

  const rows = members.map((member) => {
    const category = inferHostelCategory(member);
    const membershipId = member.membershipNumber ?? member.applicationRef;

    const readLicenseCols = (type: LicenseType) => {
      if (type === "SINGLE_WINDOW" && category === "MENS") {
        return {
          number: "Not Applicable",
          expiry: "Not Applicable",
          status: "Not Applicable",
        };
      }
      const lic = member.licenses?.[type];
      const eff = computeLicenseEffectiveStatus(lic);
      return {
        number: lic?.licenseNumber || "-",
        expiry: lic?.expiryDate || "-",
        status: LICENSE_STATUS_LABELS[eff],
      };
    };

    const fssai = readLicenseCols("FSSAI");
    const building = readLicenseCols("BUILDING_STABILITY");
    const fire = readLicenseCols("FIRE_SAFETY");
    const sanitary = readLicenseCols("SANITARY");
    const singleWindow = readLicenseCols("SINGLE_WINDOW");
    const overallStatus = LICENSE_STATUS_LABELS[computeOverallLicenseStatus(member)];

    return {
      "Membership ID": membershipId,
      "Centre Name": member.hostelName,
      "Owner Name": member.ownerName,
      "Hostel Category": category === "WOMENS" ? "Women's Hostel" : "Men's Hostel",
      "Phone Number": member.phone,
      District: member.district,
      Area: member.area,
      "FSSAI License Number": fssai.number,
      "FSSAI Expiry Date": fssai.expiry,
      "FSSAI Status": fssai.status,
      "Building Stability Certificate Number": building.number,
      "Building Stability Expiry Date": building.expiry,
      "Building Stability Status": building.status,
      "Fire & Safety Certificate Number": fire.number,
      "Fire & Safety Expiry Date": fire.expiry,
      "Fire & Safety Status": fire.status,
      "Sanitary Certificate Number": sanitary.number,
      "Sanitary Expiry Date": sanitary.expiry,
      "Sanitary Status": sanitary.status,
      "Single Window License Number": singleWindow.number,
      "Single Window Expiry Date": singleWindow.expiry,
      "Single Window Status": singleWindow.status,
      "Overall License Status": overallStatus,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "TNHOA License Report");
  XLSX.writeFile(workbook, filename);

  return { exportedCount: rows.length, filename };
}

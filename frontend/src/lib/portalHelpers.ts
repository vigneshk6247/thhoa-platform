import type {
  AreaAdminAssignment,
  AreaCredentialRecord,
  AreaRecord,
  HostelRecord,
  MeetingRecord,
  MemberAccount,
  MemberNotification,
  MembershipStatus,
} from "@/types/portal";

/**
 * Generates the next sequential member ID starting from TN001.
 */
export function generateNextMemberId(
  members: Pick<MemberAccount, "applicationRef" | "membershipNumber">[] = []
): string {
  let maxSerial = 0;
  for (const m of members) {
    for (const val of [m.applicationRef, m.membershipNumber]) {
      if (!val) continue;
      const match = /^TN(\d+)$/i.exec(val.trim());
      if (match) {
        const parsed = Number.parseInt(match[1], 10);
        if (Number.isFinite(parsed) && parsed > maxSerial) {
          maxSerial = parsed;
        }
      }
    }
  }
  return `TN${String(maxSerial + 1).padStart(3, "0")}`;
}

/**
 * Generates a dummy TNHOA membership ID starting from TN001.
 */
export function generateDummyMembershipNumber(district: string): string {
  void district;
  const serial = Math.floor(1 + Math.random() * 999);
  return `TN${String(serial).padStart(3, "0")}`;
}

/**
 * Computes a 1-year validity date formatted as YYYY-MM-DD.
 */
export function computeOneYearValidityDate(fromDate = new Date()): string {
  const nextYear = new Date(fromDate);
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  return nextYear.toISOString().slice(0, 10);
}

/**
 * Filters members strictly by assigned area string.
 */
export function filterMembersByArea(
  members: MemberAccount[],
  area: string
): MemberAccount[] {
  if (!area || area === "All Tamil Nadu") return members;
  const normalized = area.trim().toLowerCase();
  return members.filter(
    (m) => m.area.trim().toLowerCase() === normalized
  );
}

/**
 * Returns true if the member holds active/approved privileges.
 */
export function isMemberApproved(member: Pick<MemberAccount, "membershipStatus">): boolean {
  return (
    member.membershipStatus === "ACTIVE" ||
    member.membershipStatus === "APPROVED"
  );
}

/**
 * Generates a mock verification payload / URL for QR codes.
 */
export function generateMockQrData(
  member: MemberAccount,
  areaOverride?: Pick<
    AreaCredentialRecord,
    "certificateNumber" | "area" | "branchName"
  >
): string {
  const memNo =
    areaOverride?.certificateNumber ??
    member.membershipNumber ??
    member.applicationRef;
  const centre = areaOverride?.branchName ?? member.hostelName;
  const area = areaOverride?.area ?? member.area;
  return `https://tnhoa.in/verify?membership=${encodeURIComponent(memNo)}&centre=${encodeURIComponent(centre)}&area=${encodeURIComponent(area)}&status=${encodeURIComponent(member.membershipStatus)}`;
}

/**
 * Resolves a district name from area definitions or prefix ("Chennai – Thoraipakkam / OMR" -> "Chennai").
 */
export function resolveDistrictForArea(
  areaName: string,
  areas: AreaRecord[] = [],
  fallbackDistrict = "Tamil Nadu"
): string {
  const normalized = areaName.trim().toLowerCase();
  const matched = areas.find(
    (a) => a.name.trim().toLowerCase() === normalized
  );
  if (matched?.districtName) return matched.districtName;
  const dashSplit = areaName.split(/[–—-]/)[0]?.trim();
  return dashSplit || fallbackDistrict;
}

/**
 * Generates a readable area-scoped certificate number without replacing prior area IDs.
 */
export function buildAreaCertificateNumber(
  baseMembershipNo: string,
  areaName: string,
  areas: AreaRecord[] = [],
  sequenceIndex = 0
): string {
  const normalized = areaName.trim().toLowerCase();
  const matched = areas.find(
    (a) => a.name.trim().toLowerCase() === normalized
  );
  const code =
    matched?.code ||
    areaName
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase() ||
    "TN";
  const suffix = String.fromCharCode(65 + (sequenceIndex % 26));
  return `${baseMembershipNo}-${code}-${suffix}`;
}

/**
 * Builds distinct area-wise Certificates & ID Cards for an approved member.
 * Always keeps the primary registered area first and appends newly registered areas
 * chronologically so existing certificates are never overwritten or lost.
 */
export function buildAreaCredentialRecords(
  member: MemberAccount,
  memberHostels: HostelRecord[],
  areas: AreaRecord[] = []
): AreaCredentialRecord[] {
  const membershipNo = member.membershipNumber ?? member.applicationRef;
  const baseIssueDate = (
    member.approvedAt ??
    member.registrationDate ??
    new Date().toISOString()
  ).slice(0, 10);
  const validityDate = member.validityDate ?? "2027-12-08";

  // Sort branches chronologically (oldest first) so sequence/certificate ordering stays stable
  const sortedBranches = [...memberHostels].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  const areaBuckets = new Map<string, HostelRecord[]>();
  const primaryKey = member.area.trim().toLowerCase();

  for (const h of sortedBranches) {
    const key = h.area.trim().toLowerCase();
    const list = areaBuckets.get(key) ?? [];
    list.push(h);
    areaBuckets.set(key, list);
  }

  const credentials: AreaCredentialRecord[] = [];
  const primaryBranches = areaBuckets.get(primaryKey) ?? [];
  const primaryLead = primaryBranches[0];
  const primaryOtherNames = primaryBranches
    .slice(1)
    .map((b) => b.name);

  credentials.push({
    id: `cred-${member.id}-primary`,
    memberId: member.id,
    membershipNumber: membershipNo,
    certificateNumber:
      primaryLead?.certificateNumber ??
      buildAreaCertificateNumber(membershipNo, member.area, areas, 0),
    district:
      primaryLead?.district ??
      member.district ??
      resolveDistrictForArea(member.area, areas),
    area: primaryLead?.area ?? member.area,
    branchName: primaryLead?.name ?? member.hostelName,
    additionalBranchNames: primaryOtherNames,
    branchCount: Math.max(1, primaryBranches.length),
    issueDate:
      primaryLead?.registeredDate ??
      primaryLead?.createdAt.slice(0, 10) ??
      baseIssueDate,
    validityDate,
    approvalStatus: "APPROVED",
    isPrimaryArea: true,
    feePaid: member.amountPaid ?? 3000,
    paymentRef: member.paymentRef,
  });

  let extraIndex = 1;
  for (const [key, branches] of areaBuckets.entries()) {
    if (key === primaryKey || branches.length === 0) continue;
    const lead = branches[0];
    credentials.push({
      id: `cred-${member.id}-${key.replace(/[^a-z0-9]+/g, "-")}`,
      memberId: member.id,
      membershipNumber: membershipNo,
      certificateNumber:
        lead.certificateNumber ??
        buildAreaCertificateNumber(membershipNo, lead.area, areas, extraIndex),
      district:
        lead.district ?? resolveDistrictForArea(lead.area, areas, member.district),
      area: lead.area,
      branchName: lead.name,
      additionalBranchNames: branches.slice(1).map((b) => b.name),
      branchCount: branches.length,
      issueDate: lead.registeredDate ?? lead.createdAt.slice(0, 10),
      validityDate,
      approvalStatus: "ACTIVE",
      isPrimaryArea: false,
      feePaid: lead.feePaid,
      paymentRef: lead.paymentRef,
    });
    extraIndex += 1;
  }

  return credentials;
}

/**
 * Creates targeted mock notifications for a meeting lifecycle event.
 * Supports Area Executives-only vs All Members (including Area Executives).
 */
export function createMeetingNotificationsForArea(
  meeting: MeetingRecord,
  action: "CREATED" | "UPDATED" | "CANCELLED",
  approvedAreaMembers: MemberAccount[],
  areaExecutives: AreaAdminAssignment[] = [],
  allMembers: MemberAccount[] = []
): MemberNotification[] {
  const targetAudience = meeting.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES";
  const today = new Date().toISOString().slice(0, 10);
  const titlePrefix =
    action === "CREATED"
      ? "New Meeting Scheduled"
      : action === "UPDATED"
        ? "Meeting Schedule Updated"
        : "Meeting Cancelled";

  const message =
    action === "CREATED"
      ? `${meeting.title} scheduled on ${meeting.date} (${meeting.time}) at ${meeting.venue}.`
      : action === "UPDATED"
        ? `Updated details for "${meeting.title}" on ${meeting.date} (${meeting.time}) at ${meeting.venue}.`
        : `"${meeting.title}" scheduled for ${meeting.date} in ${meeting.area} has been cancelled.`;

  const isAreaWide = !meeting.area || meeting.area === "All Tamil Nadu";
  const targetExecutives = areaExecutives.filter(
    (exec) =>
      exec.active &&
      (isAreaWide ||
        exec.assignedArea.trim().toLowerCase() ===
          meeting.area.trim().toLowerCase())
  );

  const notifications: MemberNotification[] = [];
  const notifiedMemberIds = new Set<string>();

  if (targetAudience === "ONLY_AREA_EXECUTIVES") {
    for (const exec of targetExecutives) {
      const matchedMember = allMembers.find(
        (m) => m.email.trim().toLowerCase() === exec.email.trim().toLowerCase()
      );
      if (matchedMember) {
        notifiedMemberIds.add(matchedMember.id);
      }
      notifications.push({
        id: `notif-${meeting.id}-exec-${exec.id}-${Date.now()}`,
        title: `[Area Executives Only] ${titlePrefix}: ${meeting.title}`,
        message,
        timestamp: "Just now",
        notificationDate: today,
        read: false,
        type: action === "CANCELLED" ? "warning" : "info",
        area: exec.assignedArea,
        meetingId: meeting.id,
        meetingTitle: meeting.title,
        meetingDescription: meeting.description,
        meetingDate: meeting.date,
        meetingTime: meeting.time,
        meetingVenue: `${meeting.venue}, ${meeting.address}`,
        targetAdminId: exec.id,
        targetMemberId: matchedMember?.id,
        targetAudience,
      });
    }

    if (notifications.length === 0) {
      notifications.push({
        id: `notif-${meeting.id}-exec-fallback-${Date.now()}`,
        title: `[Area Executives Only] ${titlePrefix}: ${meeting.title}`,
        message,
        timestamp: "Just now",
        notificationDate: today,
        read: false,
        type: action === "CANCELLED" ? "warning" : "info",
        area: meeting.area,
        meetingId: meeting.id,
        meetingTitle: meeting.title,
        meetingDescription: meeting.description,
        meetingDate: meeting.date,
        meetingTime: meeting.time,
        meetingVenue: `${meeting.venue}, ${meeting.address}`,
        targetAudience,
      });
    }

    return notifications;
  }

  for (const member of approvedAreaMembers) {
    notifiedMemberIds.add(member.id);
    notifications.push({
      id: `notif-${meeting.id}-${member.id}-${Date.now()}`,
      title: `${titlePrefix}: ${meeting.title}`,
      message,
      timestamp: "Just now",
      notificationDate: today,
      read: false,
      type: action === "CANCELLED" ? "warning" : "info",
      area: meeting.area,
      meetingId: meeting.id,
      meetingTitle: meeting.title,
      meetingDescription: meeting.description,
      meetingDate: meeting.date,
      meetingTime: meeting.time,
      meetingVenue: `${meeting.venue}, ${meeting.address}`,
      targetMemberId: member.id,
      targetAudience,
    });
  }

  for (const exec of targetExecutives) {
    const matchedMember = allMembers.find(
      (m) => m.email.trim().toLowerCase() === exec.email.trim().toLowerCase()
    );
    if (matchedMember && notifiedMemberIds.has(matchedMember.id)) {
      continue;
    }
    notifications.push({
      id: `notif-${meeting.id}-exec-${exec.id}-${Date.now()}`,
      title: `${titlePrefix}: ${meeting.title}`,
      message,
      timestamp: "Just now",
      notificationDate: today,
      read: false,
      type: action === "CANCELLED" ? "warning" : "info",
      area: exec.assignedArea,
      meetingId: meeting.id,
      meetingTitle: meeting.title,
      meetingDescription: meeting.description,
      meetingDate: meeting.date,
      meetingTime: meeting.time,
      meetingVenue: `${meeting.venue}, ${meeting.address}`,
      targetAdminId: exec.id,
      targetAudience,
    });
  }

  return notifications;
}

/**
 * Returns updated membership fields for approval/rejection/suspension transitions.
 */
export function updateMembershipStatusRecord(
  member: MemberAccount,
  nextStatus: MembershipStatus,
  rejectionReason?: string
): MemberAccount {
  const nowIso = new Date().toISOString();

  if (nextStatus === "ACTIVE" || nextStatus === "APPROVED") {
    return {
      ...member,
      applicationStatus: "APPROVED",
      membershipStatus: "ACTIVE",
      membershipNumber: member.membershipNumber ?? member.applicationRef,
      approvedAt: member.approvedAt ?? nowIso,
      validityDate: member.validityDate ?? computeOneYearValidityDate(),
      rejectionReason: undefined,
    };
  }

  if (nextStatus === "REJECTED") {
    return {
      ...member,
      applicationStatus: "REJECTED",
      membershipStatus: "REJECTED",
      rejectionReason:
        rejectionReason?.trim() ||
        "Documentation requires verification and resubmission.",
    };
  }

  if (nextStatus === "SUSPENDED") {
    return {
      ...member,
      membershipStatus: "SUSPENDED",
    };
  }

  return {
    ...member,
    membershipStatus: nextStatus,
  };
}

/**
 * Returns true if the given YYYY-MM-DD licence expiry date is today or in the past.
 */
export function isLicenceExpired(expiryDate?: string): boolean {
  if (!expiryDate) return false;
  const today = new Date().toISOString().slice(0, 10);
  return expiryDate <= today;
}

/**
 * Generates non-duplicating expiry warning notifications for:
 * 1) the hostel owner member,
 * 2) the Area Executive Admin of that member's area, and
 * 3) Super Admin.
 */
export function buildLicenceExpiryNotifications(
  members: MemberAccount[],
  areaAdmins: AreaAdminAssignment[],
  existingNotifications: MemberNotification[]
): MemberNotification[] {
  const existingIds = new Set(existingNotifications.map((n) => n.id));
  const today = new Date().toISOString().slice(0, 10);
  const generated: MemberNotification[] = [];

  for (const member of members) {
    const licence = member.documents?.hostelLicence;
    if (!licence?.expiryDate || !isLicenceExpired(licence.expiryDate)) {
      continue;
    }

    const expDate = licence.expiryDate;
    const memberNotifId = `notif-licence-exp-member-${member.id}-${expDate}`;
    if (!existingIds.has(memberNotifId)) {
      existingIds.add(memberNotifId);
      generated.push({
        id: memberNotifId,
        title: "Hostel Licence Expired — Please Update",
        message: `Please update your hostel license (${licence.fileName}) — it expired on ${expDate}. Go to Documents to upload your renewed licence.`,
        timestamp: "Action Required",
        notificationDate: today,
        read: false,
        type: "warning",
        area: member.area,
        targetMemberId: member.id,
        targetRole: "MEMBER",
        category: "LICENCE_EXPIRY",
      });
    }

    const areaExec = areaAdmins.find(
      (e) =>
        e.active &&
        e.assignedArea.trim().toLowerCase() ===
          member.area.trim().toLowerCase()
    );
    if (areaExec) {
      const execNotifId = `notif-licence-exp-exec-${member.id}-${expDate}`;
      if (!existingIds.has(execNotifId)) {
        existingIds.add(execNotifId);
        generated.push({
          id: execNotifId,
          title: `Expired Hostel Licence: ${member.ownerName} (${member.applicationRef})`,
          message: `${member.ownerName} (${member.hostelName}, ${member.area}) hostel license expired on ${expDate}. Please advise member to update their hostel license.`,
          timestamp: "Action Required",
          notificationDate: today,
          read: false,
          type: "warning",
          area: member.area,
          targetAdminId: areaExec.id,
          targetRole: "AREA_EXECUTIVE",
          category: "LICENCE_EXPIRY",
        });
      }
    }

    const superNotifId = `notif-licence-exp-super-${member.id}-${expDate}`;
    if (!existingIds.has(superNotifId)) {
      existingIds.add(superNotifId);
      generated.push({
        id: superNotifId,
        title: `Expired Hostel Licence: ${member.ownerName} (${member.applicationRef})`,
        message: `${member.ownerName} (${member.hostelName} • ${member.area}) hostel license expired on ${expDate}. Renewal update required.`,
        timestamp: "Action Required",
        notificationDate: today,
        read: false,
        type: "warning",
        area: member.area,
        targetRole: "SUPER_ADMIN",
        category: "LICENCE_EXPIRY",
      });
    }
  }

  return generated;
}

/**
 * Generates non-duplicating registration notifications for BOTH Super Admin
 * (all districts & areas) and the matching Area Executive Admin (area-scoped).
 */
export function createRegistrationNotifications(
  member: MemberAccount,
  areaAdmins: AreaAdminAssignment[],
  existingNotifications: MemberNotification[]
): MemberNotification[] {
  const existingIds = new Set(existingNotifications.map((n) => n.id));
  const today = new Date().toISOString().slice(0, 10);
  const membershipId = member.membershipNumber ?? member.applicationRef;
  const isWomens =
    member.hostelCategory === "WOMENS" ||
    (!member.hostelCategory &&
      /women|ladies|girls|female/i.test(member.hostelName));
  const hostelCategory: "MENS" | "WOMENS" = isWomens ? "WOMENS" : "MENS";
  const categoryLabel = isWomens ? "Women's Hostel" : "Men's Hostel";

  const basePayload = {
    timestamp: "Just now",
    notificationDate: today,
    read: false,
    type: "info" as const,
    area: member.area,
    category: "REGISTRATION" as const,
    memberId: member.id,
    memberName: member.ownerName,
    memberPhoto: member.ownerPhoto || "/images/user-icon.webp",
    hostelName: member.hostelName,
    membershipId,
    memberPhone: member.phone,
    memberEmail: member.email,
    hostelCategory,
    district: member.district,
    registrationDate: member.registrationDate,
    membershipStatus: member.membershipStatus,
  };

  const created: MemberNotification[] = [];

  const superId = `notif-reg-super-${member.id}`;
  if (!existingIds.has(superId)) {
    created.push({
      ...basePayload,
      id: superId,
      title: `New Member Registered — ${member.ownerName} (${member.hostelName})`,
      message: `${member.ownerName} registered ${member.hostelName} (${categoryLabel}) in ${member.district} — ${member.area}. Ref: ${membershipId}.`,
      targetRole: "SUPER_ADMIN",
    });
  }

  const areaExec = areaAdmins.find(
    (e) =>
      e.active &&
      e.assignedArea.trim().toLowerCase() === member.area.trim().toLowerCase()
  );
  if (areaExec) {
    const execId = `notif-reg-exec-${member.id}-${areaExec.id}`;
    if (!existingIds.has(execId)) {
      created.push({
        ...basePayload,
        id: execId,
        title: `New Area Member Registered — ${member.ownerName}`,
        message: `${member.ownerName} registered ${member.hostelName} (${categoryLabel}) in your assigned area (${member.area}). Ref: ${membershipId}.`,
        targetAdminId: areaExec.id,
        targetRole: "AREA_EXECUTIVE",
      });
    }
  }

  return created;
}

/**
 * Strictly filters notifications visible to Super Admin vs a specific Area Executive Admin.
 */
export function getScopedAdminNotifications(
  notifications: MemberNotification[],
  admin: { id: string; role: "SUPER_ADMIN" | "AREA_ADMIN"; assignedArea: string } | null
): MemberNotification[] {
  if (!admin) return [];
  if (admin.role === "SUPER_ADMIN") {
    return notifications.filter(
      (n) => n.targetRole !== "MEMBER" && n.targetRole !== "AREA_EXECUTIVE"
    );
  }
  const normalizedArea = admin.assignedArea.trim().toLowerCase();
  return notifications.filter((n) => {
    if (n.targetRole === "MEMBER" || n.targetRole === "SUPER_ADMIN") {
      return false;
    }
    if (n.category === "REGISTRATION") {
      return (
        n.targetAdminId === admin.id ||
        (n.area ?? "").trim().toLowerCase() === normalizedArea
      );
    }
    return (
      (n.area ?? "").trim().toLowerCase() === normalizedArea ||
      n.targetAdminId === admin.id ||
      n.area === "All Tamil Nadu"
    );
  });
}

import type {
  AdminRole,
  AdminUser,
  AreaAdminAssignment,
  AreaCredentialRecord,
  AreaRecord,
  HostelRecord,
  MeetingRecord,
  MemberAccount,
  MemberAssociationRole,
  MemberNotification,
  MembershipStatus,
} from "@/types/portal";

const displayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Computes a 1-year validity date formatted as YYYY-MM-DD.
 */
export function computeOneYearValidityDate(fromDate = new Date()): string {
  const nextYear = new Date(fromDate);
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  return nextYear.toISOString().slice(0, 10);
}

export function formatDisplayDate(value?: string | null): string {
  if (!value) return "";
  const datePart = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const date = datePart
    ? new Date(Date.UTC(Number(datePart[1]), Number(datePart[2]) - 1, Number(datePart[3])))
    : new Date(value);
  if (
    datePart &&
    (date.getUTCFullYear() !== Number(datePart[1]) ||
      date.getUTCMonth() !== Number(datePart[2]) - 1 ||
      date.getUTCDate() !== Number(datePart[3]))
  ) {
    return "";
  }
  if (!Number.isFinite(date.getTime())) return "";
  return displayDateFormatter.format(date);
}

export function getMembershipValidityLabel(
  tier?: MemberAccount["subscriptionTier"],
  validityDate?: string,
  role?: MemberAccount["role"]
): string {
  if (role === "AREA_ADMIN") return "Lifetime Membership";
  if (tier === "ELITE_LIFETIME") return "Lifetime • No expiry";
  const formattedDate = formatDisplayDate(validityDate);
  return formattedDate ? `Valid until ${formattedDate}` : "Annual membership";
}

export function getMembershipPlanLabel(
  tier?: MemberAccount["subscriptionTier"]
): string {
  return tier === "ELITE_LIFETIME"
    ? "Elite Lifetime Plan"
    : "Ordinary Annual Year Plan";
}

export function normalizeAreaKey(areaName: string): string {
  return areaName
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ");
}

export function meetingMatchesMemberAreas(
  meeting: Pick<MeetingRecord, "area" | "areas">,
  memberAreas: string[]
): boolean {
  const meetingAreas = meeting.areas?.length ? meeting.areas : [meeting.area];
  const statewide = normalizeAreaKey("All Tamil Nadu");
  if (meetingAreas.some((area) => normalizeAreaKey(area) === statewide)) {
    return true;
  }
  const memberAreaKeys = new Set(
    memberAreas.filter(Boolean).map(normalizeAreaKey)
  );
  return meetingAreas.some((area) => memberAreaKeys.has(normalizeAreaKey(area)));
}

export interface MeetingListFilters {
  status: MeetingRecord["status"] | "ALL";
  district: string;
  area: string;
  fromDate: string;
  toDate: string;
  search: string;
  audience: NonNullable<MeetingRecord["targetAudience"]> | "ALL";
}

export const DEFAULT_MEETING_LIST_FILTERS: MeetingListFilters = {
  status: "ALL",
  district: "ALL",
  area: "ALL",
  fromDate: "",
  toDate: "",
  search: "",
  audience: "ALL",
};

export function filterMeetingsByFilters(
  meetings: MeetingRecord[],
  filters: MeetingListFilters
): MeetingRecord[] {
  const search = normalizeAreaKey(filters.search);
  return meetings.filter((meeting) => {
    if (filters.status !== "ALL" && meeting.status !== filters.status) {
      return false;
    }
    if (
      filters.district !== "ALL" &&
      normalizeAreaKey(meeting.district) !== normalizeAreaKey(filters.district)
    ) {
      return false;
    }
    const areas = meeting.areas?.length ? meeting.areas : [meeting.area];
    if (
      filters.area !== "ALL" &&
      !areas.some((area) => normalizeAreaKey(area) === normalizeAreaKey(filters.area))
    ) {
      return false;
    }
    if (filters.fromDate && meeting.date < filters.fromDate) return false;
    if (filters.toDate && meeting.date > filters.toDate) return false;
    if (
      filters.audience !== "ALL" &&
      (meeting.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES") !== filters.audience
    ) {
      return false;
    }
    return (
      !search ||
      normalizeAreaKey(`${meeting.title} ${meeting.venue}`).includes(search)
    );
  });
}

export function getUniqueAreaRecords(areas: AreaRecord[]): AreaRecord[] {
  const unique = new Map<string, AreaRecord>();
  for (const area of areas) {
    if (area.active === false) continue;
    const key = normalizeAreaKey(area.name);
    if (key && key !== normalizeAreaKey("All Tamil Nadu") && !unique.has(key)) {
      unique.set(key, area);
    }
  }
  return [...unique.values()];
}

/**
 * Returns the deduplicated list of assigned areas for an AdminUser or AreaAdminAssignment.
 */
export function getAdminAssignedAreas(
  target?: { assignedArea?: string; assignedAreas?: string[] } | null
): string[] {
  if (!target) return [];
  const rawList = [
    ...(target.assignedAreas ?? []),
    ...(target.assignedArea ? [target.assignedArea] : []),
  ];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const area of rawList) {
    const trimmed = area.trim();
    if (!trimmed) continue;
    const key = normalizeAreaKey(trimmed);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/**
 * Formats an admin's assigned areas cleanly as a readable label.
 */
export function formatAdminAssignedAreas(
  target?: { assignedArea?: string; assignedAreas?: string[] } | null
): string {
  const list = getAdminAssignedAreas(target);
  return list.length > 0 ? list.join(", ") : "Unassigned";
}

/**
 * Returns true if the given area matches any area assigned to the Area Admin (or All Tamil Nadu).
 */
export function isAreaCoveredByAdmin(
  targetArea: string,
  admin?: { assignedArea?: string; assignedAreas?: string[] } | null
): boolean {
  if (!targetArea) return false;
  if (targetArea === "All Tamil Nadu") return true;
  const targetKey = normalizeAreaKey(targetArea);
  return getAdminAssignedAreas(admin).some(
    (a) => normalizeAreaKey(a) === targetKey
  );
}

/**
 * Filters members belonging (via primary area or branch hostels) to ANY of the given areas.
 */
export function filterMembersByAreas(
  members: MemberAccount[],
  areasList: string[],
  hostels?: HostelRecord[]
): MemberAccount[] {
  if (areasList.length === 0) return [];
  if (areasList.includes("All Tamil Nadu")) return members;
  const keySet = new Set(areasList.map(normalizeAreaKey));
  return members.filter((m) => {
    if (keySet.has(normalizeAreaKey(m.area))) return true;
    if (!hostels?.length) return false;
    return hostels.some(
      (h) =>
        h.ownerId === (m.backendUserId ?? m.id) &&
        keySet.has(normalizeAreaKey(h.area))
    );
  });
}

/**
 * Resolves the linked MemberAccount for a signed-in Admin / Area Executive Admin.
 */
export function resolveLinkedMemberForAdmin(
  admin: Pick<import("@/types/portal").AdminUser, "id" | "email"> | null,
  areaAdmins: AreaAdminAssignment[],
  members: MemberAccount[]
): MemberAccount | null {
  if (!admin) return null;
  const normEmail = admin.email.trim().toLowerCase();
  const assignment = areaAdmins.find(
    (e) =>
      e.id === admin.id ||
      e.email.trim().toLowerCase() === normEmail
  );
  return (
    members.find(
      (m) =>
        (assignment?.memberId && m.id === assignment.memberId) ||
        m.email.trim().toLowerCase() === normEmail
    ) ?? null
  );
}

/**
 * Returns true if the user is eligible for the TNHOA Elite Lifetime Subscription
 * (Super Admin, Admins, active Area Executive Admins, or promoted members).
 */
export function isLifetimeSubscriptionEligible(params: {
  adminRole?: AdminRole | null;
  member?: Pick<MemberAccount, "id" | "email" | "role"> | null;
  areaAdmins?: AreaAdminAssignment[];
}): boolean {
  if (
    params.adminRole === "SUPER_ADMIN" ||
    params.adminRole === "ADMIN" ||
    params.adminRole === "AREA_ADMIN"
  ) {
    return true;
  }
  if (params.member) {
    return (
      resolveMemberAssociationRole(params.member, params.areaAdmins ?? []) ===
      "AREA_ADMIN"
    );
  }
  return false;
}

/**
 * Filters members strictly by assigned area string (and optional branch hostels).
 */
export function filterMembersByArea(
  members: MemberAccount[],
  area: string,
  hostels?: HostelRecord[]
): MemberAccount[] {
  if (!area || area === "All Tamil Nadu") return members;
  const normalized = normalizeAreaKey(area);
  return members.filter((m) => {
    if (normalizeAreaKey(m.area) === normalized) return true;
    if (!hostels?.length) return false;
    return hostels.some(
      (h) =>
        h.ownerId === (m.backendUserId ?? m.id) &&
        normalizeAreaKey(h.area) === normalized
    );
  });
}

/**
 * Returns ALL hostels owned by a member (primary registration + all added branches),
 * ensuring primary registration hostel details are never omitted.
 */
export function getMemberAllHostels(
  member: MemberAccount,
  hostels: HostelRecord[]
): HostelRecord[] {
  const ownerId = member.backendUserId ?? member.id;
  const owned = hostels.filter((h) => h.ownerId === ownerId);
  const norm = (s: string) => s.trim().toLowerCase();
  const hasPrimary = owned.some(
    (h) =>
      h.isPrimaryBranch ||
      h.id === `hst-${ownerId}` ||
      (norm(h.name) === norm(member.hostelName) &&
        normalizeAreaKey(h.area) === normalizeAreaKey(member.area))
  );
  if (hasPrimary) {
    return [...owned].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  const baseDate = member.approvedAt ?? member.submittedAt ?? member.registrationDate;
  const nameBoardPreview = member.documents?.nameBoardPhoto?.previewUrl;
  const primaryRecord: HostelRecord = {
    id: `primary-${member.id}`,
    ownerId,
    name: member.hostelName,
    bedCapacity: member.bedCapacity,
    district: member.district,
    area: member.area,
    address: member.address,
    pinCode: member.pinCode,
    contactNumber: member.phone,
    additionalInfo: "Primary Registered Hostel",
    nameBoardPhotoUrl: nameBoardPreview,
    photos: nameBoardPreview
      ? [
          {
            id: `primary-photo-${member.id}-board`,
            label: "Hostel Name Board",
            fileName:
              member.documents?.nameBoardPhoto?.fileName ?? "name-board.jpg",
            mimeType: member.documents?.nameBoardPhoto?.mimeType ?? "image/jpeg",
            fileKey: member.documents?.nameBoardPhoto?.fileKey,
            previewUrl: nameBoardPreview,
            uploadedAt:
              member.documents?.nameBoardPhoto?.uploadedAt ?? baseDate,
          },
        ]
      : undefined,
    registrationStatus: isMemberApproved(member)
      ? "APPROVED"
      : "PENDING_VERIFICATION",
    registeredDate: member.registrationDate,
    isPrimaryBranch: true,
    createdAt: baseDate,
    updatedAt: baseDate,
  };
  return [
    primaryRecord,
    ...[...owned].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  ];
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
 * Resolves a member's current association role ("MEMBER" | "AREA_ADMIN")
 * from live Area Executive assignments so promotions/demotions reflect immediately
 * across the unified Member ID card without re-issuing a card.
 */
export function resolveMemberAssociationRole(
  member: Pick<MemberAccount, "id" | "email" | "role"> &
    Partial<Pick<MemberAccount, "backendUserId" | "memberIdNumber">>,
  areaAdmins: AreaAdminAssignment[] = []
): MemberAssociationRole {
  if (member.role === "AREA_ADMIN") return "AREA_ADMIN";
  const normalizedEmail = member.email.trim().toLowerCase();
  const memberIds = new Set(
    [member.id, member.backendUserId, member.memberIdNumber].filter(
      (id): id is string => Boolean(id)
    )
  );
  const activeAssignment = areaAdmins.find(
    (exec) =>
      exec.active &&
      ((exec.memberId && memberIds.has(exec.memberId)) ||
        exec.email.trim().toLowerCase() === normalizedEmail)
  );
  if (activeAssignment) return "AREA_ADMIN";
  return "MEMBER";
}

export function formatMemberAssociationRole(
  role: MemberAssociationRole,
  customRoleLabel?: string
): string {
  if (role === "MEMBER" && customRoleLabel?.trim()) return customRoleLabel.trim();
  return role === "AREA_ADMIN" ? "Area Admin" : "Member";
}

/**
 * Generates common verification QR payload for a member's or admin's unified ID card.
 */
export function generateCommonIdCardQrData(
  member: MemberAccount,
  role: MemberAssociationRole
): string {
  const memNo = member.membershipNumber ?? member.applicationRef;
  const memberId = member.memberIdNumber ?? memNo;
  const roleLabel = formatMemberAssociationRole(role, member.customRoleLabel);
  return `https://tnhoa.in/verify?id=${encodeURIComponent(memNo)}&memberId=${encodeURIComponent(memberId)}&name=${encodeURIComponent(member.ownerName)}&role=${encodeURIComponent(roleLabel)}&phone=${encodeURIComponent(member.phone)}&status=${encodeURIComponent(member.membershipStatus)}`;
}

/**
 * Generates a mock verification payload / URL for QR codes (area certificates).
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
  const validityDate =
    member.role === "AREA_ADMIN"
      ? "Lifetime Membership"
      : member.subscriptionTier === "ELITE_LIFETIME"
      ? "Lifetime"
      : member.validityDate ?? "Annual";

  // Sort branches chronologically (oldest first) so sequence/certificate ordering stays stable
  const sortedBranches = [...memberHostels].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  const areaBuckets = new Map<string, HostelRecord[]>();
  const primaryKey = normalizeAreaKey(member.area);

  for (const h of sortedBranches) {
    const key = normalizeAreaKey(h.area);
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
    feePaid: primaryLead?.feePaid ?? member.amountPaid ?? 0,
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
 * Creates deduplicated notifications for a meeting lifecycle event.
 * - Sends at most ONE notification per recipient (no cross-role duplicates).
 * - Sends ONE confirmation notification specifically to the meeting creator.
 * - Ensures Admin roles (President, Secretary, Vice President, Joint Secretary, Super Admin)
 *   and respective Area Admins receive exactly 1 notification each when in scope.
 */
export function createMeetingNotificationsForArea(
  meeting: MeetingRecord,
  action: "CREATED" | "UPDATED" | "CANCELLED",
  approvedAreaMembers: MemberAccount[],
  areaExecutives: AreaAdminAssignment[] = [],
  allMembers: MemberAccount[] = [],
  officialAdmins: Pick<
    import("@/types/portal").AdminUser,
    "id" | "name" | "role" | "designation"
  >[] = [],
  creator?: { id?: string; role: AdminRole | "HOSTEL_OWNER"; name: string }
): MemberNotification[] {
  void allMembers;
  const targetAudience = meeting.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES";
  const today = new Date().toISOString().slice(0, 10);
  const stamp = action === "CREATED" ? "created" : `${action.toLowerCase()}-${Date.now()}`;
  const titlePrefix =
    action === "CREATED"
      ? "New Meeting Scheduled"
      : action === "UPDATED"
        ? "Meeting Schedule Updated"
        : "Meeting Cancelled";

  const message =
    action === "CREATED"
      ? `${meeting.title} scheduled on ${meeting.date} (${meeting.time}) at ${meeting.venue} (${meeting.area}).`
      : action === "UPDATED"
        ? `Updated details for "${meeting.title}" on ${meeting.date} (${meeting.time}) at ${meeting.venue} (${meeting.area}).`
        : `"${meeting.title}" scheduled for ${meeting.date} in ${meeting.area} has been cancelled.`;

  const isAreaWide = !meeting.area || meeting.area === "All Tamil Nadu";
  const targetExecutives = areaExecutives.filter(
    (exec) => exec.active && (isAreaWide || isAreaCoveredByAdmin(meeting.area, exec))
  );

  const notifications: MemberNotification[] = [];
  const notifiedMemberIds = new Set<string>();
  const notifiedAdminIds = new Set<string>();

  const baseMeetingFields = {
    timestamp: "Just now",
    notificationDate: today,
    read: false,
    type: (action === "CANCELLED" ? "warning" : "info") as "info" | "warning",
    meetingId: meeting.id,
    meetingTitle: meeting.title,
    meetingDescription: meeting.description,
    meetingDate: meeting.date,
    meetingTime: meeting.time,
    meetingVenue: `${meeting.venue}, ${meeting.address}`,
    targetAudience,
    category: "MEETING" as const,
  };

  // 1. Creator confirmation notification (exactly 1 notification for the scheduler)
  if (action === "CREATED" && creator?.id) {
    notifiedAdminIds.add(creator.id);
    const creatorTargetRole =
      creator.role === "AREA_ADMIN"
        ? ("AREA_EXECUTIVE" as const)
        : creator.role === "SUPER_ADMIN"
          ? ("SUPER_ADMIN" as const)
          : ("ADMIN" as const);
    notifications.push({
      ...baseMeetingFields,
      id: `notif-${meeting.id}-${stamp}-creator-${creator.id}`,
      title: `Meeting Scheduled (Confirmation): ${meeting.title}`,
      message: `Your meeting "${meeting.title}" (${meeting.area}) is scheduled on ${meeting.date} (${meeting.time}) at ${meeting.venue}. Notifications dispatched to intended recipients.`,
      type: "info",
      area: meeting.area,
      targetAdminId: creator.id,
      targetRole: creatorTargetRole,
    });
  }

  // 2. Official Statewide Admins (President, Secretary, Treasurer, VPs, Joint Secretaries)
  for (const official of officialAdmins) {
    if (notifiedAdminIds.has(official.id)) continue;
    notifiedAdminIds.add(official.id);
    notifications.push({
      ...baseMeetingFields,
      id: `notif-${meeting.id}-${stamp}-admin-${official.id}`,
      title:
        targetAudience === "ONLY_AREA_EXECUTIVES"
          ? `[Area Executives Only] ${titlePrefix}: ${meeting.title}`
          : `${titlePrefix}: ${meeting.title} (${meeting.area})`,
      message,
      area: meeting.area,
      targetAdminId: official.id,
      targetRole: official.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN",
    });
  }

  // 3. Matching Area Executive Admins (each gets exactly 1 notification; skipped if creator already confirmed)
  for (const exec of targetExecutives) {
    if (notifiedAdminIds.has(exec.id)) continue;
    notifiedAdminIds.add(exec.id);
    notifications.push({
      ...baseMeetingFields,
      id: `notif-${meeting.id}-${stamp}-exec-${exec.id}`,
      title:
        targetAudience === "ONLY_AREA_EXECUTIVES"
          ? `[Area Executives Only] ${titlePrefix}: ${meeting.title}`
          : `${titlePrefix}: ${meeting.title}`,
      message,
      area: exec.assignedArea,
      targetAdminId: exec.id,
      targetRole: "AREA_EXECUTIVE",
    });
  }

  // 4. Approved Members (1 notification per member; skipped when meeting is Area Executives only)
  if (targetAudience !== "ONLY_AREA_EXECUTIVES") {
    for (const member of approvedAreaMembers) {
      if (notifiedMemberIds.has(member.id)) continue;
      notifiedMemberIds.add(member.id);
      notifications.push({
        ...baseMeetingFields,
        id: `notif-${meeting.id}-${stamp}-mem-${member.id}`,
        title: `${titlePrefix}: ${meeting.title}`,
        message,
        area: meeting.area,
        targetMemberId: member.id,
        targetRole: "MEMBER",
      });
    }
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

    const matchingExecs = areaAdmins.filter(
      (e) => e.active && isAreaCoveredByAdmin(member.area, e)
    );
    for (const areaExec of matchingExecs) {
      const execNotifId = `notif-licence-exp-exec-${member.id}-${areaExec.id}-${expDate}`;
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

  const matchingExecs = areaAdmins.filter(
    (e) => e.active && isAreaCoveredByAdmin(member.area, e)
  );
  for (const areaExec of matchingExecs) {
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
 * Strictly filters notifications visible to Super Admin, Statewide Admins
 * (President, Secretary, VPs, JSs), and Area Executive Admins without duplicates
 * or cross-role leakage.
 */
export function getScopedAdminNotifications(
  notifications: MemberNotification[],
  admin: {
    id: string;
    role: AdminRole;
    assignedArea: string;
    assignedAreas?: string[];
  } | null
): MemberNotification[] {
  if (!admin) return [];
  const seenIds = new Set<string>();

  return notifications.filter((n) => {
    if (seenIds.has(n.id)) return false;

    // Never show member-scoped notifications inside admin notification inboxes
    if (n.targetRole === "MEMBER") return false;
    if (n.targetMemberId && !n.targetAdminId) return false;

    // If explicitly targeted at a specific admin account, ONLY that admin sees it
    if (n.targetAdminId) {
      const match = n.targetAdminId === admin.id;
      if (match) seenIds.add(n.id);
      return match;
    }

    // Shared statewide notifications (registrations, expiry alerts, hostel updates)
    if (admin.role === "SUPER_ADMIN" || admin.role === "ADMIN") {
      const match = n.targetRole === "SUPER_ADMIN" || n.targetRole === "ADMIN";
      if (match) seenIds.add(n.id);
      return match;
    }

    // Area Executive Admin shared broadcasts for any of their assigned areas
    if (n.targetRole === "SUPER_ADMIN" || n.targetRole === "ADMIN") {
      return false;
    }

    const nArea = (n.area ?? "").trim();
    const areaMatches =
      isAreaCoveredByAdmin(nArea, admin) &&
      (nArea !== "All Tamil Nadu" || n.category !== "REGISTRATION");

    if (areaMatches) {
      seenIds.add(n.id);
    }
    return areaMatches;
  });
}

/**
 * Strictly filters personal notifications visible to a hostel owner member
 * without leaking admin-only or cross-member notifications.
 */
export function getScopedMemberNotifications(
  notifications: MemberNotification[],
  member: Pick<MemberAccount, "id" | "area" | "backendUserId"> | null,
  assignedAreaExec?: Pick<AreaAdminAssignment, "id" | "assignedArea">
): MemberNotification[] {
  if (!member) return [];
  const seenIds = new Set<string>();
  const memberAreaKey = normalizeAreaKey(member.area ?? "");
  const memberUserId = member.backendUserId ?? member.id;

  return notifications.filter((n) => {
    if (seenIds.has(n.id)) return false;

    if (
      n.targetRole === "AREA_EXECUTIVE" ||
      n.targetRole === "SUPER_ADMIN" ||
      n.targetRole === "ADMIN"
    ) {
      return false;
    }
    if (n.targetAdminId && !n.targetMemberId) {
      return false;
    }

    if (n.targetAudience === "ONLY_AREA_EXECUTIVES") {
      const allowed = Boolean(
        assignedAreaExec &&
          (n.targetMemberId === memberUserId ||
            normalizeAreaKey(n.area ?? "") ===
              normalizeAreaKey(assignedAreaExec.assignedArea))
      );
      if (allowed) seenIds.add(n.id);
      return allowed;
    }

    const match =
      n.targetMemberId === memberUserId ||
      (!n.targetMemberId &&
        !n.targetAdminId &&
        (normalizeAreaKey(n.area ?? "") === memberAreaKey ||
          n.area === "All Tamil Nadu"));

    if (match) seenIds.add(n.id);
    return match;
  });
}

/**
 * A meeting is locked for every administrator except its scheduler.
 */
export function isMeetingLockedFromEdits(
  meeting: Pick<MeetingRecord, "createdById">,
  adminId?: string
): boolean {
  return !adminId || meeting.createdById !== adminId;
}

export function canManageMeetingAttendance(
  meeting: Pick<MeetingRecord, "createdByRole" | "createdById">,
  admin?: (Pick<AdminUser, "id"> & {
    role: AdminUser["role"] | "MEMBER";
  }) | null
): boolean {
  if (!admin) return false;
  const isScheduler = meeting.createdById === admin.id;
  if (meeting.createdByRole === "SUPER_ADMIN") {
    return admin.role === "SUPER_ADMIN" && isScheduler;
  }
  if (meeting.createdByRole === "ADMIN") {
    return admin.role === "SUPER_ADMIN" ||
      admin.role === "ADMIN" && isScheduler;
  }
  if (meeting.createdByRole === "AREA_ADMIN") {
    return admin.role === "SUPER_ADMIN" ||
      admin.role === "ADMIN" ||
      admin.role === "AREA_ADMIN" && isScheduler;
  }
  return false;
}

/**
 * Generates non-duplicating Area Assignment Update notifications for ALL
 * official Admins (President, Secretary, Vice Presidents, Joint Secretaries)
 * and Super Admin when Super Admin updates an area executive assignment.
 */
export function createAreaAssignmentAdminNotifications(params: {
  eventId: string;
  title: string;
  message: string;
  area: string;
  district?: string;
  type?: "info" | "success" | "warning";
  memberId?: string;
  memberName?: string;
  membershipId?: string;
  officialAdmins?: Pick<
    import("@/types/portal").AdminUser,
    "id" | "role"
  >[];
}): MemberNotification[] {
  const {
    eventId,
    title,
    message,
    area,
    district,
    type = "info",
    memberId,
    memberName,
    membershipId,
    officialAdmins = [],
  } = params;
  const today = new Date().toISOString().slice(0, 10);

  return officialAdmins.map((official) => ({
    id: `notif-area-assign-${eventId}-admin-${official.id}`,
    title,
    message,
    timestamp: "Just now",
    notificationDate: today,
    read: false,
    type,
    area,
    district,
    targetAdminId: official.id,
    targetRole: official.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN",
    category: "MEMBERSHIP",
    memberId,
    memberName,
    membershipId,
  }));
}

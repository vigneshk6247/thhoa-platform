import { apiRequest, apiUrl } from "@/services/api-client";
import { getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import type { AuthUser } from "@/services/auth.service";
import { attendanceService } from "@/services/attendance.service";
import type { AreaAdminDocUploadInput } from "@/services/areaDocument.service";
import { membershipService } from "@/services/membership.service";
import { canManageMeetingAttendance } from "@/lib/portalHelpers";
import { LICENSE_LABELS } from "@/lib/licenseHelpers";
import type {
  AdminUser,
  AreaAdminAssignment,
  AreaAdminDocumentRecord,
  AreaRecord,
  AttendanceRecord,
  AttendanceStatus,
  DistrictRecord,
  HostelLicenseRecord,
  HostelRecord,
  MeetingRecord,
  MemberAccount,
  MemberNotification,
} from "@/types/portal";

interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

interface MeetingAttendanceCounts {
  expectedCount: number;
  attendedCount: number;
}

interface MeetingAttendanceSnapshot {
  records: AttendanceRecord[];
  counts: Map<string, MeetingAttendanceCounts>;
}

interface ApiArea {
  id?: string;
  _id?: string;
  district: string;
  name: string;
  code: string;
  pincode?: string;
  description?: string;
  active?: boolean;
}

interface ApiDistrict {
  id?: string;
  _id?: string;
  name: string;
  state: string;
  createdAt: string;
}

interface ApiAdministrator {
  id?: string;
  _id?: string;
  email: string;
  ownerName: string;
  phone?: string;
  role: AdminUser["role"];
  designation?: string;
  status?: AdminUser["status"];
  assignedAreas?: string[];
  memberIdNumber?: string;
  registeredArea?: string;
  profilePhotoDocument?: string;
  profilePhotoUrl?: string;
  createdAt?: string;
}

interface ApiHostel {
  id?: string;
  _id?: string;
  owner:
    | string
    | {
        id?: string;
        _id?: string;
        ownerName?: string;
        email?: string;
        role?: HostelRecord["ownerRole"];
        memberIdNumber?: string;
      };
  name: string;
  category?: "MENS" | "WOMENS";
  bedCapacity: number;
  district: string;
  area: string;
  address: string;
  pinCode: string;
  contactNumber: string;
  additionalInfo?: string;
  status: "PENDING_VERIFICATION" | "ACTIVE" | "REJECTED" | "SUSPENDED";
  isPrimaryBranch?: boolean;
  paymentRef?: string;
  feePaid?: number;
  rejectionReason?: string;
  reviewedAt?: string;
  logoDocument?: {
    id?: string;
    _id?: string;
    originalName?: string;
    mimeType?: string;
    createdAt?: string;
  } | null;
  photos?: Array<{
    mediaId: string;
    label: string;
    uploadedAt?: string;
    document?: {
      id?: string;
      _id?: string;
      originalName?: string;
      mimeType?: string;
      size?: number;
      createdAt?: string;
    } | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ApiMeeting {
  id?: string;
  _id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  address: string;
  district: string;
  area: string;
  areas?: string[];
  description: string;
  agenda: string[];
  additionalDetails?: string;
  targetAudience: "ALL_MEMBERS_AND_EXECUTIVES" | "ONLY_AREA_EXECUTIVES";
  status: "UPCOMING" | "COMPLETED" | "CANCELLED";
  posterTemplate?: MeetingRecord["posterTemplate"];
  customLogoUrl?: string;
  customLogoDocument?: string | { id?: string; _id?: string };
  imageUrl?: string;
  imageDocument?: string | { id?: string; _id?: string };
  createdBy?: string | { id?: string; _id?: string; ownerName?: string; role?: AdminUser["role"] } | null;
  createdById?: string;
  createdByRole?: AdminUser["role"];
  attendanceStatus?: "NOT_STARTED" | "OPEN" | "CLOSED";
  attendanceStartedAt?: string;
  attendanceStoppedAt?: string;
  expectedCount?: number;
  attendedCount?: number;
  createdAt?: string;
}

interface ApiNotification {
  id?: string;
  _id?: string;
  title: string;
  message: string;
  category: string;
  data?: {
    [key: string]: unknown;
    targetRole?: MemberNotification["targetRole"];
    targetAdminId?: string;
    targetMemberId?: string;
    targetAudience?: MemberNotification["targetAudience"];
  };
  readAt?: string;
  createdAt: string;
}

interface ApiLicense {
  id?: string;
  _id?: string;
  owner: string | { id?: string; _id?: string };
  hostel:
    | string
    | {
        id?: string;
        _id?: string;
        owner?: string | { id?: string; _id?: string };
        name?: string;
        area?: string;
        district?: string;
      };
  type: HostelLicenseRecord["type"];
  licenseNumber: string;
  issueDate: string;
  expiryDate: string;
  status: HostelLicenseRecord["approvalStatus"];
  rejectionReason?: string;
  document?: {
    id?: string;
    _id?: string;
    originalName?: string;
    mimeType?: string;
    size?: number;
    reviewStatus?: string;
  };
  history?: Array<{
    id?: string;
    _id?: string;
    action: string;
    licenseNumber: string;
    issueDate: string;
    expiryDate: string;
    document?: string | { id?: string; _id?: string; originalName?: string; mimeType?: string };
    actor?: string | { ownerName?: string; role?: string };
    at: string;
    reason?: string;
  }>;
  reviewedAt?: string;
  createdAt?: string;
}

interface ApiAreaDocument {
  id?: string;
  _id?: string;
  areaAdmin: string | { id?: string; _id?: string; ownerName?: string; email?: string; phone?: string };
  area: string;
  documentName: string;
  licenseType?: AreaAdminDocumentRecord["licenseType"];
  licenseNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  document: {
    id?: string;
    _id?: string;
    originalName?: string;
    mimeType?: string;
    size?: number;
  };
  status: AreaAdminDocumentRecord["status"];
  isRenewal?: boolean;
  notes?: string;
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
  history?: Array<{
    id?: string;
    _id?: string;
    action: string;
    actor?: string | { ownerName?: string; role?: string };
    document?: string | {
      id?: string;
      _id?: string;
      originalName?: string;
      mimeType?: string;
      size?: number;
    };
    at: string;
    reason?: string;
  }>;
}

function idOf(value: { id?: string; _id?: string }): string {
  const id = value.id ?? value._id;
  if (!id) throw new Error("The API returned a record without an ID.");
  return id;
}

function referenceId(value: string | { id?: string; _id?: string }): string {
  return typeof value === "string" ? value : idOf(value);
}

async function listAll<T>(path: string, init?: RequestInit): Promise<T[]> {
  const result: T[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;
  while (result.length < total) {
    const response = await apiRequest<PageResult<T>>(
      `${path}${path.includes("?") ? "&" : "?"}page=${page}&limit=100`,
      init
    );
    if (!Array.isArray(response.items)) {
      throw new Error(`The API returned an invalid list for ${path}.`);
    }
    result.push(...response.items);
    total = response.total;
    if (response.items.length === 0) break;
    page += 1;
  }
  return result;
}

function mapArea(item: ApiArea): AreaRecord {
  const district = item.district;
  return {
    id: idOf(item),
    districtId: `district:${district.toLocaleLowerCase()}`,
    districtName: district,
    name: item.name,
    code: item.code,
    pincode: item.pincode,
    description: item.description,
    active: item.active,
  };
}

function mapDistrict(item: ApiDistrict): DistrictRecord {
  return {
    id: idOf(item),
    name: item.name,
    state: item.state,
    createdAt: item.createdAt,
  };
}

export function mapHostel(item: ApiHostel): HostelRecord {
  const hostelId = idOf(item);
  const owner = typeof item.owner === "object" ? item.owner : undefined;
  const mediaUrl = (mediaId: string, version?: string) => {
    const url = apiUrl(
      `/public/hostels/${encodeURIComponent(hostelId)}/media/${encodeURIComponent(mediaId)}`
    );
    return version ? `${url}?v=${encodeURIComponent(version)}` : url;
  };
  const photos = (item.photos ?? [])
    .filter((photo) => photo.document)
    .slice(0, 5)
    .map((photo) => ({
      id: photo.mediaId,
      label: photo.label,
      fileName: photo.document?.originalName ?? "hostel-photo",
      fileSize: photo.document?.size,
      mimeType: photo.document?.mimeType,
      previewUrl: mediaUrl(
        photo.mediaId,
        photo.document?.id ?? photo.document?._id
      ),
      uploadedAt: photo.uploadedAt ?? photo.document?.createdAt ?? item.updatedAt,
    }));
  const logoPreviewUrl = item.logoDocument
    ? mediaUrl("logo", item.logoDocument.id ?? item.logoDocument._id)
    : undefined;
  return {
    id: hostelId,
    ownerId: referenceId(item.owner),
    ownerName: owner?.ownerName,
    ownerEmail: owner?.email,
    ownerRole: owner?.role,
    ownerMemberIdNumber: owner?.memberIdNumber,
    name: item.name,
    category: item.category,
    bedCapacity: item.bedCapacity,
    district: item.district,
    area: item.area,
    address: item.address,
    pinCode: item.pinCode,
    contactNumber: item.contactNumber,
    additionalInfo: item.additionalInfo ?? "",
    registrationStatus:
      item.status === "ACTIVE"
        ? "ACTIVE"
        : item.status === "PENDING_VERIFICATION"
          ? "PENDING_VERIFICATION"
          : item.status === "REJECTED"
            ? "REJECTED"
            : "SUSPENDED",
    rejectionReason: item.rejectionReason,
    reviewedAt: item.reviewedAt,
    logoPreviewUrl,
    logoFileName: item.logoDocument?.originalName,
    buildingPhotoUrl: photos[0]?.previewUrl,
    nameBoardPhotoUrl: photos[1]?.previewUrl,
    isPrimaryBranch: item.isPrimaryBranch ?? false,
    paymentRef: item.paymentRef,
    feePaid: item.feePaid,
    registeredDate: item.createdAt.slice(0, 10),
    photos,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export function mapMeeting(item: ApiMeeting): MeetingRecord {
  const creator =
    typeof item.createdBy === "object" && item.createdBy !== null
      ? item.createdBy
      : undefined;
  const creatorRole = item.createdByRole ?? creator?.role;
  const creatorName = creator?.ownerName;
  const customLogoDocumentId = typeof item.customLogoDocument === "object" &&
    item.customLogoDocument !== null
    ? item.customLogoDocument.id ?? item.customLogoDocument._id
    : item.customLogoDocument;
  const imageDocumentId = typeof item.imageDocument === "object" &&
    item.imageDocument !== null
    ? item.imageDocument.id ?? item.imageDocument._id
    : item.imageDocument;
  const date = item.date.slice(0, 10);
  return {
    id: idOf(item),
    title: item.title,
    date,
    startTime: item.startTime,
    endTime: item.endTime,
    time: `${item.startTime} – ${item.endTime}`,
    venue: item.venue,
    address: item.address,
    district: item.district,
    area: item.areas?.length ? item.areas.join(", ") : item.area,
    areas: item.areas?.length ? item.areas : [item.area],
    description: item.description,
    agenda: item.agenda,
    additionalDetails: item.additionalDetails ?? "",
    status:
      item.status === "CANCELLED"
        ? "Cancelled"
        : item.status === "COMPLETED"
          ? "Completed"
          : "Upcoming",
    posterTemplate: item.posterTemplate ?? "navy-gold",
    customLogoUrl: item.customLogoUrl?.startsWith("data:")
      ? undefined
      : item.customLogoUrl ?? (customLogoDocumentId
        ? apiUrl(`/public/meeting-logos/${encodeURIComponent(customLogoDocumentId)}`)
        : undefined),
    imageUrl: imageDocumentId
      ? apiUrl(`/public/meetings/${encodeURIComponent(idOf(item))}/poster`)
      : item.imageUrl?.startsWith("data:")
        ? undefined
        : item.imageUrl,
    expectedCount: item.expectedCount ?? 0,
    attendedCount: item.attendedCount ?? 0,
    createdByRole: creatorRole ?? "UNKNOWN",
    createdById: item.createdById ?? creator?.id ?? creator?._id,
    createdByName: creatorName ?? "Organizer unavailable",
    targetAudience: item.targetAudience,
    attendanceStatus: item.attendanceStatus ?? "NOT_STARTED",
    attendanceStartedAt: item.attendanceStartedAt,
    attendanceStoppedAt: item.attendanceStoppedAt,
  };
}

function mapNotification(item: ApiNotification): MemberNotification {
  const data = item.data ?? {};
  const meetingDate = data.meetingDate;
  const category = item.category === "LICENSE_EXPIRY"
    ? "LICENCE_EXPIRY"
    : item.category;
  return {
    id: idOf(item),
    title: item.title,
    message: item.message,
    timestamp: item.createdAt,
    notificationDate: item.createdAt.slice(0, 10),
    read: Boolean(item.readAt),
    type:
      item.category === "MEMBERSHIP"
        ? "success"
        : item.message.toLowerCase().includes("reject")
          ? "warning"
          : "info",
    category: category as MemberNotification["category"],
    meetingId: typeof data.meetingId === "string" ? data.meetingId : undefined,
    meetingTitle: typeof data.meetingTitle === "string" ? data.meetingTitle : undefined,
    meetingDate: typeof meetingDate === "string" ? meetingDate : undefined,
    meetingTime: typeof data.meetingTime === "string" ? data.meetingTime : undefined,
    meetingVenue: typeof data.meetingVenue === "string" ? data.meetingVenue : undefined,
    area: typeof data.area === "string" ? data.area : undefined,
    actionHref:
      typeof data.actionHref === "string" &&
      data.actionHref.startsWith("/") &&
      !data.actionHref.startsWith("//")
        ? data.actionHref
        : undefined,
    areaAdminDocId:
      typeof data.areaDocumentId === "string"
        ? data.areaDocumentId
        : typeof data.areaAdminDocId === "string"
          ? data.areaAdminDocId
          : undefined,
    memberId:
      typeof data.applicationId === "string"
        ? data.applicationId
        : typeof data.memberId === "string"
          ? data.memberId
          : undefined,
    targetRole: data.targetRole,
    targetAdminId: data.targetAdminId,
    targetMemberId: data.targetMemberId,
    targetAudience: data.targetAudience,
    hostelId: typeof data.hostelId === "string" ? data.hostelId : undefined,
    applicationId: typeof data.applicationId === "string" ? data.applicationId : undefined,
    licenseId: typeof data.licenseId === "string" ? data.licenseId : undefined,
    licenseType: typeof data.licenseType === "string"
      ? data.licenseType as MemberNotification["licenseType"]
      : undefined,
    licenseExpiryDate: typeof data.expiryDate === "string" ? data.expiryDate : undefined,
    remainingDays: typeof data.daysRemaining === "number" ? data.daysRemaining : undefined,
    memberName: typeof data.memberName === "string" ? data.memberName : undefined,
    memberIdNumber: typeof data.memberIdNumber === "string" ? data.memberIdNumber : undefined,
    memberPhone: typeof data.memberPhone === "string" ? data.memberPhone : undefined,
    memberEmail: typeof data.memberEmail === "string" ? data.memberEmail : undefined,
    membershipId: typeof data.membershipId === "string" ? data.membershipId : undefined,
    hostelName: typeof data.hostelName === "string" ? data.hostelName : undefined,
    hostelCategory:
      data.hostelCategory === "MENS" || data.hostelCategory === "WOMENS"
        ? data.hostelCategory
        : undefined,
    district: typeof data.district === "string" ? data.district : undefined,
    registrationDate:
      typeof data.registrationDate === "string" ? data.registrationDate : undefined,
    membershipStatus:
      typeof (data.membershipStatus ?? data.status) === "string"
        ? (data.membershipStatus ?? data.status) as MemberNotification["membershipStatus"]
        : undefined,
    areaAdminName:
      typeof data.areaAdminName === "string" ? data.areaAdminName : undefined,
    documentName: typeof data.documentName === "string" ? data.documentName : undefined,
    submissionDate:
      typeof data.submissionDate === "string" ? data.submissionDate : undefined,
    isRenewalSubmission: Boolean(data.isRenewal),
    notificationMetadata: data,
  };
}

function mapLicense(item: ApiLicense): HostelLicenseRecord {
  const document = item.document;
  const history = (item.history ?? []).map((entry) => {
    const historyDocument =
      typeof entry.document === "string" ? undefined : entry.document;
    const actor = typeof entry.actor === "string" ? undefined : entry.actor;
    const actorRole: HostelLicenseRecord["history"][number]["actorRole"] =
      actor?.role === "MEMBER"
        ? "MEMBER"
        : actor?.role === "AREA_ADMIN"
          ? "AREA_EXECUTIVE"
          : "SUPER_ADMIN";
    return {
      id: entry.id ?? entry._id ?? "",
      action: entry.action as HostelLicenseRecord["history"][number]["action"],
      licenseNumber: entry.licenseNumber,
      issueDate: entry.issueDate.slice(0, 10),
      expiryDate: entry.expiryDate.slice(0, 10),
      fileName: historyDocument?.originalName ?? "",
      mimeType: historyDocument?.mimeType ?? "application/octet-stream",
      backendDocumentId: historyDocument?.id ?? historyDocument?._id,
      uploadedAt: entry.at,
      actorName: actor?.ownerName ?? "",
      actorRole,
      reviewedAt: entry.action === "APPROVED" ? entry.at : undefined,
      rejectionReason: entry.reason,
    };
  });
  return {
    type: item.type,
    backendLicenseId: idOf(item),
    backendHostelId: referenceId(item.hostel),
    label: LICENSE_LABELS[item.type],
    licenseNumber: item.licenseNumber,
    issueDate: item.issueDate.slice(0, 10),
    expiryDate: item.expiryDate.slice(0, 10),
    fileName: document?.originalName ?? "",
    fileSize: document?.size ?? 0,
    mimeType: document?.mimeType ?? "application/octet-stream",
    backendDocumentId: document ? idOf(document) : undefined,
    uploadedAt: item.createdAt ?? item.issueDate,
    approvalStatus: item.status,
    rejectionReason: item.rejectionReason,
    approvedAt: item.reviewedAt,
    history,
  };
}

function mapAreaDocument(item: ApiAreaDocument): AreaAdminDocumentRecord {
  const admin =
    typeof item.areaAdmin === "string" ? undefined : item.areaAdmin;
  const document = item.document;
  const id = idOf(item);
  return {
    id,
    areaAdminId: referenceId(item.areaAdmin),
    areaAdminName: admin?.ownerName ?? "",
    areaAdminEmail: admin?.email ?? "",
    assignedArea: item.area,
    documentName: item.documentName,
    licenseType: item.licenseType ?? "OTHER",
    licenseNumber: item.licenseNumber,
    issueDate: item.issueDate?.slice(0, 10),
    expiryDate: item.expiryDate?.slice(0, 10),
    submissionDate: item.createdAt.slice(0, 10),
    fileName: document.originalName ?? "",
    fileSize: document.size ?? 0,
    mimeType: document.mimeType ?? "application/octet-stream",
    backendDocumentId: idOf(document),
    backendDownloadPath: `/area-documents/${encodeURIComponent(id)}/download`,
    status: item.status,
    isRenewal: item.isRenewal,
    reviewedAt: item.reviewedAt,
    rejectionReason: item.rejectionReason,
    notes: item.notes,
    history: (item.history ?? []).map((entry) => {
      const actor = typeof entry.actor === "string" ? undefined : entry.actor;
      const historyDocument =
        typeof entry.document === "object" ? entry.document : undefined;
      const historyDocumentId = historyDocument
        ? historyDocument.id ?? historyDocument._id
        : typeof entry.document === "string"
          ? entry.document
          : undefined;
      return {
        id: entry.id ?? entry._id ?? "",
        action: entry.action as AreaAdminDocumentRecord["history"][number]["action"],
        documentName: item.documentName,
        licenseNumber: item.licenseNumber,
        issueDate: item.issueDate?.slice(0, 10),
        expiryDate: item.expiryDate?.slice(0, 10),
        fileName: historyDocument?.originalName ?? document.originalName ?? "",
        mimeType: historyDocument?.mimeType ?? document.mimeType ?? "application/octet-stream",
        backendDocumentId: historyDocumentId ?? idOf(document),
        backendDownloadPath: historyDocumentId
          ? `/area-documents/${encodeURIComponent(id)}/files/${encodeURIComponent(historyDocumentId)}/download`
          : `/area-documents/${encodeURIComponent(id)}/download`,
        submittedAt: entry.at,
        actorName: actor?.ownerName ?? "",
        actorRole:
          actor?.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "AREA_ADMIN",
        reviewedAt: entry.action === "APPROVED" || entry.action === "REJECTED" ? entry.at : undefined,
        rejectionReason: entry.reason,
      };
    }),
  };
}

function mapAreaAdmin(item: {
  id?: string;
  _id?: string;
  email: string;
  ownerName: string;
  phone: string;
  status: "ACTIVE" | "SUSPENDED";
  assignedAreas: string[];
  memberIdNumber?: string;
  profilePhotoDocument?: string;
  profilePhotoUrl?: string;
  createdAt?: string;
}): AreaAdminAssignment {
  const assignedAreas = item.assignedAreas ?? [];
  return {
    id: idOf(item),
    createdAt: item.createdAt,
    name: item.ownerName,
    email: item.email,
    phone: item.phone,
    photo: item.profilePhotoUrl
      ? apiUrl(item.profilePhotoUrl)
      : item.profilePhotoDocument
        ? apiUrl(`/admin/profile-photos/${encodeURIComponent(idOf(item))}?v=${encodeURIComponent(item.profilePhotoDocument)}`)
        : "",
    memberId: idOf(item),
    assignedArea: assignedAreas[0] ?? "",
    assignedAreas,
    assignedDistrict: "",
    active: item.status === "ACTIVE",
  };
}

function mapAttendance(
  meeting: MeetingRecord,
  item: {
    member: string | { id?: string; _id?: string; ownerName?: string };
    status: AttendanceStatus;
  },
  members: MemberAccount[]
): AttendanceRecord {
  const memberId = referenceId(item.member);
  const member = members.find(
    (candidate) => (candidate.backendUserId ?? candidate.id) === memberId
  );
  const relatedMember =
    typeof item.member === "string" ? undefined : item.member;
  return {
    meetingId: meeting.id,
    memberId,
    memberName: relatedMember?.ownerName ?? member?.ownerName ?? "",
    hostelName: member?.hostelName ?? "",
    area: member?.area ?? meeting.area,
    status: item.status,
  };
}

export const portalService = {
  async loadSnapshot(user: AuthUser) {
    const areas = await this.listAreas(user);
    const [
      districts,
      members,
      hostels,
      meetings,
      notifications,
      areaAdmins,
      areaAdminDocuments,
      administrators,
    ] =
      await Promise.all([
        this.listDistricts(user, areas),
        this.listMembers(user),
        this.listHostels(),
        this.listMeetings(),
        this.listNotifications(),
        user.role === "SUPER_ADMIN" || user.role === "ADMIN"
          ? this.listAreaAdmins()
          : Promise.resolve([]),
        user.role === "MEMBER"
          ? Promise.resolve([])
          : this.listAreaDocuments(user.role),
        user.role === "SUPER_ADMIN" || user.role === "ADMIN"
          ? this.listAdministrators()
          : Promise.resolve([]),
      ]);
    const licenseSnapshot = await this.listLicenses(
      members,
      hostels,
      user
    );
    const attendanceSnapshot =
      user.role === "MEMBER"
        ? { records: [], counts: new Map<string, MeetingAttendanceCounts>() }
        : await this.listAttendance(meetings, licenseSnapshot.members, user);
    const meetingsWithAttendance = meetings.map((meeting) => {
      const counts = attendanceSnapshot.counts.get(meeting.id);
      return counts ? { ...meeting, ...counts } : meeting;
    });
    return {
      areas: areas.map((area) => ({
        ...area,
        districtId:
          districts.find(
            (district) =>
              district.name.toLocaleLowerCase() ===
              area.districtName.toLocaleLowerCase()
          )?.id ?? area.districtId,
      })),
      districts,
      members: licenseSnapshot.members,
      hostels: licenseSnapshot.hostels,
      meetings: meetingsWithAttendance,
      notifications,
      areaAdmins,
      areaAdminDocuments,
      administrators,
      attendance: attendanceSnapshot.records,
    };
  },

  async listAreas(user: AuthUser): Promise<AreaRecord[]> {
    if (user.role === "MEMBER") return this.listPublicAreas();
    const { items } = await apiRequest<{ items: ApiArea[] }>("/admin/areas");
    return items.map(mapArea);
  },

  async listPublicAreas(): Promise<AreaRecord[]> {
    const { items } = await apiRequest<{ items: ApiArea[] }>("/public/areas");
    return items.map(mapArea);
  },

  async listPublicDistricts(): Promise<DistrictRecord[]> {
    const { items } = await apiRequest<{ items: ApiDistrict[] }>(
      "/public/districts"
    );
    return items.map(mapDistrict);
  },

  async listDistricts(
    user: AuthUser,
    areas: AreaRecord[]
  ): Promise<DistrictRecord[]> {
    if (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") {
      return [...new Set(areas.map((area) => area.districtName))].map(
        (name) => ({
          id: `district:${name.toLocaleLowerCase()}`,
          name,
          state: "Tamil Nadu",
          createdAt: "",
        })
      );
    }
    const { items } = await apiRequest<{ items: ApiDistrict[] }>(
      "/admin/districts"
    );
    return items.map(mapDistrict);
  },

  async listMembers(user: AuthUser): Promise<MemberAccount[]> {
    if (user.role === "MEMBER") return membershipService.listMyApplications(user);
    return membershipService.listAdminApplications();
  },

  async listHostels(): Promise<HostelRecord[]> {
    const items = await listAll<ApiHostel>("/hostels");
    return items.map(mapHostel);
  },

  async listMeetings(): Promise<MeetingRecord[]> {
    const items = await listAll<ApiMeeting>("/meetings");
    const missingCreatorCount = items.filter((item) => {
      const creator =
        typeof item.createdBy === "object" && item.createdBy !== null
          ? item.createdBy
          : undefined;
      return !creator?.role || !creator.ownerName;
    }).length;
    if (missingCreatorCount > 0) {
      console.warn(
        `Showing ${missingCreatorCount} meeting(s) with unavailable creator details.`
      );
    }
    return items.map(mapMeeting);
  },

  async listNotifications(): Promise<MemberNotification[]> {
    const items = await listAll<ApiNotification>("/me/notifications", {
      cache: "no-store",
    });
    return items.map(mapNotification);
  },

  async listAreaAdmins(): Promise<AreaAdminAssignment[]> {
    const { items } = await apiRequest<{
      items: Parameters<typeof mapAreaAdmin>[0][];
    }>("/admin/area-admins");
    return items.map(mapAreaAdmin);
  },

  async listAdministrators(): Promise<AdminUser[]> {
    const { items } = await apiRequest<{
      items: ApiAdministrator[];
    }>("/admin/administrators");
    return items.map((item) => ({
      id: idOf(item),
      createdAt: item.createdAt,
      memberIdNumber: item.memberIdNumber,
      registeredArea: item.registeredArea,
      profilePhotoUrl: item.profilePhotoUrl
        ? apiUrl(item.profilePhotoUrl)
        : item.profilePhotoDocument
          ? apiUrl(`/admin/profile-photos/${encodeURIComponent(idOf(item))}?v=${encodeURIComponent(item.profilePhotoDocument)}`)
          : undefined,
      photo: item.profilePhotoUrl
        ? apiUrl(item.profilePhotoUrl)
        : item.profilePhotoDocument
          ? apiUrl(`/admin/profile-photos/${encodeURIComponent(idOf(item))}?v=${encodeURIComponent(item.profilePhotoDocument)}`)
          : undefined,
      name: item.ownerName,
      email: item.email,
      phone: item.phone,
      role: item.role,
      status: item.status,
      assignedAreas: item.assignedAreas ?? [],
      assignedArea: item.assignedAreas?.[0] ?? "",
      title:
        item.designation?.replace(/_/g, " ") ??
        (item.role === "SUPER_ADMIN"
          ? "Super Admin"
          : item.role === "ADMIN"
            ? "Admin"
            : "Area Admin"),
      designation: item.designation?.replace(/_/g, " ") ??
        (item.role === "SUPER_ADMIN"
          ? "Super Admin"
          : item.role === "ADMIN"
            ? "Admin"
            : "Area Admin"),
    }));
  },

  async listStateAdmins(): Promise<AdminUser[]> {
    const { items } = await apiRequest<{ items: ApiAdministrator[] }>("/admin/state-admins");
    return items.map((item) => ({
      id: idOf(item),
      createdAt: item.createdAt,
      memberIdNumber: item.memberIdNumber,
      profilePhotoUrl: item.profilePhotoUrl
        ? apiUrl(item.profilePhotoUrl)
        : item.profilePhotoDocument
          ? apiUrl(`/admin/profile-photos/${encodeURIComponent(idOf(item))}?v=${encodeURIComponent(item.profilePhotoDocument)}`)
          : undefined,
      photo: item.profilePhotoUrl
        ? apiUrl(item.profilePhotoUrl)
        : item.profilePhotoDocument
          ? apiUrl(`/admin/profile-photos/${encodeURIComponent(idOf(item))}?v=${encodeURIComponent(item.profilePhotoDocument)}`)
          : undefined,
      name: item.ownerName,
      email: item.email,
      phone: item.phone,
      role: item.role,
      status: item.status,
      designation: item.designation,
      assignedAreas: [],
      assignedArea: "",
      title: item.designation?.replace(/_/g, " ") ?? "Admin",
    }));
  },

  assignStateAdmin(email: string, designation: string, replaceExisting = false) {
    return apiRequest("/admin/state-admins", {
      method: "POST",
      body: JSON.stringify({ email, designation, replaceExisting }),
    });
  },

  updateStateAdmin(id: string, designation: string, replaceExisting = false) {
    return apiRequest(`/admin/state-admins/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ designation, replaceExisting }),
    });
  },

  removeStateAdmin(id: string) {
    return apiRequest<void>(`/admin/state-admins/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async listAreaDocuments(
    role: AuthUser["role"]
  ): Promise<AreaAdminDocumentRecord[]> {
    if (role === "SUPER_ADMIN" || role === "ADMIN") {
      const { areaDocuments } = await apiRequest<{
        areaDocuments: ApiAreaDocument[];
      }>("/admin/certificates");
      return areaDocuments.map(mapAreaDocument);
    }
    const { items } = await apiRequest<{ items: ApiAreaDocument[] }>(
      "/area-documents"
    );
    return items.map(mapAreaDocument);
  },

  async submitAreaDocument(input: AreaAdminDocUploadInput) {
    if (!input.fileKey) {
      throw new Error("The original document file is unavailable. Upload it again.");
    }
    if (!input.area?.trim()) {
      throw new Error("Your Area Admin account does not have an assigned area.");
    }
    const original = await getOriginalFileFromIdb(input.fileKey);
    if (!original) {
      throw new Error(`Could not read ${input.fileName} from this browser. Upload it again.`);
    }
    const formData = new FormData();
    formData.append("area", input.area.trim());
    formData.append("documentName", input.documentName);
    formData.append("licenseType", input.licenseType ?? "OTHER");
    if (input.licenseNumber) formData.append("licenseNumber", input.licenseNumber);
    if (input.issueDate) formData.append("issueDate", input.issueDate);
    if (input.expiryDate) formData.append("expiryDate", input.expiryDate);
    if (input.notes) formData.append("notes", input.notes);
    formData.append("file", original.blob, original.fileName);
    await apiRequest<{ areaDocument: unknown }>(
      "/area-documents",
      { method: "POST", body: formData }
    );
  },

  async renewAreaDocument(documentId: string, input: AreaAdminDocUploadInput) {
    if (!input.fileKey) {
      throw new Error("The renewed document file is unavailable. Upload it again.");
    }
    const original = await getOriginalFileFromIdb(input.fileKey);
    if (!original) {
      throw new Error(`Could not read ${input.fileName} from this browser. Upload it again.`);
    }
    const formData = new FormData();
    formData.append("documentName", input.documentName);
    formData.append("licenseType", input.licenseType ?? "OTHER");
    if (input.licenseNumber) formData.append("licenseNumber", input.licenseNumber);
    if (input.issueDate) formData.append("issueDate", input.issueDate);
    if (input.expiryDate) formData.append("expiryDate", input.expiryDate);
    if (input.notes) formData.append("notes", input.notes);
    formData.append("file", original.blob, original.fileName);
    await apiRequest<{ areaDocument: unknown }>(
      `/area-documents/${encodeURIComponent(documentId)}/renew`,
      { method: "POST", body: formData }
    );
  },

  async reviewAreaDocument(
    documentId: string,
    decision: "APPROVED" | "REJECTED",
    reason?: string
  ) {
    await apiRequest<{ areaDocument: unknown }>(
      `/admin/area-documents/${encodeURIComponent(documentId)}/review`,
      {
        method: "POST",
        body: JSON.stringify({ decision, reason }),
      }
    );
  },

  async listLicenses(
    members: MemberAccount[],
    hostels: HostelRecord[],
    user: AuthUser
  ): Promise<{ members: MemberAccount[]; hostels: HostelRecord[] }> {
    const items =
      user.role === "MEMBER"
        ? (
            await Promise.all(
              hostels.map(async (hostel) => {
                const { items: licenses } = await apiRequest<{
                  items: ApiLicense[];
                }>(`/hostels/${encodeURIComponent(hostel.id)}/licenses`);
                return licenses;
              })
            )
          ).flat()
        : await listAll<ApiLicense>("/admin/licenses");
    const licensesByHostel = new Map<
      string,
      NonNullable<HostelRecord["licenses"]>
    >();
    for (const item of items) {
      const hostelId = referenceId(item.hostel);
      const licenses = licensesByHostel.get(hostelId) ?? {};
      licenses[item.type] = mapLicense(item);
      licensesByHostel.set(hostelId, licenses);
    }
    const hostelsWithLicenses = hostels.map((hostel) => ({
      ...hostel,
      licenses: licensesByHostel.get(hostel.id) ?? {},
    }));
    const membersWithLicenses = members.map((member) => {
      const ownerId = member.backendUserId ?? member.id;
      const ownedHostels = hostelsWithLicenses.filter(
        (hostel) => hostel.ownerId === ownerId
      );
      const primaryHostel =
        ownedHostels.find((hostel) => hostel.isPrimaryBranch) ??
        ownedHostels.find(
          (hostel) =>
            hostel.name.trim().toLocaleLowerCase() ===
              member.hostelName.trim().toLocaleLowerCase() &&
            hostel.area.trim().toLocaleLowerCase() ===
              member.area.trim().toLocaleLowerCase()
        );
      return { ...member, licenses: primaryHostel?.licenses ?? {} };
    });
    return { members: membersWithLicenses, hostels: hostelsWithLicenses };
  },

  async listAttendance(
    meetings: MeetingRecord[],
    members: MemberAccount[],
    user: Pick<AuthUser, "id" | "role">
  ): Promise<MeetingAttendanceSnapshot> {
    const manageableMeetings = meetings.filter((meeting) =>
      canManageMeetingAttendance(meeting, user)
    );
    const results = await Promise.all(
      manageableMeetings.map(async (meeting) => {
        const report = await attendanceService.getReport(meeting.id);
        return { meeting, report };
      })
    );
    const counts = new Map<string, MeetingAttendanceCounts>();
    const records = results.flatMap(({ meeting, report }) => {
      counts.set(meeting.id, {
        expectedCount: report.counts.totalEligible,
        attendedCount: report.counts.present,
      });
      return report.items
        .filter((item) => item.attendanceId)
        .map((item) => mapAttendance(meeting, item, members));
    });
    return { records, counts };
  },

  async refreshMeetings(
    user: Pick<AuthUser, "id" | "role">,
    meetingId?: string
  ): Promise<MeetingRecord[]> {
    const meetings = await this.listMeetings();
    const meetingsToRefresh = meetingId
      ? meetings.filter((meeting) => meeting.id === meetingId)
      : meetings;
    const attendanceSnapshot = await this.listAttendance(
      meetingsToRefresh,
      [],
      user
    );
    return meetings.map((meeting) => {
      const counts = attendanceSnapshot.counts.get(meeting.id);
      return counts ? { ...meeting, ...counts } : meeting;
    });
  },

  async createEnquiry(input: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) {
    return apiRequest<{ id: string; message: string }>("/public/enquiries", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

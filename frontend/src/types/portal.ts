export type ApplicationStatus =
  | "DRAFT"
  | "PAYMENT_PENDING"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED";

export type PaymentStatus = "UNPAID" | "SUCCESS" | "FAILED" | "CANCELLED";

export type MembershipStatus =
  | "INACTIVE"
  | "PENDING"
  | "APPROVED"
  | "ACTIVE"
  | "REJECTED"
  | "SUSPENDED";

export type DocumentKind =
  | "passportPhoto"
  | "nameBoardPhoto"
  | "aadhaarCard"
  | "hostelLicence";

export interface UploadedDocumentMeta {
  kind: DocumentKind;
  label: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  required: boolean;
  expiryDate?: string;
  /** Preview URL (compact data URL or session object URL) */
  previewUrl?: string;
}

export interface OwnerRegistrationDraft {
  ownerName: string;
  phone: string;
  email: string;
  hostelName: string;
  bedCapacity: number;
  district?: string;
  area: string;
  address: string;
  pinCode: string;
}

export interface MemberAccount {
  id: string;
  applicationRef: string;
  membershipNumber?: string;
  paymentRef?: string;
  ownerName: string;
  ownerPhoto?: string;
  phone: string;
  email: string;
  hostelName: string;
  bedCapacity: number;
  district: string;
  area: string;
  address: string;
  pinCode: string;
  applicationStatus: ApplicationStatus;
  paymentStatus: PaymentStatus;
  membershipStatus: MembershipStatus;
  registrationDate: string;
  submittedAt?: string;
  paidAt?: string;
  approvedAt?: string;
  validityDate?: string;
  rejectionReason?: string;
  amountPaid?: number;
  documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>;
  isDemoSeed?: boolean;
}

export interface DistrictRecord {
  id: string;
  name: string;
  state: string;
  createdAt: string;
}

export interface AreaRecord {
  id: string;
  districtId: string;
  districtName: string;
  name: string;
  code: string;
  description?: string;
}

export interface HostelRecord {
  id: string;
  ownerId: string;
  name: string;
  bedCapacity: number;
  area: string;
  address: string;
  pinCode: string;
  contactNumber: string;
  additionalInfo: string;
  logoPreviewUrl?: string;
  buildingPhotoUrl?: string;
  nameBoardPhotoUrl?: string;
  paymentRef?: string;
  feePaid?: number;
  createdAt: string;
  updatedAt: string;
}

export type PosterTemplateId =
  | "navy-gold"
  | "teal-community"
  | "white-institutional";

export interface MeetingPosterConfig {
  template: PosterTemplateId;
  customLogoUrl?: string;
  meetingTitle: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  area: string;
  agenda: string[];
  additionalDetails: string;
  organizerName?: string;
  hostelName?: string;
}

export type MeetingStatus = "Upcoming" | "Completed" | "Cancelled";

export type MeetingTargetAudience =
  | "ALL_MEMBERS_AND_EXECUTIVES"
  | "ONLY_AREA_EXECUTIVES";

export interface MeetingRecord {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  time: string;
  venue: string;
  address: string;
  district: string;
  area: string;
  description: string;
  agenda: string[];
  additionalDetails: string;
  imageUrl?: string;
  status: MeetingStatus;
  posterTemplate: PosterTemplateId;
  customLogoUrl?: string;
  expectedCount: number;
  attendedCount: number;
  createdByRole: AdminRole | "HOSTEL_OWNER";
  createdByName: string;
  targetAudience?: MeetingTargetAudience;
  hostelName?: string;
  ownerContact?: string;
  isMockData: boolean;
}

export type AttendanceStatus = "PRESENT" | "ABSENT" | "EXPECTED";

export interface AttendanceRecord {
  meetingId: string;
  memberId: string;
  memberName: string;
  hostelName: string;
  area: string;
  status: AttendanceStatus;
}

export type AdminRole = "AREA_ADMIN" | "SUPER_ADMIN";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  photo?: string;
  role: AdminRole;
  assignedDistrict?: string;
  assignedArea: string;
  title: string;
}

export interface AreaAdminAssignment {
  id: string;
  name: string;
  email: string;
  phone: string;
  photo: string;
  assignedDistrict: string;
  assignedArea: string;
  active: boolean;
}

export interface MemberNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  notificationDate: string;
  read: boolean;
  type: "info" | "success" | "warning";
  area?: string;
  meetingId?: string;
  meetingTitle?: string;
  meetingDescription?: string;
  meetingDate?: string;
  meetingTime?: string;
  meetingVenue?: string;
  targetMemberId?: string;
  targetAdminId?: string;
  targetAudience?: MeetingTargetAudience;
  targetRole?: "MEMBER" | "AREA_EXECUTIVE" | "SUPER_ADMIN";
  category?: "MEETING" | "MEMBERSHIP" | "LICENCE_EXPIRY";
}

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
  | "WAITING_FOR_APPROVAL"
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
  fileKey?: string;
  backendDocumentId?: string;
  /** Preview URL (compact data URL or session object URL) */
  previewUrl?: string;
}

export type HostelCategory = "MENS" | "WOMENS";

export type LicenseType =
  | "FSSAI"
  | "BUILDING_STABILITY"
  | "FIRE_SAFETY"
  | "SANITARY"
  | "SINGLE_WINDOW";

export type LicenseApprovalStatus =
  | "NOT_UPLOADED"
  | "PENDING_APPROVAL"
  | "PENDING_RENEWAL_APPROVAL"
  | "APPROVED"
  | "REJECTED";

export type LicenseEffectiveStatus =
  | "NOT_UPLOADED"
  | "PENDING_APPROVAL"
  | "PENDING_RENEWAL_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "EXPIRING_SOON"
  | "EXPIRED";

export interface LicenseHistoryEntry {
  id: string;
  action:
    | "UPLOADED"
    | "RENEWAL_SUBMITTED"
    | "APPROVED"
    | "RENEWAL_APPROVED"
    | "REJECTED";
  licenseNumber: string;
  issueDate: string;
  expiryDate: string;
  fileName: string;
  mimeType: string;
  fileKey?: string;
  backendDocumentId?: string;
  backendDownloadPath?: string;
  previewUrl?: string;
  uploadedAt: string;
  actorName: string;
  actorRole: "MEMBER" | "SUPER_ADMIN" | "AREA_EXECUTIVE";
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface HostelLicenseRecord {
  type: LicenseType;
  backendLicenseId?: string;
  backendHostelId?: string;
  label: string;
  licenseNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  fileKey?: string;
  backendDocumentId?: string;
  backendDownloadPath?: string;
  previewUrl?: string;
  uploadedAt?: string;
  approvalStatus: LicenseApprovalStatus;
  isRenewalSubmission?: boolean;
  approvedByName?: string;
  approvedByRole?: "SUPER_ADMIN" | "AREA_EXECUTIVE";
  approvedAt?: string;
  rejectionReason?: string;
  history: LicenseHistoryEntry[];
}

export interface OwnerRegistrationDraft {
  ownerName: string;
  phone: string;
  email: string;
  hostelName: string;
  hostelCategory?: HostelCategory;
  bedCapacity: number;
  subscriptionTier?: SubscriptionTier;
  district?: string;
  area: string;
  address: string;
  pinCode: string;
}

export type MemberAssociationRole = "MEMBER" | "AREA_ADMIN";
export type SubscriptionTier = "ORDINARY_ANNUAL" | "ELITE_LIFETIME";

export interface MemberAccount {
  id: string;
  memberIdNumber?: string;
  backendUserId?: string;
  backendApplicationId?: string;
  applicationRef: string;
  membershipNumber?: string;
  paymentRef?: string;
  role?: MemberAssociationRole;
  customRoleLabel?: string;
  subscriptionTier?: SubscriptionTier;
  subscriptionActivatedAt?: string;
  ownerName: string;
  ownerPhoto?: string;
  ownerPhotoDocumentId?: string;
  profilePhotoUrl?: string;
  profilePhotoDocumentId?: string;
  phone: string;
  email: string;
  hostelName: string;
  hostelCategory?: HostelCategory;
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
  licenses?: Partial<Record<LicenseType, HostelLicenseRecord>>;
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
  pincode?: string;
  description?: string;
  active?: boolean;
}

export type BranchRegistrationStatus =
  | "APPROVED"
  | "ACTIVE"
  | "PENDING_VERIFICATION"
  | "REJECTED"
  | "SUSPENDED";

export interface HostelPhotoItem {
  id: string;
  label: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
  fileKey?: string;
  previewUrl: string;
  uploadedAt: string;
}

export interface HostelRecord {
  id: string;
  ownerId: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerRole?: "MEMBER" | "AREA_ADMIN" | "ADMIN" | "SUPER_ADMIN";
  ownerMemberIdNumber?: string;
  name: string;
  category?: HostelCategory;
  bedCapacity: number;
  district?: string;
  area: string;
  address: string;
  pinCode: string;
  contactNumber: string;
  additionalInfo: string;
  logoPreviewUrl?: string;
  logoFileName?: string;
  logoFileKey?: string;
  buildingPhotoUrl?: string;
  nameBoardPhotoUrl?: string;
  /** Up to 5 hostel photographs */
  photos?: HostelPhotoItem[];
  paymentRef?: string;
  feePaid?: number;
  registrationStatus?: BranchRegistrationStatus;
  rejectionReason?: string;
  reviewedAt?: string;
  licenses?: Partial<Record<LicenseType, HostelLicenseRecord>>;
  certificateNumber?: string;
  registeredDate?: string;
  isPrimaryBranch?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AreaCredentialRecord {
  id: string;
  memberId: string;
  membershipNumber: string;
  certificateNumber: string;
  district: string;
  area: string;
  branchName: string;
  additionalBranchNames: string[];
  branchCount: number;
  issueDate: string;
  validityDate: string;
  approvalStatus: "APPROVED" | "ACTIVE";
  isPrimaryArea: boolean;
  feePaid?: number;
  paymentRef?: string;
}

export type PosterTemplateId =
  | "navy-gold"
  | "teal-community"
  | "white-institutional";

export interface MeetingPosterConfig {
  template: PosterTemplateId;
  customLogoUrl?: string;
  meetingTitle: string;
  description?: string;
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
  areas?: string[];
  description: string;
  agenda: string[];
  additionalDetails: string;
  imageUrl?: string;
  status: MeetingStatus;
  posterTemplate: PosterTemplateId;
  customLogoUrl?: string;
  expectedCount: number;
  attendedCount: number;
  createdByRole: AdminRole | "HOSTEL_OWNER" | "UNKNOWN";
  createdById?: string;
  createdByName: string;
  attendanceStatus?: "NOT_STARTED" | "OPEN" | "CLOSED";
  attendanceStartedAt?: string;
  attendanceStoppedAt?: string;
  targetAudience?: MeetingTargetAudience;
  hostelName?: string;
  ownerContact?: string;
}

export type AttendanceStatus = "PRESENT" | "ABSENT" | "EXPECTED";

export interface AttendanceRecord {
  meetingId: string;
  memberId: string;
  memberName: string;
  hostelName: string;
  area: string;
  status: AttendanceStatus;
  memberIdNumber?: string;
  checkedInAt?: string;
  verificationMethod?: "QR" | "MANUAL" | "LEGACY";
  manualReason?: string;
}

export type AdminRole = "AREA_ADMIN" | "ADMIN" | "SUPER_ADMIN";

export interface AdminScope {
  type: "STATEWIDE" | "AREA" | "PERSONAL";
  areas: string[];
}

export interface AdminUser {
  id: string;
  memberIdNumber?: string;
  registeredArea?: string;
  createdAt?: string;
  designation?: string;
  profilePhotoUrl?: string;
  name: string;
  email: string;
  phone?: string;
  photo?: string;
  role: AdminRole;
  status?: "ACTIVE" | "SUSPENDED";
  assignedDistrict?: string;
  assignedDistricts?: string[];
  assignedArea: string;
  assignedAreas?: string[];
  scope?: AdminScope;
  subscriptionTier?: SubscriptionTier;
  title: string;
}

export interface AreaAdminAssignment {
  id: string;
  createdAt?: string;
  memberId?: string;
  name: string;
  email: string;
  phone: string;
  photo: string;
  assignedDistrict: string;
  assignedDistricts?: string[];
  assignedArea: string;
  assignedAreas?: string[];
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
  actionHref?: string;
  targetRole?: "MEMBER" | "AREA_EXECUTIVE" | "ADMIN" | "SUPER_ADMIN";
  category?:
    | "MEETING"
    | "ATTENDANCE"
    | "MEMBERSHIP"
    | "REGISTRATION"
    | "HOSTEL"
    | "LICENCE_EXPIRY"
    | "LICENSE_RENEWAL"
    | "LICENSE_APPROVAL"
    | "AREA_ADMIN_DOCUMENT"
    | "AREA_ASSIGNMENT";
  licenseType?: LicenseType;
  licenseExpiryDate?: string;
  remainingDays?: number;
  areaAdminDocId?: string;
  areaAdminName?: string;
  documentName?: string;
  hostelId?: string;
  applicationId?: string;
  licenseId?: string;
  notificationMetadata?: Record<string, unknown>;
  submissionDate?: string;
  documentApprovalStatus?: AreaAdminDocumentEffectiveStatus;
  isRenewalSubmission?: boolean;
  memberId?: string;
  memberIdNumber?: string;
  memberName?: string;
  memberPhoto?: string;
  hostelName?: string;
  membershipId?: string;
  memberPhone?: string;
  memberEmail?: string;
  hostelCategory?: HostelCategory;
  district?: string;
  registrationDate?: string;
  membershipStatus?: MembershipStatus;
}

export type AreaAdminDocumentStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AreaAdminDocumentEffectiveStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "EXPIRED";

export interface AreaAdminDocumentHistoryEntry {
  id: string;
  action: "UPLOADED" | "RENEWED" | "APPROVED" | "REJECTED";
  documentName: string;
  licenseNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  fileName: string;
  mimeType: string;
  fileKey?: string;
  backendDocumentId?: string;
  backendDownloadPath?: string;
  previewUrl?: string;
  submittedAt: string;
  actorName: string;
  actorRole: AdminRole;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface AreaAdminDocumentRecord {
  id: string;
  areaAdminId: string;
  areaAdminName: string;
  areaAdminEmail: string;
  assignedArea: string;
  documentName: string;
  licenseType?: LicenseType | "OTHER";
  licenseNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  submissionDate: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileKey?: string;
  backendDocumentId?: string;
  backendDownloadPath?: string;
  previewUrl?: string;
  status: AreaAdminDocumentStatus;
  isRenewal?: boolean;
  reviewedByName?: string;
  reviewedByRole?: "SUPER_ADMIN";
  reviewedAt?: string;
  rejectionReason?: string;
  notes?: string;
  history: AreaAdminDocumentHistoryEntry[];
}

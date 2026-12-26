import { getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import { apiRequest, apiUrl } from "@/services/api-client";
import type { AuthUser } from "@/services/auth.service";
import type {
  DocumentKind,
  MemberAccount,
  OwnerRegistrationDraft,
  UploadedDocumentMeta,
} from "@/types/portal";

function inferDistrictFromArea(area: string, explicitDistrict?: string): string {
  if (explicitDistrict?.trim()) return explicitDistrict.trim();
  if (area.includes("–")) {
    return area.split("–")[0].trim();
  }
  throw new Error("The selected area has no district. Choose an active area.");
}

export const membershipService = {
  async listMyApplications(user: AuthUser): Promise<MemberAccount[]> {
    const { items } = await apiRequest<{ items: BackendApplication[] }>(
      "/applications/mine"
    );
    return items.map((item) => mapBackendApplication(item, user));
  },

  async listAdminApplications(): Promise<MemberAccount[]> {
    const items: BackendApplication[] = [];
    let page = 1;
    let total = Number.POSITIVE_INFINITY;
    while (items.length < total) {
      const { items: current, total: currentTotal } = await apiRequest<{
        items: BackendApplication[];
        total: number;
      }>(`/applications/admin?page=${page}&limit=100`);
      items.push(...current);
      total = currentTotal;
      if (current.length === 0) break;
      page += 1;
    }
    const mapped: MemberAccount[] = [];
    let skippedCount = 0;
    for (const item of items) {
      const applicationId = item.id ?? item._id;
      const userId = applicationUserId(item);
      if (!applicationId || !userId) {
        skippedCount += 1;
        continue;
      }
      mapped.push({
        ...mapBackendApplication(item, {
          id: userId,
          email: item.email,
          ownerName: item.ownerName,
          phone: item.phone,
          role: "MEMBER",
        }),
        id: applicationId,
        backendUserId: userId,
      });
    }
    if (skippedCount > 0) {
      console.warn(
        `Skipped ${skippedCount} application(s) with missing application or user IDs while loading the admin list.`
      );
    }
    return mapped;
  },

  async uploadApplicationDocument(
    applicationId: string,
    kind: DocumentKind,
    document: UploadedDocumentMeta
  ) {
    if (!document.fileKey) {
      throw new Error(
        `The original ${document.label} file is unavailable. Please upload it again.`
      );
    }
    const original = await getOriginalFileFromIdb(document.fileKey);
    if (!original) {
      throw new Error(
        `Could not read ${document.fileName} from this browser. Please upload it again.`
      );
    }
    const formData = new FormData();
    formData.append("kind", kind);
    formData.append("file", original.blob, original.fileName);
    return apiRequest<{ document: { id: string; kind: DocumentKind } }>(
      `/applications/${encodeURIComponent(applicationId)}/documents`,
      { method: "POST", body: formData }
    );
  },

  deleteApplicationDocument(documentId: string) {
    return apiRequest<void>(
      `/applications/documents/${encodeURIComponent(documentId)}`,
      { method: "DELETE" }
    );
  },

  async submitApplication(
    draft: OwnerRegistrationDraft,
    user: AuthUser,
    documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>
  ): Promise<MemberAccount> {
    const applicationInput = {
      ownerName: draft.ownerName,
      phone: draft.phone,
      hostelName: draft.hostelName,
      hostelCategory: draft.hostelCategory,
      bedCapacity: draft.bedCapacity,
      subscriptionTier: draft.subscriptionTier ?? "ORDINARY_ANNUAL",
      district: inferDistrictFromArea(draft.area, draft.district),
      area: draft.area,
      address: draft.address,
      pinCode: draft.pinCode,
    };
    const { items } = await apiRequest<{ items: BackendApplication[] }>(
      "/applications/mine"
    );
    let application = items.find(
      (item) =>
        item.applicationStatus === "PAYMENT_PENDING" &&
        item.hostelName === applicationInput.hostelName &&
        item.subscriptionTier === applicationInput.subscriptionTier
    );

    if (!application) {
      const response = await apiRequest<{ application: BackendApplication }>(
        "/applications",
        { method: "POST", body: JSON.stringify(applicationInput) }
      );
      application = response.application;
    }

    const applicationId = application.id ?? application._id;
    if (!applicationId) throw new Error("The API returned no application ID.");
    const uploaded = await apiRequest<{
      items: Array<{ id: string; kind: DocumentKind }>;
    }>(`/applications/${encodeURIComponent(applicationId)}/documents`);
    const uploadedKinds = new Set(uploaded.items.map((item) => item.kind));

    for (const kind of ["passportPhoto", "nameBoardPhoto", "aadhaarCard"] as const) {
      if (uploadedKinds.has(kind)) continue;
      const document = documents[kind];
      if (!document) {
        throw new Error(`The original ${kind} file is unavailable. Please upload it again.`);
      }
      await this.uploadApplicationDocument(applicationId, kind, document);
    }

    return mapBackendApplication(application, user, documents);
  },

};

export interface BackendApplication {
  id?: string;
  _id?: string;
  user?: string | {
    _id?: string;
    id?: string;
    memberIdNumber?: string;
    role?: AuthUser["role"];
    profilePhotoDocument?: string;
    createdAt?: string;
  } | null;
  applicationRef: string;
  ownerName: string;
  phone: string;
  email: string;
  hostelName: string;
  hostelCategory?: "MENS" | "WOMENS";
  bedCapacity: number;
  subscriptionTier: "ORDINARY_ANNUAL" | "ELITE_LIFETIME";
  district: string;
  area: string;
  address: string;
  pinCode: string;
  applicationStatus: MemberAccount["applicationStatus"];
  paymentStatus: MemberAccount["paymentStatus"];
  membershipStatus: MemberAccount["membershipStatus"];
  submittedAt?: string;
  paidAt?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  membershipNumber?: string;
  validityDate?: string;
  amountPaidPaise?: number;
  documents?: Array<{
    id: string;
    kind: DocumentKind;
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
  }>;
}

export function mapApplicationForAdmin(application: BackendApplication): MemberAccount {
  return mapBackendApplication(application, {
    id: applicationUserId(application),
    email: application.email,
    ownerName: application.ownerName,
    phone: application.phone,
    role: "MEMBER",
  });
}

function applicationUserId(application: BackendApplication): string {
  return typeof application.user === "string"
    ? application.user
    : application.user?.id ?? application.user?._id ?? "";
}

export function mapBackendApplication(
  application: BackendApplication,
  user?: AuthUser,
  documents: Partial<Record<DocumentKind, UploadedDocumentMeta>> = {}
): MemberAccount {
  const applicationId = application.id ?? application._id;
  const linkedUserId = applicationUserId(application);
  const resolvedUserId = user?.id ?? linkedUserId;
  if (!applicationId || !resolvedUserId) {
    throw new Error("The API returned an application without its required IDs.");
  }
  const applicationUser =
    typeof application.user === "object" ? application.user : undefined;
  const associationRole =
    applicationUser?.role === "AREA_ADMIN" || user?.role === "AREA_ADMIN"
      ? "AREA_ADMIN"
      : "MEMBER";
  const submittedAt = application.submittedAt ?? new Date().toISOString();
  const mappedDocuments = { ...documents };
  const labels: Record<DocumentKind, string> = {
    passportPhoto: "Owner Passport Photo",
    nameBoardPhoto: "Hostel Building Name Board",
    aadhaarCard: "Aadhaar Card",
    hostelLicence: "Hostel Licence",
  };
  for (const document of application.documents ?? []) {
    mappedDocuments[document.kind] = {
      ...(mappedDocuments[document.kind] ?? {}),
      kind: document.kind,
      label:
        mappedDocuments[document.kind]?.label ?? labels[document.kind],
      fileName:
        mappedDocuments[document.kind]?.fileName ?? document.originalName,
      fileSize: mappedDocuments[document.kind]?.fileSize ?? document.size,
      mimeType:
        mappedDocuments[document.kind]?.mimeType ?? document.mimeType,
      uploadedAt:
        mappedDocuments[document.kind]?.uploadedAt ?? document.uploadedAt,
      required:
        mappedDocuments[document.kind]?.required ??
        ["passportPhoto", "nameBoardPhoto", "aadhaarCard"].includes(
          document.kind
        ),
      backendDocumentId: document.id,
    };
  }
  const passportPhoto = application.documents?.find(
    (document) => document.kind === "passportPhoto"
  );
  const profilePhotoDocumentId =
    typeof application.user === "object"
      ? application.user?.profilePhotoDocument
      : undefined;
  return {
    id: resolvedUserId,
    memberIdNumber:
      user?.memberIdNumber ??
      (typeof application.user === "string"
        ? undefined
        : application.user?.memberIdNumber),
    backendUserId: linkedUserId,
    backendApplicationId: applicationId,
    applicationRef: application.applicationRef,
    membershipNumber: application.membershipNumber,
    subscriptionTier: application.subscriptionTier,
    ownerName: application.ownerName,
    role: associationRole,
    ownerPhoto:
      mappedDocuments.passportPhoto?.previewUrl ?? "/images/user-icon.webp",
    ownerPhotoDocumentId: passportPhoto?.id,
    profilePhotoDocumentId,
    profilePhotoUrl: user?.profilePhotoUrl
      ? apiUrl(user.profilePhotoUrl)
      : profilePhotoDocumentId && resolvedUserId
        ? apiUrl(
            `/admin/profile-photos/${encodeURIComponent(resolvedUserId)}?v=${encodeURIComponent(profilePhotoDocumentId)}`
          )
        : undefined,
    phone: application.phone,
    email: application.email,
    hostelName: application.hostelName,
    hostelCategory: application.hostelCategory,
    bedCapacity: application.bedCapacity,
    district: application.district,
    area: application.area,
    address: application.address,
    pinCode: application.pinCode,
    applicationStatus: application.applicationStatus,
    paymentStatus: application.paymentStatus,
    membershipStatus: application.membershipStatus,
    registrationDate:
      (applicationUser?.createdAt ?? user?.createdAt)?.slice(0, 10) ?? "",
    submittedAt,
    paidAt: application.paidAt,
    approvedAt: application.reviewedAt,
    validityDate: application.validityDate,
    rejectionReason: application.rejectionReason,
    amountPaid: application.amountPaidPaise
      ? application.amountPaidPaise / 100
      : undefined,
    documents: mappedDocuments,
  };
}

import { generateNextMemberId } from "@/lib/portalHelpers";
import { mockAreas } from "@/data/mockAreas";
import type {
  DocumentKind,
  HostelLicenseRecord,
  LicenseType,
  MemberAccount,
  OwnerRegistrationDraft,
  UploadedDocumentMeta,
} from "@/types/portal";

export function generateApplicationRef(
  existingMembers: Pick<MemberAccount, "applicationRef" | "membershipNumber">[] = []
): string {
  return generateNextMemberId(existingMembers);
}

function inferDistrictFromArea(area: string, explicitDistrict?: string): string {
  if (explicitDistrict) return explicitDistrict;
  const matched = mockAreas.find(
    (a) => a.name.toLowerCase() === area.toLowerCase()
  );
  if (matched) return matched.districtName;
  if (area.includes("–")) {
    return area.split("–")[0].trim();
  }
  return "Chennai";
}

export const membershipService = {
  createPendingApplication(
    draft: OwnerRegistrationDraft,
    documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>,
    existingMembers: Pick<MemberAccount, "applicationRef" | "membershipNumber">[] = [],
    initialLicenses?: Partial<Record<LicenseType, HostelLicenseRecord>>
  ): MemberAccount {
    const nowIso = new Date().toISOString();
    return {
      id: `member-${Date.now()}`,
      applicationRef: generateApplicationRef(existingMembers),
      ownerName: draft.ownerName,
      ownerPhoto:
        documents.passportPhoto?.previewUrl || "/images/user-icon.webp",
      phone: draft.phone,
      email: draft.email,
      hostelName: draft.hostelName,
      hostelCategory: draft.hostelCategory,
      bedCapacity: draft.bedCapacity,
      subscriptionTier: draft.subscriptionTier ?? "ORDINARY_ANNUAL",
      district: inferDistrictFromArea(draft.area, draft.district),
      area: draft.area,
      address: draft.address,
      pinCode: draft.pinCode,
      applicationStatus: "PAYMENT_PENDING",
      paymentStatus: "UNPAID",
      membershipStatus: "INACTIVE",
      registrationDate: nowIso.slice(0, 10),
      submittedAt: nowIso,
      documents,
      licenses: initialLicenses,
    };
  },

  sanitizeMemberForStorage(member: MemberAccount): MemberAccount {
    const safeDocuments: Partial<Record<DocumentKind, UploadedDocumentMeta>> = {};
    for (const [key, doc] of Object.entries(member.documents)) {
      if (!doc) continue;
      const kind = key as DocumentKind;
      // Preserve persistent Data URL / asset previews and document metadata across tabs and reloads
      const persistablePreview =
        doc.previewUrl && !doc.previewUrl.startsWith("blob:")
          ? doc.previewUrl
          : undefined;

      safeDocuments[kind] = {
        kind: doc.kind,
        label: doc.label,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        uploadedAt: doc.uploadedAt,
        required: doc.required,
        ...(doc.fileKey ? { fileKey: doc.fileKey } : {}),
        ...(doc.expiryDate ? { expiryDate: doc.expiryDate } : {}),
        ...(persistablePreview ? { previewUrl: persistablePreview } : {}),
      };
    }

    const safeOwnerPhoto =
      member.ownerPhoto && !member.ownerPhoto.startsWith("blob:")
        ? member.ownerPhoto
        : "/images/user-icon.webp";

    return {
      ...member,
      ownerPhoto: safeOwnerPhoto,
      documents: safeDocuments,
    };
  },
};

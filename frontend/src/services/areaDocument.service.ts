import { getDaysRemaining } from "@/lib/licenseHelpers";
import type {
  AreaAdminDocumentEffectiveStatus,
  AreaAdminDocumentRecord,
  LicenseType,
} from "@/types/portal";

export const AREA_DOC_STATUS_LABELS: Record<
  AreaAdminDocumentEffectiveStatus,
  string
> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
};

export function computeAreaDocEffectiveStatus(
  doc: Pick<AreaAdminDocumentRecord, "status" | "expiryDate">
): AreaAdminDocumentEffectiveStatus {
  if (doc.status === "PENDING") return "PENDING";
  if (doc.status === "REJECTED") return "REJECTED";
  const remaining = getDaysRemaining(doc.expiryDate);
  if (remaining !== null && remaining < 0) {
    return "EXPIRED";
  }
  return "APPROVED";
}

export interface AreaAdminDocUploadInput {
  area?: string;
  documentName: string;
  licenseType?: LicenseType | "OTHER";
  licenseNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileKey?: string;
  previewUrl?: string;
  notes?: string;
}

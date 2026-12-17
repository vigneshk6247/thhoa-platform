import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { AREA_DOC_STATUS_LABELS } from "@/services/areaDocument.service";
import type { AreaAdminDocumentEffectiveStatus } from "@/types/portal";
import { Badge } from "@/components/ui/badge";

export function AreaDocStatusBadge({
  status,
}: {
  status: AreaAdminDocumentEffectiveStatus;
}) {
  const label = AREA_DOC_STATUS_LABELS[status];

  switch (status) {
    case "APPROVED":
      return (
        <Badge variant="teal">
          <CheckCircle2 className="h-3 w-3" />
          <span>{label}</span>
        </Badge>
      );
    case "PENDING":
      return (
        <Badge variant="gold">
          <Clock className="h-3 w-3" />
          <span>{label}</span>
        </Badge>
      );
    case "REJECTED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
          <XCircle className="h-3 w-3" />
          <span>{label}</span>
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800">
          <XCircle className="h-3 w-3" />
          <span>{label}</span>
        </span>
      );
  }
}

export function toPreviewableLicenseRecord(
  doc: import("@/types/portal").AreaAdminDocumentRecord,
  effective: AreaAdminDocumentEffectiveStatus
): import("@/types/portal").HostelLicenseRecord {
  return {
    type:
      doc.licenseType && doc.licenseType !== "OTHER"
        ? doc.licenseType
        : "FSSAI",
    label: doc.documentName,
    licenseNumber: doc.licenseNumber,
    issueDate: doc.issueDate,
    expiryDate: doc.expiryDate,
    fileName: doc.fileName,
    fileSize: doc.fileSize,
    mimeType: doc.mimeType,
    fileKey: doc.fileKey,
    backendDocumentId: doc.backendDocumentId,
    backendDownloadPath: doc.backendDownloadPath,
    previewUrl: doc.previewUrl,
    uploadedAt: doc.submissionDate,
    approvalStatus:
      effective === "PENDING"
        ? doc.isRenewal
          ? "PENDING_RENEWAL_APPROVAL"
          : "PENDING_APPROVAL"
        : effective === "REJECTED"
          ? "REJECTED"
          : "APPROVED",
    approvedByName: doc.reviewedByName,
    approvedByRole: doc.reviewedByRole,
    approvedAt: doc.reviewedAt,
    rejectionReason: doc.rejectionReason,
    history: [],
  };
}

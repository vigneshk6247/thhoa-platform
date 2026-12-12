import { getDaysRemaining } from "@/lib/licenseHelpers";
import { mockAdminAccounts } from "@/data/mockAreaExecutives";
import type {
  AdminUser,
  AreaAdminDocumentEffectiveStatus,
  AreaAdminDocumentHistoryEntry,
  AreaAdminDocumentRecord,
  LicenseType,
  MemberNotification,
} from "@/types/portal";

/**
 * AREA ADMIN DOCUMENTS SERVICE (Frontend Demo Mode)
 * -------------------------------------------------------------------------
 * Separates Area Admin document workflows and notification generation from UI
 * components.
 *
 * Future Backend Integration Points:
 * - Replace `createAreaDocumentRecord` -> POST /api/area-admin/documents
 * - Replace `renewAreaDocumentRecord`  -> POST /api/area-admin/documents/:id/renew
 * - Replace `reviewAreaDocumentRecord` -> PATCH /api/admin/area-documents/:id/review
 */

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

export const areaDocumentService = {
  createAreaDocumentRecord(
    admin: AdminUser,
    input: AreaAdminDocUploadInput
  ): AreaAdminDocumentRecord {
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);
    const docId = `area-doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const historyEntry: AreaAdminDocumentHistoryEntry = {
      id: `hist-${docId}-1`,
      action: "UPLOADED",
      documentName: input.documentName.trim(),
      licenseNumber: input.licenseNumber?.trim() || undefined,
      issueDate: input.issueDate || undefined,
      expiryDate: input.expiryDate || undefined,
      fileName: input.fileName,
      mimeType: input.mimeType,
      fileKey: input.fileKey,
      previewUrl: input.previewUrl,
      submittedAt: nowIso,
      actorName: admin.name,
      actorRole: admin.role,
    };

    return {
      id: docId,
      areaAdminId: admin.id,
      areaAdminName: admin.name,
      areaAdminEmail: admin.email,
      assignedArea: admin.assignedArea,
      documentName: input.documentName.trim(),
      licenseType: input.licenseType ?? "OTHER",
      licenseNumber: input.licenseNumber?.trim() || undefined,
      issueDate: input.issueDate || undefined,
      expiryDate: input.expiryDate || undefined,
      submissionDate: today,
      fileName: input.fileName,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      fileKey: input.fileKey,
      previewUrl: input.previewUrl,
      status: "PENDING",
      isRenewal: false,
      notes: input.notes?.trim() || undefined,
      history: [historyEntry],
    };
  },

  renewAreaDocumentRecord(
    existing: AreaAdminDocumentRecord,
    admin: AdminUser,
    input: AreaAdminDocUploadInput
  ): AreaAdminDocumentRecord {
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);

    const historyEntry: AreaAdminDocumentHistoryEntry = {
      id: `hist-${existing.id}-${Date.now()}`,
      action: "RENEWED",
      documentName: input.documentName.trim() || existing.documentName,
      licenseNumber: input.licenseNumber?.trim() || existing.licenseNumber,
      issueDate: input.issueDate || undefined,
      expiryDate: input.expiryDate || undefined,
      fileName: input.fileName,
      mimeType: input.mimeType,
      fileKey: input.fileKey,
      previewUrl: input.previewUrl,
      submittedAt: nowIso,
      actorName: admin.name,
      actorRole: admin.role,
    };

    return {
      ...existing,
      areaAdminId: admin.id,
      areaAdminName: admin.name,
      areaAdminEmail: admin.email,
      assignedArea: admin.assignedArea,
      documentName: input.documentName.trim() || existing.documentName,
      licenseType: input.licenseType ?? existing.licenseType,
      licenseNumber: input.licenseNumber?.trim() || existing.licenseNumber,
      issueDate: input.issueDate || existing.issueDate,
      expiryDate: input.expiryDate || existing.expiryDate,
      submissionDate: today,
      fileName: input.fileName,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      fileKey: input.fileKey,
      previewUrl: input.previewUrl,
      status: "PENDING",
      isRenewal: true,
      rejectionReason: undefined,
      notes: input.notes?.trim() || existing.notes,
      history: [historyEntry, ...existing.history],
    };
  },

  reviewAreaDocumentRecord(
    existing: AreaAdminDocumentRecord,
    reviewer: AdminUser,
    decision: "APPROVED" | "REJECTED",
    rejectionReason?: string
  ): AreaAdminDocumentRecord {
    const nowIso = new Date().toISOString();
    const cleanReason =
      decision === "REJECTED"
        ? rejectionReason?.trim() ||
          "Document verification failed; please upload a clear, valid copy."
        : undefined;

    const entry: AreaAdminDocumentHistoryEntry = {
      id: `hist-rev-${existing.id}-${Date.now()}`,
      action: decision,
      documentName: existing.documentName,
      licenseNumber: existing.licenseNumber,
      issueDate: existing.issueDate,
      expiryDate: existing.expiryDate,
      fileName: existing.fileName,
      mimeType: existing.mimeType,
      fileKey: existing.fileKey,
      previewUrl: existing.previewUrl,
      submittedAt: existing.submissionDate,
      actorName: reviewer.name,
      actorRole: "SUPER_ADMIN",
      reviewedAt: nowIso,
      rejectionReason: cleanReason,
    };

    return {
      ...existing,
      status: decision,
      reviewedByName: reviewer.name,
      reviewedByRole: "SUPER_ADMIN",
      reviewedAt: nowIso,
      rejectionReason: cleanReason,
      history: [entry, ...existing.history],
    };
  },

  /**
   * Builds notifications for BOTH Super Admins and Admins whenever an Area Admin
   * uploads or renews a license/document.
   */
  buildSubmissionNotificationsForAdmins(
    doc: AreaAdminDocumentRecord,
    isRenewal: boolean,
    officialAdmins: Pick<AdminUser, "id" | "role">[] = mockAdminAccounts
  ): MemberNotification[] {
    const stamp = Date.now();
    const actionVerb = isRenewal ? "renewed" : "uploaded";
    const titlePrefix = isRenewal
      ? "Area Admin License Renewed"
      : "Area Admin Document Uploaded";

    return officialAdmins.map((official) => ({
      id: `notif-area-doc-${doc.id}-${official.id}-${stamp}`,
      title: `${titlePrefix} — ${doc.documentName}`,
      message: `${doc.areaAdminName} (${doc.assignedArea}) ${actionVerb} "${doc.documentName}"${
        doc.licenseNumber ? ` (No: ${doc.licenseNumber})` : ""
      } on ${doc.submissionDate}. Approval Status: Pending.`,
      timestamp: "Just now",
      notificationDate: doc.submissionDate,
      read: false,
      type: "info",
      area: doc.assignedArea,
      targetAdminId: official.id,
      targetRole: official.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN",
      category: "AREA_ADMIN_DOCUMENT",
      areaAdminDocId: doc.id,
      areaAdminName: doc.areaAdminName,
      documentName: doc.documentName,
      submissionDate: doc.submissionDate,
      documentApprovalStatus: "PENDING",
      isRenewalSubmission: isRenewal,
      licenseExpiryDate: doc.expiryDate,
    }));
  },

  /**
   * Builds status notification for the Area Admin (and Admins if helpful)
   * when Super Admin approves or rejects an Area Admin document.
   */
  buildReviewNotificationForAreaAdmin(
    doc: AreaAdminDocumentRecord,
    reviewerName: string,
    decision: "APPROVED" | "REJECTED"
  ): MemberNotification {
    const today = new Date().toISOString().slice(0, 10);
    return {
      id: `notif-area-doc-rev-${doc.id}-${Date.now()}`,
      title:
        decision === "APPROVED"
          ? `Document Approved — ${doc.documentName}`
          : `Document Rejected — ${doc.documentName}`,
      message:
        decision === "APPROVED"
          ? `Super Admin (${reviewerName}) approved your "${doc.documentName}" submitted on ${doc.submissionDate}.`
          : `Super Admin (${reviewerName}) rejected your "${doc.documentName}" submitted on ${doc.submissionDate}: ${doc.rejectionReason ?? "Please re-submit."}`,
      timestamp: "Just now",
      notificationDate: today,
      read: false,
      type: decision === "APPROVED" ? "success" : "warning",
      area: doc.assignedArea,
      targetAdminId: doc.areaAdminId,
      targetRole: "AREA_EXECUTIVE",
      category: "AREA_ADMIN_DOCUMENT",
      areaAdminDocId: doc.id,
      areaAdminName: doc.areaAdminName,
      documentName: doc.documentName,
      submissionDate: doc.submissionDate,
      documentApprovalStatus: decision,
    };
  },
};

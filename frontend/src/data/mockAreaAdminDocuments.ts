import { relativeIsoDate } from "@/lib/licenseHelpers";
import type { AdminUser, AreaAdminDocumentRecord } from "@/types/portal";

/**
 * TEMPORARY FRONTEND MOCK DATA
 * -------------------------------------------------------------------------
 * This file contains temporary mock records used to demonstrate the complete
 * Area Admin "My Documents" & Super Admin review workflow (Pending, Approved,
 * Rejected, Expired) in frontend-only demo mode.
 *
 * Future Backend Integration Point:
 * Replace usages of `mockAreaAdminDocuments` and `createStarterAreaAdminDocuments`
 * with API queries in `@/services/areaDocument.service.ts`.
 */

export function createStarterAreaAdminDocuments(
  admin: Pick<AdminUser, "id" | "name" | "email" | "assignedArea">
): AreaAdminDocumentRecord[] {
  const areaLabel = admin.assignedArea || "Chennai – Thoraipakkam / OMR";
  const prefix = admin.id.replace(/[^a-z0-9]/gi, "").slice(0, 12) || "area";

  const pendingDate = relativeIsoDate(-1);
  const approvedIssue = relativeIsoDate(-45);
  const approvedExpiry = relativeIsoDate(320);
  const rejectedDate = relativeIsoDate(-4);
  const expiredIssue = relativeIsoDate(-380);
  const expiredDate = relativeIsoDate(-15);

  return [
    {
      id: `area-doc-${prefix}-pending`,
      areaAdminId: admin.id,
      areaAdminName: admin.name,
      areaAdminEmail: admin.email,
      assignedArea: areaLabel,
      documentName: "Fire & Safety Certificate",
      licenseType: "FIRE_SAFETY",
      licenseNumber: "TN-FIRE-AREA-2026-104",
      issueDate: relativeIsoDate(-3),
      expiryDate: relativeIsoDate(362),
      submissionDate: pendingDate,
      fileName: "fire-safety-renewal-2026.jpg",
      fileSize: 264000,
      mimeType: "image/jpeg",
      previewUrl: "/images/post2.jpeg",
      status: "PENDING",
      isRenewal: true,
      notes: "Annual Fire & Safety renewal certificate submitted for Super Admin review.",
      isMockData: true,
      history: [
        {
          id: `hist-${prefix}-pend-1`,
          action: "RENEWED",
          documentName: "Fire & Safety Certificate",
          licenseNumber: "TN-FIRE-AREA-2026-104",
          issueDate: relativeIsoDate(-3),
          expiryDate: relativeIsoDate(362),
          fileName: "fire-safety-renewal-2026.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/post2.jpeg",
          submittedAt: `${pendingDate}T10:15:00.000Z`,
          actorName: admin.name,
          actorRole: "AREA_ADMIN",
        },
        {
          id: `hist-${prefix}-pend-0`,
          action: "APPROVED",
          documentName: "Fire & Safety Certificate",
          licenseNumber: "TN-FIRE-AREA-2025-104",
          issueDate: relativeIsoDate(-368),
          expiryDate: relativeIsoDate(-3),
          fileName: "fire-safety-2025.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/post1.jpeg",
          submittedAt: `${relativeIsoDate(-366)}T09:00:00.000Z`,
          actorName: "G. Karthick",
          actorRole: "SUPER_ADMIN",
          reviewedAt: `${relativeIsoDate(-365)}T14:30:00.000Z`,
        },
      ],
    },
    {
      id: `area-doc-${prefix}-approved`,
      areaAdminId: admin.id,
      areaAdminName: admin.name,
      areaAdminEmail: admin.email,
      assignedArea: areaLabel,
      documentName: "Building Stability Certificate",
      licenseType: "BUILDING_STABILITY",
      licenseNumber: "TN-BLD-AREA-2026-208",
      issueDate: approvedIssue,
      expiryDate: approvedExpiry,
      submissionDate: relativeIsoDate(-44),
      fileName: "building-stability-approved.jpg",
      fileSize: 295000,
      mimeType: "image/jpeg",
      previewUrl: "/images/tem1.png",
      status: "APPROVED",
      isRenewal: false,
      reviewedByName: "G. Karthick",
      reviewedByRole: "SUPER_ADMIN",
      reviewedAt: `${relativeIsoDate(-42)}T16:10:00.000Z`,
      notes: "PWD structural stability endorsement verified and approved.",
      isMockData: true,
      history: [
        {
          id: `hist-${prefix}-app-2`,
          action: "APPROVED",
          documentName: "Building Stability Certificate",
          licenseNumber: "TN-BLD-AREA-2026-208",
          issueDate: approvedIssue,
          expiryDate: approvedExpiry,
          fileName: "building-stability-approved.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/tem1.png",
          submittedAt: `${relativeIsoDate(-44)}T11:00:00.000Z`,
          actorName: "G. Karthick",
          actorRole: "SUPER_ADMIN",
          reviewedAt: `${relativeIsoDate(-42)}T16:10:00.000Z`,
        },
        {
          id: `hist-${prefix}-app-1`,
          action: "UPLOADED",
          documentName: "Building Stability Certificate",
          licenseNumber: "TN-BLD-AREA-2026-208",
          issueDate: approvedIssue,
          expiryDate: approvedExpiry,
          fileName: "building-stability-approved.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/tem1.png",
          submittedAt: `${relativeIsoDate(-44)}T11:00:00.000Z`,
          actorName: admin.name,
          actorRole: "AREA_ADMIN",
        },
      ],
    },
    {
      id: `area-doc-${prefix}-rejected`,
      areaAdminId: admin.id,
      areaAdminName: admin.name,
      areaAdminEmail: admin.email,
      assignedArea: areaLabel,
      documentName: "Sanitary Certificate",
      licenseType: "SANITARY",
      licenseNumber: "TN-SAN-AREA-2026-077",
      issueDate: relativeIsoDate(-6),
      expiryDate: relativeIsoDate(359),
      submissionDate: rejectedDate,
      fileName: "sanitary-cert-scan.jpg",
      fileSize: 198000,
      mimeType: "image/jpeg",
      previewUrl: "/images/post1.jpeg",
      status: "REJECTED",
      isRenewal: false,
      reviewedByName: "G. Karthick",
      reviewedByRole: "SUPER_ADMIN",
      reviewedAt: `${relativeIsoDate(-3)}T12:40:00.000Z`,
      rejectionReason:
        "Municipal Health Officer signature and seal at the bottom are cropped. Please re-upload a clear full-page scan.",
      isMockData: true,
      history: [
        {
          id: `hist-${prefix}-rej-2`,
          action: "REJECTED",
          documentName: "Sanitary Certificate",
          licenseNumber: "TN-SAN-AREA-2026-077",
          issueDate: relativeIsoDate(-6),
          expiryDate: relativeIsoDate(359),
          fileName: "sanitary-cert-scan.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/post1.jpeg",
          submittedAt: `${rejectedDate}T09:30:00.000Z`,
          actorName: "G. Karthick",
          actorRole: "SUPER_ADMIN",
          reviewedAt: `${relativeIsoDate(-3)}T12:40:00.000Z`,
          rejectionReason:
            "Municipal Health Officer signature and seal at the bottom are cropped. Please re-upload a clear full-page scan.",
        },
        {
          id: `hist-${prefix}-rej-1`,
          action: "UPLOADED",
          documentName: "Sanitary Certificate",
          licenseNumber: "TN-SAN-AREA-2026-077",
          issueDate: relativeIsoDate(-6),
          expiryDate: relativeIsoDate(359),
          fileName: "sanitary-cert-scan.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/post1.jpeg",
          submittedAt: `${rejectedDate}T09:30:00.000Z`,
          actorName: admin.name,
          actorRole: "AREA_ADMIN",
        },
      ],
    },
    {
      id: `area-doc-${prefix}-expired`,
      areaAdminId: admin.id,
      areaAdminName: admin.name,
      areaAdminEmail: admin.email,
      assignedArea: areaLabel,
      documentName: "FSSAI License",
      licenseType: "FSSAI",
      licenseNumber: "TN-FSSAI-AREA-2025-312",
      issueDate: expiredIssue,
      expiryDate: expiredDate,
      submissionDate: relativeIsoDate(-378),
      fileName: "fssai-license-expired.jpg",
      fileSize: 224000,
      mimeType: "image/jpeg",
      previewUrl: "/images/post1.jpeg",
      status: "APPROVED",
      isRenewal: false,
      reviewedByName: "G. Karthick",
      reviewedByRole: "SUPER_ADMIN",
      reviewedAt: `${relativeIsoDate(-375)}T15:00:00.000Z`,
      notes: "License validity elapsed 15 days ago — submit renewed FSSAI certificate.",
      isMockData: true,
      history: [
        {
          id: `hist-${prefix}-exp-1`,
          action: "APPROVED",
          documentName: "FSSAI License",
          licenseNumber: "TN-FSSAI-AREA-2025-312",
          issueDate: expiredIssue,
          expiryDate: expiredDate,
          fileName: "fssai-license-expired.jpg",
          mimeType: "image/jpeg",
          previewUrl: "/images/post1.jpeg",
          submittedAt: `${relativeIsoDate(-378)}T10:00:00.000Z`,
          actorName: "G. Karthick",
          actorRole: "SUPER_ADMIN",
          reviewedAt: `${relativeIsoDate(-375)}T15:00:00.000Z`,
        },
      ],
    },
  ];
}

/**
 * Initial mock submissions visible to Super Admins & Admins right out of the box
 * to demonstrate Pending, Approved, Rejected, and Expired Area Admin document workflows.
 */
export const mockAreaAdminDocuments: AreaAdminDocumentRecord[] =
  createStarterAreaAdminDocuments({
    id: "demo-area-exec-omr",
    name: "M. Aravind (Area Executive Demo)",
    email: "aravind.omr@tnhoa.in",
    assignedArea: "Chennai – Thoraipakkam / OMR",
  });

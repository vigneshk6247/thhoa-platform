"use client";

import { useState } from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { toast } from "sonner";
import { formatDisplayDate } from "@/lib/portalHelpers";
import { apiDownload } from "@/services/api-client";
import type {
  DocumentKind,
  HostelLicenseRecord,
  MemberAccount,
  UploadedDocumentMeta,
} from "@/types/portal";
import {
  downloadLicenseArtifact,
  LicensePreviewModal,
} from "@/components/licenses/LicensePreviewModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DOCUMENT_LABELS: Record<DocumentKind, string> = {
  passportPhoto: "Passport Photo",
  nameBoardPhoto: "Hostel Name Board",
  aadhaarCard: "Aadhaar Card",
  hostelLicence: "Hostel Licence",
};

async function openMemberDocument(document: UploadedDocumentMeta) {
  if (!document.backendDocumentId) {
    toast.error(`${document.label} has no stored document reference.`);
    return;
  }
  const popup = window.open("about:blank", "_blank");
  if (!popup) {
    toast.info("Please allow popups to view this document.");
    return;
  }
  try {
    const blob = await apiDownload(
      `/applications/documents/${encodeURIComponent(document.backendDocumentId)}/download`
    );
    const url = URL.createObjectURL(blob);
    popup.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    popup.close();
    toast.error(error instanceof Error ? error.message : "Could not open this document.");
  }
}

export function AreaMemberDocuments({ member }: { member: MemberAccount }) {
  const [previewLicense, setPreviewLicense] =
    useState<HostelLicenseRecord | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const documents = (Object.entries(member.documents) as [
    DocumentKind,
    UploadedDocumentMeta,
  ][]).filter(([, document]) => Boolean(document?.backendDocumentId));
  const licenses = Object.values(member.licenses ?? {}).filter(
    (license): license is HostelLicenseRecord => Boolean(license)
  );

  const showLicense = (license: HostelLicenseRecord) => {
    setPreviewLicense(license);
    setPreviewOpen(true);
  };

  return (
    <section className="space-y-4 border-t border-[#E5E7EB] pt-5">
      <div>
        <h3 className="font-heading text-base font-extrabold text-[#101E32]">
          Member Documents &amp; Licenses
        </h3>
        <p className="mt-1 text-xs text-[#687586]">
          Private records are available only for members within your assigned areas.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <h4 className="inline-flex items-center gap-2 text-sm font-bold text-[#101E32]">
            <FileText className="h-4 w-4 text-[#147D78]" />
            Registration Documents
          </h4>
          {documents.length === 0 ? (
            <p className="mt-3 text-xs text-[#687586]">No uploaded member documents.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E5E7EB]">
              {documents.map(([kind, document]) => (
                <li
                  key={document.backendDocumentId}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#101E32]">
                      {DOCUMENT_LABELS[kind]}
                    </p>
                    <p className="max-w-[240px] truncate text-[11px] text-[#687586]">
                      {document.fileName}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void openMemberDocument(document)}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <h4 className="inline-flex items-center gap-2 text-sm font-bold text-[#101E32]">
            <FileText className="h-4 w-4 text-[#147D78]" />
            Hostel Licenses
          </h4>
          {licenses.length === 0 ? (
            <p className="mt-3 text-xs text-[#687586]">No licenses are on file.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E5E7EB]">
              {licenses.map((license) => (
                <li
                  key={license.backendLicenseId ?? license.type}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#101E32]">{license.label}</p>
                    <p className="text-[11px] text-[#687586]">
                      {license.licenseNumber || "Number unavailable"}
                      {license.expiryDate ? ` • Expires ${formatDisplayDate(license.expiryDate) || license.expiryDate}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={license.approvalStatus === "APPROVED" ? "teal" : "muted"}>
                      {license.approvalStatus.replace(/_/g, " ")}
                    </Badge>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!license.backendDocumentId}
                      aria-label={`View ${license.label}`}
                      onClick={() => showLicense(license)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!license.backendDocumentId}
                      aria-label={`Download ${license.label}`}
                      onClick={() => void downloadLicenseArtifact(license)}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <LicensePreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        license={previewLicense}
        ownerName={member.ownerName}
        hostelName={member.hostelName}
      />
    </section>
  );
}

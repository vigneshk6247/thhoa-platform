"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  computeLicenseEffectiveStatus,
  getDaysRemaining,
} from "@/lib/licenseHelpers";
import { formatDisplayDate } from "@/lib/portalHelpers";
import { dataUrlToBlob, getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import { apiDownload } from "@/services/api-client";
import type { HostelLicenseRecord } from "@/types/portal";
import { LicenseStatusBadge } from "@/components/licenses/LicenseStatusBadge";
import { Button } from "@/components/ui/button";

async function resolveOriginalBlob(license: HostelLicenseRecord): Promise<{
  blob: Blob;
  fileName: string;
  mimeType: string;
} | null> {
  if (license.backendDocumentId) {
    const blob = await apiDownload(
      license.backendDownloadPath ??
        `/hostels/documents/${encodeURIComponent(license.backendDocumentId)}/download`
    );
    return {
      blob,
      fileName: license.fileName || "document",
      mimeType: blob.type || license.mimeType || "application/octet-stream",
    };
  }

  // Fallback: original uploaded File/Blob in IndexedDB
  if (license.fileKey) {
    const stored = await getOriginalFileFromIdb(license.fileKey);
    if (stored) {
      return {
        blob: stored.blob,
        fileName: stored.fileName || license.fileName || "document",
        mimeType:
          stored.mimeType || license.mimeType || "application/octet-stream",
      };
    }
  }

  // Fallback: base64 Data URL stored on the license record (same format)
  if (license.previewUrl?.startsWith("data:")) {
    const blob = await dataUrlToBlob(license.previewUrl);
    if (blob) {
      return {
        blob,
        fileName: license.fileName || "document",
        mimeType: license.mimeType || blob.type || "application/octet-stream",
      };
    }
  }

  // Final fallback: a matching local image asset, never a placeholder PDF.
  if (
    license.previewUrl?.startsWith("/images/") &&
    license.mimeType?.startsWith("image/")
  ) {
    try {
      const res = await fetch(license.previewUrl);
      if (res.ok) {
        const blob = await res.blob();
        return {
          blob,
          fileName: license.fileName || "certificate.jpg",
          mimeType: blob.type || license.mimeType,
        };
      }
    } catch {
      // Fall through to unavailable
    }
  }

  return null;
}

/**
 * Downloads the exact original uploaded File/Blob preserving extension and MIME type.
 * Never fakes, blanks, or converts formats; shows a clear error when unavailable.
 */
export async function downloadLicenseArtifact(license: HostelLicenseRecord) {
  let resolved: Awaited<ReturnType<typeof resolveOriginalBlob>>;
  try {
    resolved = await resolveOriginalBlob(license);
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Could not download the license document."
    );
    return;
  }
  if (!resolved) {
    toast.error(
      `The original file for "${license.fileName ?? license.label}" is unavailable. Ask the member to upload it again.`
    );
    return;
  }

  const blobUrl = URL.createObjectURL(resolved.blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = resolved.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  toast.success(`Downloaded original file: ${resolved.fileName}`);
}

/**
 * Opens the actual uploaded document (PDF or Image) in a new browser tab.
 */
export async function openLicenseInNewTab(license: HostelLicenseRecord) {
  let resolved: Awaited<ReturnType<typeof resolveOriginalBlob>>;
  try {
    resolved = await resolveOriginalBlob(license);
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Could not open the license document."
    );
    return;
  }
  if (!resolved) {
    toast.error(
      `The original file for "${license.fileName ?? license.label}" is unavailable. Ask the member to upload it again.`
    );
    return;
  }

  const blobUrl = URL.createObjectURL(resolved.blob);
  const win = window.open(blobUrl, "_blank", "noopener,noreferrer");
  if (!win) {
    toast.info("Please allow popups to open the document in a new tab.");
    URL.revokeObjectURL(blobUrl);
    return;
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

export function LicensePreviewModal({
  open,
  onOpenChange,
  license,
  ownerName,
  hostelName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  license: HostelLicenseRecord | null;
  ownerName?: string;
  hostelName?: string;
}) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [resolvedMime, setResolvedMime] = useState<string>("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [previewError, setPreviewError] = useState("");

  useEffect(() => {
    if (!open || !license) return;

    let active = true;
    let objectUrlToRevoke: string | null = null;

    Promise.resolve().then(async () => {
      if (!active) return;
      setLoadingPreview(true);
      setUnavailable(false);
      setResolvedUrl(null);
      setPreviewError("");

      try {
        const resolved = await resolveOriginalBlob(license);
        if (!active) return;

        setLoadingPreview(false);
        if (!resolved) {
          setUnavailable(true);
          return;
        }

        const url = URL.createObjectURL(resolved.blob);
        objectUrlToRevoke = url;
        setResolvedUrl(url);
        setResolvedMime(resolved.mimeType);
      } catch (error) {
        if (!active) return;
        setLoadingPreview(false);
        setUnavailable(true);
        setPreviewError(
          error instanceof Error
            ? error.message
            : "Could not load the license document."
        );
      }
    });

    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [open, license]);

  if (!license) return null;

  const effective = computeLicenseEffectiveStatus(license);
  const remaining = getDaysRemaining(license.expiryDate);
  const activeMime = resolvedMime || license.mimeType || "";
  const isImage = activeMime.startsWith("image/");
  const isPdf = activeMime === "application/pdf";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-[#0B1728]/80 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-[70] max-h-[92vh] w-[95vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                  {license.label}
                </Dialog.Title>
                <LicenseStatusBadge
                  status={effective}
                  remainingDays={remaining}
                />
              </div>
              <p className="mt-1 text-xs text-[#687586]">
                {hostelName ? `${hostelName} • ` : ""}
                {ownerName ?? ""}
              </p>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close license document preview"
                className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <dl className="mt-5 grid gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/60 p-4 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-[#687586]">License Number</dt>
              <dd className="mt-0.5 font-bold text-[#101E32]">
                {license.licenseNumber || "-"}
              </dd>
            </div>
            <div>
              <dt className="text-[#687586]">Issue Date</dt>
              <dd className="mt-0.5 font-semibold text-[#101E32]">
                {formatDisplayDate(license.issueDate) || license.issueDate || "-"}
              </dd>
            </div>
            <div>
              <dt className="text-[#687586]">Expiry Date</dt>
              <dd className="mt-0.5 font-semibold text-[#101E32]">
                {formatDisplayDate(license.expiryDate) || license.expiryDate || "-"}
              </dd>
            </div>
            <div>
              <dt className="text-[#687586]">Original File</dt>
              <dd className="mt-0.5 truncate font-semibold text-[#147D78]">
                {license.fileName || "Not uploaded"}
              </dd>
            </div>
          </dl>

          {license.approvedByName && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#147D78]/30 bg-[#147D78]/5 px-4 py-2.5 text-xs text-[#172B43]">
              <ShieldCheck className="h-4 w-4 text-[#147D78]" />
              <span>
                Last approved by <strong>{license.approvedByName}</strong> (
                {license.approvedByRole === "AREA_EXECUTIVE"
                  ? "Area Executive Admin"
                  : "Super Admin"}
                )
                {license.approvedAt
                  ? ` on ${formatDisplayDate(license.approvedAt) || license.approvedAt}`
                  : ""}
              </span>
            </div>
          )}

          {license.rejectionReason && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              <strong>Rejection Reason:</strong> {license.rejectionReason}
            </div>
          )}

          <div className="mt-5 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-3">
            {loadingPreview ? (
              <div className="flex flex-col items-center justify-center py-14 text-xs text-[#687586]">
                <Loader2 className="h-7 w-7 animate-spin text-[#147D78]" />
                <p className="mt-2 font-medium">
                  Loading original document preview...
                </p>
              </div>
            ) : resolvedUrl && isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedUrl}
                alt={license.label}
                className="mx-auto max-h-[56vh] w-auto rounded-xl object-contain"
              />
            ) : resolvedUrl && isPdf ? (
              <iframe
                src={resolvedUrl}
                title={license.label}
                className="h-[56vh] w-full rounded-xl border border-[#E5E7EB] bg-white"
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-14 text-center text-xs text-[#687586]">
                {unavailable ? (
                  <AlertCircle className="h-10 w-10 text-amber-600" />
                ) : (
                  <FileText className="h-10 w-10 text-[#147D78]" />
                )}
                <p className="mt-3 font-semibold text-[#101E32]">
                  {license.fileName || "Document Data Unavailable"}
                </p>
                <p className="mt-1 max-w-md">
                  {previewError ||
                    "The original document is unavailable. Ask the member to upload it again."}
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2.5 border-t border-[#E5E7EB] pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openLicenseInNewTab(license)}
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open in New Tab</span>
            </Button>
            <Button
              type="button"
              variant="gold"
              size="sm"
              onClick={() => downloadLicenseArtifact(license)}
            >
              <Download className="h-4 w-4" />
              <span>Download Original</span>
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

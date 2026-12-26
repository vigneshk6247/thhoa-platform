"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import {
  computeLicenseEffectiveStatus,
  getDaysRemaining,
  getMemberLicenseRecord,
  getRequiredLicenseTypes,
  inferHostelCategory,
  LICENSE_LABELS,
} from "@/lib/licenseHelpers";
import { formatDisplayDate } from "@/lib/portalHelpers";
import {
  getOriginalFileFromIdb,
  saveOriginalFileToIdb,
} from "@/lib/indexedDbFiles";
import type {
  HostelLicenseRecord,
  LicenseType,
  MemberAccount,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { LicenseStatusBadge } from "@/components/licenses/LicenseStatusBadge";
import {
  downloadLicenseArtifact,
  LicensePreviewModal,
  openLicenseInNewTab,
} from "@/components/licenses/LicensePreviewModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ACCEPTED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

async function encodeCompactImagePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.65);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (e) {
        URL.revokeObjectURL(objectUrl);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Decode failed"));
    };
    img.src = objectUrl;
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MemberLicenseSection({
  member: sourceMember,
}: {
  member: MemberAccount;
}) {
  const { submitMemberLicense, hostels } = usePortal();
  const memberOwnerId = sourceMember.backendUserId ?? sourceMember.id;
  const memberHostels = useMemo(
    () => hostels.filter((hostel) => hostel.ownerId === memberOwnerId),
    [hostels, memberOwnerId]
  );
  const [selectedHostelId, setSelectedHostelId] = useState("");
  const selectedHostel =
    memberHostels.find((hostel) => hostel.id === selectedHostelId) ??
    memberHostels.find((hostel) => hostel.isPrimaryBranch) ??
    memberHostels[0];
  const member: MemberAccount = selectedHostel
    ? {
        ...sourceMember,
        hostelName: selectedHostel.name,
        hostelCategory: selectedHostel.category ?? sourceMember.hostelCategory,
        bedCapacity: selectedHostel.bedCapacity,
        district: selectedHostel.district ?? sourceMember.district,
        area: selectedHostel.area,
        address: selectedHostel.address,
        pinCode: selectedHostel.pinCode,
        licenses:
          selectedHostel.licenses ??
          (selectedHostel.isPrimaryBranch ? sourceMember.licenses : {}),
      }
    : sourceMember;
  const category = inferHostelCategory(member);
  const requiredTypes = getRequiredLicenseTypes(category);

  const formSectionRef = useRef<HTMLFormElement>(null);
  const licenseNumberInputRef = useRef<HTMLInputElement>(null);

  const [editingType, setEditingType] = useState<LicenseType | null>(null);
  const [highlightForm, setHighlightForm] = useState(false);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pickedFileMeta, setPickedFileMeta] = useState<{
    fileName: string;
    fileSize: number;
    mimeType: string;
    fileKey?: string;
    previewUrl?: string;
    objectPreviewUrl?: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewLicense, setPreviewLicense] =
    useState<HostelLicenseRecord | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<
    Partial<Record<LicenseType, boolean>>
  >({});

  // Revoke transient object preview URLs cleanly when cleared or unmounted
  useEffect(() => {
    const objUrl = pickedFileMeta?.objectPreviewUrl;
    return () => {
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [pickedFileMeta?.objectPreviewUrl]);

  const populateFormForType = async (type: LicenseType) => {
    const current = getMemberLicenseRecord(member, type);
    setEditingType(type);
    setLicenseNumber(current.licenseNumber ?? "");
    setIssueDate(current.issueDate ?? new Date().toISOString().slice(0, 10));
    setExpiryDate(current.expiryDate ?? "");
    setSelectedFile(null);
    setFormError(null);
    setSubmissionNotice(null);

    let objPreview: string | undefined;
    if (current.fileKey) {
      const stored = await getOriginalFileFromIdb(current.fileKey);
      if (stored) {
        objPreview = URL.createObjectURL(stored.blob);
      }
    }

    setPickedFileMeta(
      current.fileName
        ? {
            fileName: current.fileName,
            fileSize: current.fileSize ?? 0,
            mimeType: current.mimeType ?? "application/octet-stream",
            fileKey: current.fileKey,
            previewUrl: current.previewUrl,
            objectPreviewUrl: objPreview,
          }
        : null
    );
  };

  const openUploadForm = (type: LicenseType) => {
    void populateFormForType(type);
    setHighlightForm(true);

    requestAnimationFrame(() => {
      setTimeout(() => {
        formSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        licenseNumberInputRef.current?.focus();
      }, 60);
    });

    setTimeout(() => setHighlightForm(false), 1800);
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);

    if (!ACCEPTED_MIME.includes(file.type)) {
      setFormError("Unsupported file format. Upload PDF, JPG, JPEG, or PNG.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError("File size must be 5 MB or less.");
      return;
    }

    const objectPreviewUrl = URL.createObjectURL(file);
    let previewUrl: string | undefined;
    if (file.type.startsWith("image/")) {
      try {
        previewUrl = await encodeCompactImagePreview(file);
      } catch {
        previewUrl = undefined;
      }
    }

    setSelectedFile(file);
    setPickedFileMeta({
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      previewUrl,
      objectPreviewUrl,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingType || uploadProgress !== null) return;
    if (!selectedHostel) {
      setFormError("No registered hostel branch was found for this account.");
      return;
    }

    if (licenseNumber.trim().length < 3) {
      setFormError(
        "Please enter a valid license / certificate number (min 3 characters)."
      );
      licenseNumberInputRef.current?.focus();
      return;
    }
    if (!issueDate) {
      setFormError("Please select the license issue date.");
      return;
    }
    if (!expiryDate) {
      setFormError("Please select the license expiry date.");
      return;
    }
    if (expiryDate < issueDate) {
      setFormError("Expiry date must be after the issue date.");
      return;
    }
    if (!pickedFileMeta) {
      setFormError("Please select a PDF, JPG, JPEG, or PNG document to upload.");
      return;
    }

    // Smooth upload simulation (prevents duplicate clicks while saving)
    setFormError(null);
    setUploadProgress(20);
    await new Promise((r) => setTimeout(r, 150));
    setUploadProgress(60);

    let fileKey = pickedFileMeta.fileKey;
    if (selectedFile) {
      fileKey = `lic-${selectedHostel.id}-${editingType}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveOriginalFileToIdb(
        fileKey,
        selectedFile,
        selectedFile.name,
        selectedFile.type
      );
    }

    setUploadProgress(95);
    await new Promise((r) => setTimeout(r, 120));

    const res = await submitMemberLicense(member.id, editingType, selectedHostel.id, {
      licenseNumber: licenseNumber.trim(),
      issueDate,
      expiryDate,
      fileName: pickedFileMeta.fileName,
      fileSize: pickedFileMeta.fileSize,
      mimeType: pickedFileMeta.mimeType,
      fileKey,
      previewUrl: pickedFileMeta.previewUrl,
    });

    setUploadProgress(null);

    if (!res.ok) {
      setFormError(res.error);
      toast.error(res.error);
      return;
    }

    const msg = res.isRenewal
      ? `Submitted ${LICENSE_LABELS[editingType]} renewal (${pickedFileMeta.fileName}). Awaiting Area Executive Admin approval.`
      : `Uploaded ${LICENSE_LABELS[editingType]} (${pickedFileMeta.fileName}) for Super Admin approval.`;
    toast.success(msg);
    setSubmissionNotice(msg);
    setEditingType(null);
    setSelectedFile(null);
  };

  const liveFormPreviewSrc =
    pickedFileMeta?.objectPreviewUrl ?? pickedFileMeta?.previewUrl;

  return (
    <div
      id="licenses"
      className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Statutory License Management
            </h2>
            <Badge variant={category === "WOMENS" ? "goldSolid" : "teal"}>
              {category === "WOMENS"
                ? "Women's Hostel — 5 Licenses Required"
                : "Men's Hostel — 4 Licenses Required"}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[#687586]">
            {category === "WOMENS"
              ? "Includes the 4 common statutory licenses plus Single Window License mandatory for Women's Hostels."
              : "Includes the 4 common statutory licenses (Single Window License applies to Women's Hostels only)."}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {memberHostels.length > 0 && (
            <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-[#687586]">
              Hostel branch
              <select
                value={selectedHostel?.id ?? ""}
                onChange={(event) => {
                  setSelectedHostelId(event.target.value);
                  setEditingType(null);
                  setPickedFileMeta(null);
                  setSelectedFile(null);
                  setSubmissionNotice(null);
                }}
                className="h-10 w-full max-w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold normal-case text-[#101E32] sm:min-w-64"
              >
                {memberHostels.map((hostel) => (
                  <option key={hostel.id} value={hostel.id}>
                    {hostel.name} — {hostel.area}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F2ED] px-3 py-1.5 text-[11px] font-semibold text-[#101E32]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#147D78]" />
            1st-Time: Super Admin • Renewal: Area Executive
          </span>
        </div>
      </div>

      {submissionNotice && !editingType && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#147D78]/35 bg-[#147D78]/8 px-4 py-3 text-xs text-[#101E32]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
          <span>{submissionNotice}</span>
        </div>
      )}

      {/* Smooth-Scroll Upload / Renewal Form */}
      {editingType && (
        <form
          ref={formSectionRef}
          onSubmit={handleSubmit}
          noValidate
          className={cn(
            "rounded-2xl border bg-[#FAF8F4] p-4 sm:p-6 space-y-5 transition-all duration-500",
            highlightForm
              ? "border-[#D6A94F] ring-4 ring-[#D6A94F]/45 shadow-lg"
              : "border-[#147D78]/45"
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3">
            <div>
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                {(() => {
                  const rec = getMemberLicenseRecord(member, editingType);
                  const isRen =
                    rec.approvalStatus === "APPROVED" ||
                    rec.history.some(
                      (h) =>
                        h.action === "APPROVED" || h.action === "RENEWAL_APPROVED"
                    );
                  return isRen
                    ? `Submit Renewal — ${LICENSE_LABELS[editingType]}`
                    : `Upload License — ${LICENSE_LABELS[editingType]}`;
                })()}
              </h3>
              <p className="text-xs text-[#687586]">
                Select PDF, JPG, JPEG, or PNG.                 Original file format is uploaded to this hostel branch for
                administrator review and download.
              </p>
            </div>
            <button
              type="button"
              disabled={uploadProgress !== null}
              onClick={() => setEditingType(null)}
              aria-label="Cancel upload"
              className="rounded-lg p-1 text-[#687586] hover:bg-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="min-w-0">
              <label
                htmlFor="lic-form-type"
                className="mb-1 block text-xs font-bold uppercase text-[#101E32]"
              >
                License Type *
              </label>
              <select
                id="lic-form-type"
                value={editingType}
                disabled={uploadProgress !== null}
                onChange={(e) => {
                  void populateFormForType(e.target.value as LicenseType);
                }}
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
              >
                {requiredTypes.map((t) => (
                  <option key={t} value={t}>
                    {LICENSE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="lic-form-number"
                className="mb-1 block text-xs font-bold uppercase text-[#101E32]"
              >
                License Number *
              </label>
              <Input
                ref={licenseNumberInputRef}
                id="lic-form-number"
                value={licenseNumber}
                disabled={uploadProgress !== null}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g., TN-FIRE-2026-441"
                required
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="lic-form-issue"
                className="mb-1 block text-xs font-bold uppercase text-[#101E32]"
              >
                Issue Date *
              </label>
              <Input
                id="lic-form-issue"
                type="date"
                className="px-3 text-xs sm:text-sm"
                value={issueDate}
                disabled={uploadProgress !== null}
                onChange={(e) => setIssueDate(e.target.value)}
                required
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="lic-form-expiry"
                className="mb-1 block text-xs font-bold uppercase text-[#101E32]"
              >
                Expiry Date *
              </label>
              <Input
                id="lic-form-expiry"
                type="date"
                className="px-3 text-xs sm:text-sm"
                value={expiryDate}
                disabled={uploadProgress !== null}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase text-[#101E32]">
              Document Upload (PDF, JPG, JPEG, PNG) *
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#147D78]/45 bg-white p-4">
              <div className="flex items-center gap-3 min-w-0">
                <UploadCloud className="h-6 w-6 shrink-0 text-[#147D78]" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#101E32]">
                    {pickedFileMeta
                      ? pickedFileMeta.fileName
                      : "Select PDF, JPG, JPEG, or PNG document"}
                  </p>
                  <p className="text-[11px] text-[#687586]">
                    {pickedFileMeta
                      ? `${formatBytes(pickedFileMeta.fileSize)} • ${pickedFileMeta.mimeType}`
                      : "Max 5 MB • Preserved in original format"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadProgress !== null}
                onClick={() => fileInputRef.current?.click()}
              >
                {pickedFileMeta ? "Replace File" : "Choose File"}
              </Button>
            </div>

            {/* Live Selected File Preview */}
            {pickedFileMeta && liveFormPreviewSrc && (
              <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#147D78]">
                  Selected Document Preview
                </p>
                {pickedFileMeta.mimeType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={liveFormPreviewSrc}
                    alt={pickedFileMeta.fileName}
                    className="mx-auto max-h-56 w-auto rounded-xl object-contain"
                  />
                ) : pickedFileMeta.mimeType === "application/pdf" ? (
                  <iframe
                    src={liveFormPreviewSrc}
                    title={pickedFileMeta.fileName}
                    className="h-56 w-full rounded-xl border border-[#E5E7EB]"
                  />
                ) : null}
              </div>
            )}
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#101E32]">
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#147D78]" />
                  Preparing original document for secure upload...
                </span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className="h-full bg-[#147D78] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {formError && (
            <p className="text-xs font-semibold text-red-600">{formError}</p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-[#E5E7EB] pt-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              disabled={uploadProgress !== null}
              onClick={() => setEditingType(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="gold"
              size="sm"
              className="w-full sm:w-auto"
              disabled={uploadProgress !== null}
            >
              {uploadProgress !== null ? "Uploading..." : "Upload & Submit"}
            </Button>
          </div>
        </form>
      )}

      {/* License Cards Grid (4 for Men's, 5 for Women's) */}
      <div className="grid gap-5 md:grid-cols-2">
        {requiredTypes.map((type) => {
          const rec = getMemberLicenseRecord(member, type);
          const effective = computeLicenseEffectiveStatus(rec);
          const remaining = getDaysRemaining(rec.expiryDate);
          const hasApprovedHistory =
            rec.approvalStatus === "APPROVED" ||
            rec.history.some(
              (h) => h.action === "APPROVED" || h.action === "RENEWAL_APPROVED"
            );
          const canRenewOrReplace =
            effective === "EXPIRED" ||
            effective === "EXPIRING_SOON" ||
            effective === "APPROVED" ||
            effective === "REJECTED" ||
            effective === "NOT_UPLOADED";
          const isHistoryShown = Boolean(expandedHistory[type]);

          return (
            <article
              key={type}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4]/70 p-5"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-heading text-sm font-extrabold text-[#101E32]">
                        {rec.label}
                      </h3>
                      <p className="text-[11px] text-[#687586]">
                        {type === "SINGLE_WINDOW"
                          ? "Mandatory for Women's Hostels"
                          : "Common Statutory License"}
                      </p>
                    </div>
                  </div>
                  <LicenseStatusBadge
                    status={effective}
                    remainingDays={remaining}
                  />
                </div>

                {rec.fileName ? (
                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-xs">
                    <div>
                      <dt className="text-[#687586]">License Number</dt>
                      <dd className="mt-0.5 font-bold text-[#101E32]">
                        {rec.licenseNumber || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Upload Date</dt>
                      <dd className="mt-0.5 font-semibold text-[#101E32]">
                        {formatDisplayDate(rec.uploadedAt) || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Issue Date</dt>
                      <dd className="mt-0.5 font-semibold text-[#101E32]">
                        {formatDisplayDate(rec.issueDate) || rec.issueDate || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Expiry Date</dt>
                      <dd
                        className={`mt-0.5 inline-flex items-center gap-1 font-bold ${
                          effective === "EXPIRED"
                            ? "text-red-600"
                            : effective === "EXPIRING_SOON"
                              ? "text-orange-700"
                              : "text-[#147D78]"
                        }`}
                      >
                        <Calendar className="h-3 w-3" />
                        <span>{formatDisplayDate(rec.expiryDate) || rec.expiryDate || "-"}</span>
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-[#E5E7EB] bg-white p-4 text-xs text-[#687586]">
                    No document uploaded yet. Click{" "}
                    <strong>Upload License</strong> below to attach your{" "}
                    <strong>{rec.label}</strong>.
                  </p>
                )}

                {rec.approvedByName && (
                  <p className="mt-2.5 text-[11px] font-medium text-[#147D78]">
                    Approved by <strong>{rec.approvedByName}</strong> (
                    {rec.approvedByRole === "AREA_EXECUTIVE"
                      ? "Area Executive"
                      : "Super Admin"}
                    )
                  </p>
                )}

                {rec.rejectionReason && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>Rejected:</strong> {rec.rejectionReason}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-[#E5E7EB] pt-3.5">
                <div className="flex flex-wrap gap-2">
                  {canRenewOrReplace && (
                    <Button
                      type="button"
                      variant={
                        effective === "NOT_UPLOADED" ||
                        effective === "EXPIRED" ||
                        effective === "EXPIRING_SOON" ||
                        effective === "REJECTED"
                          ? "gold"
                          : "outline"
                      }
                      size="sm"
                      onClick={() => openUploadForm(type)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        {effective === "NOT_UPLOADED"
                          ? "Upload License"
                          : hasApprovedHistory
                            ? "Renew"
                            : "Replace Document"}
                      </span>
                    </Button>
                  )}

                  {rec.fileName && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewLicense(rec)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => downloadLicenseArtifact(rec)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openLicenseInNewTab(rec)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>New Tab</span>
                      </Button>
                    </>
                  )}

                  {rec.history.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setExpandedHistory((prev) => ({
                          ...prev,
                          [type]: !prev[type],
                        }))
                      }
                    >
                      <History className="h-3.5 w-3.5" />
                      <span>History ({rec.history.length})</span>
                    </Button>
                  )}
                </div>

                {isHistoryShown && rec.history.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#101E32]">
                      Approval &amp; Renewal History
                    </p>
                    {rec.history.map((h) => (
                      <div
                        key={h.id}
                        className="border-t border-[#E5E7EB] pt-2 text-[11px] text-[#687586] first:border-t-0 first:pt-0"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-[#101E32]">
                          <span>
                            {h.action.replace(/_/g, " ")} • {h.licenseNumber}
                          </span>
                          <span>Exp: {formatDisplayDate(h.expiryDate) || h.expiryDate}</span>
                        </div>
                        <p>
                          By {h.actorName} ({h.actorRole.replace(/_/g, " ")}) •{" "}
                          {formatDisplayDate(h.reviewedAt ?? h.uploadedAt) || "-"}
                        </p>
                        {h.rejectionReason && (
                          <p className="text-red-600">
                            Reason: {h.rejectionReason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <LicensePreviewModal
        open={Boolean(previewLicense)}
        onOpenChange={(open) => !open && setPreviewLicense(null)}
        license={previewLicense}
        ownerName={member.ownerName}
        hostelName={member.hostelName}
      />
    </div>
  );
}

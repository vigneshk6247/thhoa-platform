"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import { ALL_LICENSE_TYPES, LICENSE_LABELS } from "@/lib/licenseHelpers";
import { formatDisplayDate } from "@/lib/portalHelpers";
import {
  getOriginalFileFromIdb,
  saveOriginalFileToIdb,
} from "@/lib/indexedDbFiles";
import { computeAreaDocEffectiveStatus } from "@/services/areaDocument.service";
import type {
  AreaAdminDocumentEffectiveStatus,
  AreaAdminDocumentRecord,
  HostelLicenseRecord,
  LicenseType,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import {
  AreaDocStatusBadge,
  toPreviewableLicenseRecord,
} from "@/components/licenses/AreaDocStatusBadge";
import {
  downloadLicenseArtifact,
  LicensePreviewModal,
  openLicenseInNewTab,
} from "@/components/licenses/LicensePreviewModal";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ACCEPTED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

async function encodeCompactPreview(file: File): Promise<string> {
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

export function AreaAdminMyDocumentsWorkspace() {
  const {
    activeAdmin,
    areaAdminDocuments,
    uploadAreaAdminDocument,
    renewAreaAdminDocument,
  } = usePortal();

  const myDocuments = useMemo(() => {
    if (!activeAdmin) return [];
    const normEmail = activeAdmin.email.trim().toLowerCase();
    return areaAdminDocuments.filter(
      (d) =>
        d.areaAdminId === activeAdmin.id ||
        d.areaAdminEmail.trim().toLowerCase() === normEmail
    );
  }, [activeAdmin, areaAdminDocuments]);

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | AreaAdminDocumentEffectiveStatus
  >("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [expandedHistory, setExpandedHistory] = useState<
    Record<string, boolean>
  >({});
  const [previewDoc, setPreviewDoc] = useState<{
    license: HostelLicenseRecord;
    ownerName: string;
    hostelName: string;
  } | null>(null);

  // Upload / Renew form state
  const [showForm, setShowForm] = useState(false);
  const [renewingDoc, setRenewingDoc] =
    useState<AreaAdminDocumentRecord | null>(null);
  const [licenseType, setLicenseType] = useState<LicenseType | "OTHER">(
    "FSSAI"
  );
  const [customDocumentName, setCustomDocumentName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [issueDate, setIssueDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pickedMeta, setPickedMeta] = useState<{
    fileName: string;
    fileSize: number;
    mimeType: string;
    fileKey?: string;
    previewUrl?: string;
    objectPreviewUrl?: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const url = pickedMeta?.objectPreviewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [pickedMeta?.objectPreviewUrl]);

  const counts = useMemo(() => {
    const summary = {
      ALL: myDocuments.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      EXPIRED: 0,
    };
    for (const d of myDocuments) {
      const eff = computeAreaDocEffectiveStatus(d);
      summary[eff] += 1;
    }
    return summary;
  }, [myDocuments]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myDocuments.filter((d) => {
      const eff = computeAreaDocEffectiveStatus(d);
      if (statusFilter !== "ALL" && eff !== statusFilter) return false;
      if (!q) return true;
      return (
        d.documentName.toLowerCase().includes(q) ||
        (d.licenseNumber ?? "").toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q)
      );
    });
  }, [myDocuments, statusFilter, search]);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredDocs.length / pageSize))
  );
  const pageDocuments = filteredDocs.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const openNewUploadForm = () => {
    setRenewingDoc(null);
    setLicenseType("FSSAI");
    setCustomDocumentName("");
    setLicenseNumber("");
    setIssueDate(new Date().toISOString().slice(0, 10));
    setExpiryDate("");
    setNotes("");
    setSelectedFile(null);
    setPickedMeta(null);
    setFormError(null);
    setShowForm(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  const openRenewForm = async (doc: AreaAdminDocumentRecord) => {
    setRenewingDoc(doc);
    setLicenseType(doc.licenseType ?? "OTHER");
    setCustomDocumentName(
      doc.licenseType && doc.licenseType !== "OTHER" ? "" : doc.documentName
    );
    setLicenseNumber(doc.licenseNumber ?? "");
    setIssueDate(new Date().toISOString().slice(0, 10));
    setExpiryDate("");
    setNotes(doc.notes ?? "");
    setSelectedFile(null);
    setFormError(null);

    let objPreview: string | undefined;
    if (doc.fileKey) {
      const stored = await getOriginalFileFromIdb(doc.fileKey);
      if (stored) {
        objPreview = URL.createObjectURL(stored.blob);
      }
    }
    setPickedMeta(
      doc.fileName
        ? {
            fileName: doc.fileName,
            fileSize: doc.fileSize,
            mimeType: doc.mimeType,
            fileKey: doc.fileKey,
            previewUrl: doc.previewUrl,
            objectPreviewUrl: objPreview,
          }
        : null
    );
    setShowForm(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    setFormError(null);
    if (!ACCEPTED_MIME.includes(file.type)) {
      setFormError(
        "Unsupported file format. Upload PDF, JPG, JPEG, PNG, or WEBP."
      );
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
        previewUrl = await encodeCompactPreview(file);
      } catch {
        previewUrl = undefined;
      }
    }
    setSelectedFile(file);
    setPickedMeta({
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      previewUrl,
      objectPreviewUrl,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const resolvedDocName =
      licenseType !== "OTHER"
        ? LICENSE_LABELS[licenseType]
        : customDocumentName.trim();

    if (resolvedDocName.length < 3) {
      setFormError("Please enter a document name (at least 3 characters).");
      return;
    }
    if (!issueDate || !expiryDate) {
      setFormError("Please select both Issue Date and Expiry Date.");
      return;
    }
    if (expiryDate < issueDate) {
      setFormError("Expiry date must be after the issue date.");
      return;
    }
    if (!pickedMeta) {
      setFormError("Please choose a PDF or image document to upload.");
      return;
    }
    if (renewingDoc && !selectedFile) {
      setFormError(
        "Please upload the newly renewed certificate file to submit renewal."
      );
      return;
    }

    setSaving(true);
    setFormError(null);
    let fileKey = pickedMeta.fileKey;
    if (selectedFile) {
      fileKey = `area-doc-${activeAdmin?.id ?? "exec"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveOriginalFileToIdb(
        fileKey,
        selectedFile,
        selectedFile.name,
        selectedFile.type
      );
    }

    const payload = {
      documentName: resolvedDocName,
      licenseType,
      licenseNumber: licenseNumber.trim() || undefined,
      issueDate,
      expiryDate,
      fileName: pickedMeta.fileName,
      fileSize: pickedMeta.fileSize,
      mimeType: pickedMeta.mimeType,
      fileKey,
      previewUrl: pickedMeta.previewUrl,
      notes: notes.trim() || undefined,
    };

    const res = renewingDoc
      ? await renewAreaAdminDocument(renewingDoc.id, payload)
      : await uploadAreaAdminDocument(payload);

    setSaving(false);

    if (!res.ok) {
      setFormError(res.error);
      toast.error(res.error);
      return;
    }

    toast.success(
      renewingDoc
        ? `Renewed "${resolvedDocName}" and notified Super Admins & Admins.`
        : `Uploaded "${resolvedDocName}" and notified Super Admins & Admins.`
    );
    setShowForm(false);
    setRenewingDoc(null);
    setSelectedFile(null);
    setPickedMeta(null);
  };

  const liveFormPreviewSrc =
    pickedMeta?.objectPreviewUrl ?? pickedMeta?.previewUrl;

  return (
    <div className="space-y-6">
      {/* Status Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Total Docs</span>
            <FileText className="h-4 w-4 text-[#101E32]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#101E32]">
            {counts.ALL}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Pending</span>
            <Clock className="h-4 w-4 text-[#D6A94F]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#936c1f]">
            {counts.PENDING}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Approved</span>
            <CheckCircle2 className="h-4 w-4 text-[#147D78]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#147D78]">
            {counts.APPROVED}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Rejected</span>
            <XCircle className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-red-700">
            {counts.REJECTED}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#E5E7EB] bg-white p-4 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Expired</span>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-orange-700">
            {counts.EXPIRED}
          </p>
        </div>
      </div>

      {/* Authority Notice & Upload Trigger */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3 text-xs text-[#172B43]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
          <div>
            <p className="font-bold text-[#101E32]">
              Area Admin Statutory Documents &amp; Renewals
            </p>
            <p className="mt-0.5 text-[#687586]">
              Uploading or renewing any license notifies both{" "}
              <strong className="text-[#101E32]">Super Admins</strong> and{" "}
              <strong className="text-[#101E32]">Admins</strong>. Only Super
              Admins can approve or reject your submissions.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant={showForm ? "outline" : "gold"}
          size="sm"
          className="shrink-0"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              setRenewingDoc(null);
            } else {
              openNewUploadForm();
            }
          }}
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>Upload New Document</span>
            </>
          )}
        </Button>
      </div>

      {/* Upload / Renew Form */}
      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-[#147D78]/40 bg-white p-6 shadow-sm sm:p-8 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                {renewingDoc
                  ? `Renew License — ${renewingDoc.documentName}`
                  : "Upload New Area Admin Document / License"}
              </h2>
              <p className="text-xs text-[#687586]">
                Submit PDF, JPG, JPEG, PNG, or WEBP (max 5 MB). Submission enters{" "}
                <strong>Pending</strong> status for Super Admin verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setRenewingDoc(null);
              }}
              aria-label="Close document form"
              className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="area-doc-type"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                License / Document Type *
              </label>
              <select
                id="area-doc-type"
                value={licenseType}
                disabled={Boolean(renewingDoc)}
                onChange={(e) =>
                  setLicenseType(e.target.value as LicenseType | "OTHER")
                }
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32] disabled:bg-[#F4F2ED]"
              >
                {ALL_LICENSE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {LICENSE_LABELS[t]}
                  </option>
                ))}
                <option value="OTHER">Other Official Document</option>
              </select>
            </div>

            {licenseType === "OTHER" && (
              <div>
                <label
                  htmlFor="area-doc-custom-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Document Name *
                </label>
                <Input
                  id="area-doc-custom-name"
                  value={customDocumentName}
                  onChange={(e) => setCustomDocumentName(e.target.value)}
                  placeholder="e.g., Trade License / NOC"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="area-doc-number"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                License / Ref Number
              </label>
              <Input
                id="area-doc-number"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g., TN-FSSAI-2026-410"
              />
            </div>

            <div>
              <label
                htmlFor="area-doc-issue"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Issue Date *
              </label>
              <Input
                id="area-doc-issue"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="area-doc-expiry"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Expiry Date *
              </label>
              <Input
                id="area-doc-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="area-doc-notes"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
            >
              Submission Notes (Optional)
            </label>
            <Textarea
              id="area-doc-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add renewal remarks or verification details for Super Admin..."
              className="min-h-20"
            />
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#101E32]">
              Document File (PDF, JPG, JPEG, PNG, WEBP) *
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#147D78]/45 bg-[#FAF8F4] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <UploadCloud className="h-6 w-6 shrink-0 text-[#147D78]" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#101E32]">
                    {pickedMeta
                      ? pickedMeta.fileName
                      : "Choose PDF, JPG, JPEG, PNG, or WEBP file"}
                  </p>
                  <p className="text-[11px] text-[#687586]">
                    {pickedMeta
                      ? `${formatBytes(pickedMeta.fileSize)} • ${pickedMeta.mimeType}`
                      : "Max 5 MB • Preserved in original format for preview & download"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                {pickedMeta ? "Replace File" : "Browse File"}
              </Button>
            </div>

            {pickedMeta && liveFormPreviewSrc && (
              <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#147D78]">
                  Selected File Preview
                </p>
                {pickedMeta.mimeType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={liveFormPreviewSrc}
                    alt={pickedMeta.fileName}
                    className="mx-auto max-h-52 w-auto rounded-xl object-contain"
                  />
                ) : pickedMeta.mimeType === "application/pdf" ? (
                  <iframe
                    src={liveFormPreviewSrc}
                    title={pickedMeta.fileName}
                    className="h-52 w-full rounded-xl border border-[#E5E7EB]"
                  />
                ) : null}
              </div>
            )}
          </div>

          {formError && (
            <p className="text-xs font-semibold text-red-600">{formError}</p>
          )}

          <div className="flex justify-end gap-3 border-t border-[#E5E7EB] pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => {
                setShowForm(false);
                setRenewingDoc(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="gold" size="sm" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  <span>
                    {renewingDoc ? "Submit Renewal" : "Upload & Submit"}
                  </span>
                </>
              )}
            </Button>
          </div>
        </form>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            ["ALL", "PENDING", "APPROVED", "REJECTED", "EXPIRED"] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                statusFilter === st
                  ? "bg-[#101E32] text-white"
                  : "border border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#687586] hover:text-[#101E32]"
              )}
            >
              {st === "ALL"
                ? "All"
                : st === "PENDING"
                  ? "Pending"
                  : st === "APPROVED"
                    ? "Approved"
                    : st === "REJECTED"
                      ? "Rejected"
                      : "Expired"}{" "}
              ({counts[st]})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search document or number..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Documents Grid */}
      {filteredDocs.length === 0 ? (
        <EmptyState
          title="No matching documents"
          description="Upload a new statutory license or reset your status filters to view all Area Admin documents."
          actionLabel={statusFilter !== "ALL" || search ? "Reset Filters" : "Upload Document"}
          onAction={() => {
            if (statusFilter !== "ALL" || search) {
              setStatusFilter("ALL");
              setSearch("");
              setPage(1);
            } else {
              openNewUploadForm();
            }
          }}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pageDocuments.map((doc) => {
            const effective = computeAreaDocEffectiveStatus(doc);
            const previewAdapter = toPreviewableLicenseRecord(doc, effective);
            const isHistoryOpen = Boolean(expandedHistory[doc.id]);

            return (
              <article
                key={doc.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-heading text-sm font-extrabold text-[#101E32]">
                          {doc.documentName}
                        </h3>
                        <p className="truncate text-[11px] text-[#687586]">
                          {doc.assignedArea}
                          {doc.isRenewal ? " • Renewal Submission" : ""}
                        </p>
                      </div>
                    </div>
                    <AreaDocStatusBadge status={effective} />
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-3.5 text-xs">
                    <div>
                      <dt className="text-[#687586]">License / Ref No.</dt>
                      <dd className="mt-0.5 font-bold text-[#101E32]">
                        {doc.licenseNumber || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Submission Date</dt>
                      <dd className="mt-0.5 font-semibold text-[#101E32]">
                        {formatDisplayDate(doc.submissionDate) || doc.submissionDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Issue Date</dt>
                      <dd className="mt-0.5 font-semibold text-[#101E32]">
                        {formatDisplayDate(doc.issueDate) || doc.issueDate || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Expiry Date</dt>
                      <dd
                        className={cn(
                          "mt-0.5 inline-flex items-center gap-1 font-bold",
                          effective === "EXPIRED"
                            ? "text-orange-700"
                            : "text-[#147D78]"
                        )}
                      >
                        <Calendar className="h-3 w-3" />
                        <span>{formatDisplayDate(doc.expiryDate) || doc.expiryDate || "-"}</span>
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#687586]">Attached File</dt>
                      <dd className="mt-0.5 truncate font-semibold text-[#101E32]">
                        {doc.fileName} ({formatBytes(doc.fileSize)})
                      </dd>
                    </div>
                  </dl>

                  {doc.notes && (
                    <p className="mt-2.5 text-xs text-[#687586]">
                      <strong className="text-[#101E32]">Notes:</strong>{" "}
                      {doc.notes}
                    </p>
                  )}

                  {doc.reviewedByName && effective === "APPROVED" && (
                    <p className="mt-2.5 text-[11px] font-semibold text-[#147D78]">
                      Approved by {doc.reviewedByName} (Super Admin)
                    </p>
                  )}

                  {effective === "EXPIRED" && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-900">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-700" />
                      <span>
                        This license has expired. Click{" "}
                        <strong>Renew License</strong> below to submit an
                        updated certificate.
                      </span>
                    </div>
                  )}

                  {doc.rejectionReason && effective === "REJECTED" && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>Rejected:</strong> {doc.rejectionReason}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-3 border-t border-[#E5E7EB] pt-3.5">
                  <div className="flex flex-wrap gap-2">
                    {effective !== "PENDING" && (
                      <Button
                        type="button"
                        variant={
                          effective === "EXPIRED" || effective === "REJECTED"
                            ? "gold"
                            : "outline"
                        }
                        size="sm"
                        onClick={() => void openRenewForm(doc)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>
                          {effective === "REJECTED"
                            ? "Resubmit / Renew"
                            : "Renew License"}
                        </span>
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setPreviewDoc({
                          license: previewAdapter,
                          ownerName: doc.areaAdminName,
                          hostelName: `Area Admin — ${doc.assignedArea}`,
                        })
                      }
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => downloadLicenseArtifact(previewAdapter)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openLicenseInNewTab(previewAdapter)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Tab</span>
                    </Button>

                    {doc.history.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setExpandedHistory((prev) => ({
                            ...prev,
                            [doc.id]: !prev[doc.id],
                          }))
                        }
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>History ({doc.history.length})</span>
                      </Button>
                    )}
                  </div>

                  {isHistoryOpen && doc.history.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#101E32]">
                        Submission &amp; Approval History
                      </p>
                      {doc.history.map((h) => (
                        <div
                          key={h.id}
                          className="border-t border-[#E5E7EB] pt-2 text-[11px] text-[#687586] first:border-t-0 first:pt-0"
                        >
                          <div className="flex items-center justify-between gap-2 font-semibold text-[#101E32]">
                            <span>
                              {h.action} • {h.licenseNumber || h.documentName}
                            </span>
                            <span>
                              {formatDisplayDate(h.reviewedAt ?? h.submittedAt) || "-"}
                            </span>
                          </div>
                          <p>
                            By {h.actorName} ({h.actorRole.replace(/_/g, " ")}) •{" "}
                            {h.fileName}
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
      )}
      {filteredDocs.length > 0 && (
        <PaginationControls
          page={currentPage}
          pageSize={pageSize}
          total={filteredDocs.length}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}

      <LicensePreviewModal
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
        license={previewDoc?.license ?? null}
        ownerName={previewDoc?.ownerName}
        hostelName={previewDoc?.hostelName}
      />
    </div>
  );
}

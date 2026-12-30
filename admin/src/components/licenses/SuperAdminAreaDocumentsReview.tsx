"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { formatDisplayDate } from "@/lib/portalHelpers";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { computeAreaDocEffectiveStatus } from "@/services/areaDocument.service";
import type {
  AreaAdminDocumentEffectiveStatus,
  AreaAdminDocumentRecord,
  HostelLicenseRecord,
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
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function SuperAdminAreaDocumentsReview() {
  const {
    activeAdmin,
    areaAdminDocuments,
    approveAreaAdminDocument,
    rejectAreaAdminDocument,
  } = usePortal();

  const isSuperAdmin = activeAdmin?.role === "SUPER_ADMIN";

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | AreaAdminDocumentEffectiveStatus
  >("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [previewDoc, setPreviewDoc] = useState<{
    license: HostelLicenseRecord;
    ownerName: string;
    hostelName: string;
  } | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<AreaAdminDocumentRecord | null>(null);

  const counts = useMemo(() => {
    const summary = {
      ALL: areaAdminDocuments.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      EXPIRED: 0,
    };
    for (const d of areaAdminDocuments) {
      summary[computeAreaDocEffectiveStatus(d)] += 1;
    }
    return summary;
  }, [areaAdminDocuments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return areaAdminDocuments.filter((d) => {
      const eff = computeAreaDocEffectiveStatus(d);
      if (statusFilter !== "ALL" && eff !== statusFilter) return false;
      if (!q) return true;
      return (
        d.areaAdminName.toLowerCase().includes(q) ||
        d.documentName.toLowerCase().includes(q) ||
        d.assignedArea.toLowerCase().includes(q) ||
        (d.licenseNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [areaAdminDocuments, statusFilter, search]);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / pageSize))
  );
  const pageDocuments = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6">
      {/* Authority Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#147D78]/35 bg-white px-5 py-3.5 text-xs text-[#172B43]">
        <div className="flex items-center gap-2.5">
          {isSuperAdmin ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#147D78]" />
          ) : (
            <Lock className="h-4 w-4 shrink-0 text-[#D6A94F]" />
          )}
          <span>
            {isSuperAdmin ? (
              <>
                <strong className="text-[#101E32]">
                  Super Admin Document Verification:
                </strong>{" "}
                Review Area Executive Admin document &amp; license renewal
                submissions. Only Super Admins can{" "}
                <strong>Approve</strong> or <strong>Reject</strong> Area Admin
                documents.
              </>
            ) : (
              <>
                <strong className="text-[#101E32]">
                  Admin View-Only Access:
                </strong>{" "}
                You can inspect, preview, and download all Area Admin document
                submissions. Approving or rejecting Area Admin documents is
                restricted strictly to <strong>Super Admin</strong>.
              </>
            )}
          </span>
        </div>

        <Badge variant={isSuperAdmin ? "goldSolid" : "muted"}>
          {isSuperAdmin ? "Can Approve / Reject" : "View-Only"}
        </Badge>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Submissions</span>
            <FileText className="h-4 w-4 text-[#101E32]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#101E32]">
            {counts.ALL}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Pending Review</span>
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

      {/* Filter Toolbar */}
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

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Area Admin, document, area..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Submissions List */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No Area Admin documents match"
          description="Adjust your status filter or search query."
          actionLabel="Reset Filters"
          onAction={() => {
            setStatusFilter("ALL");
            setSearch("");
            setPage(1);
          }}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pageDocuments.map((doc) => {
            const effective = computeAreaDocEffectiveStatus(doc);
            const previewAdapter = toPreviewableLicenseRecord(doc, effective);

            return (
              <article
                key={doc.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                          {doc.documentName}
                        </h3>
                        {doc.isRenewal && (
                          <Badge variant="gold">Renewal</Badge>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#687586]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#101E32]">
                          <User className="h-3.5 w-3.5 text-[#147D78]" />
                          {doc.areaAdminName}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#147D78]">
                          <MapPin className="h-3.5 w-3.5" />
                          {doc.assignedArea}
                        </span>
                      </p>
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
                      <dd className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#147D78]">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDisplayDate(doc.expiryDate) || doc.expiryDate || "-"}</span>
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#687586]">File</dt>
                      <dd className="mt-0.5 truncate font-semibold text-[#101E32]">
                        {doc.fileName}
                      </dd>
                    </div>
                  </dl>

                  {doc.reviewedByName && effective === "APPROVED" && (
                    <p className="mt-2.5 text-[11px] font-semibold text-[#147D78]">
                      Approved by {doc.reviewedByName} (Super Admin)
                    </p>
                  )}

                  {doc.rejectionReason && effective === "REJECTED" && (
                    <p className="mt-2.5 rounded-xl bg-red-50 p-2.5 text-xs text-red-700">
                      <strong>Rejection Reason:</strong> {doc.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="mt-4 space-y-2.5 border-t border-[#E5E7EB] pt-3.5">
                  <div className="flex flex-wrap gap-2">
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
                  </div>

                  {/* Strictly Super Admin Only Approve / Reject Controls */}
                  {isSuperAdmin && effective === "PENDING" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        variant="teal"
                        size="sm"
                        onClick={async () => {
                          const res = await approveAreaAdminDocument(doc.id);
                          if (res.ok) {
                            toast.success(
                              `Approved "${doc.documentName}" for ${doc.areaAdminName}.`
                            );
                          } else {
                            toast.error(res.error);
                          }
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setRejectTarget(doc)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  )}

                  {!isSuperAdmin && effective === "PENDING" && (
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#687586]">
                      <Lock className="h-3.5 w-3.5 text-[#D6A94F]" />
                      <span>
                        Pending Super Admin review (Admins have view-only access)
                      </span>
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {filtered.length > 0 && (
        <PaginationControls
          page={currentPage}
          pageSize={pageSize}
          total={filtered.length}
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

      <ConfirmActionDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject Area Admin Document"
        description={
          rejectTarget
            ? `Provide a clear reason for rejecting ${rejectTarget.areaAdminName}'s "${rejectTarget.documentName}".`
            : ""
        }
        confirmLabel="Confirm Rejection"
        confirmVariant="default"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g., Signature or official stamp is missing or illegible."
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          const res = await rejectAreaAdminDocument(rejectTarget.id, reason ?? "");
          if (res.ok) {
            toast.info(
              `Rejected "${rejectTarget.documentName}" for ${rejectTarget.areaAdminName}.`
            );
          } else {
            toast.error(res.error);
          }
          setRejectTarget(null);
        }}
      />
    </div>
  );
}

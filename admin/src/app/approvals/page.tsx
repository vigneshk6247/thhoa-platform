"use client";

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Eye, 
  FileText,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { dataUrlToBlob, getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import { apiDownload } from "@/services/api-client";
import {
  computeLicenseEffectiveStatus,
  getDaysRemaining,
  getMemberLicenseRecord,
  getRequiredLicenseTypes,
  inferHostelCategory,
} from "@/lib/licenseHelpers";
import { formatDisplayDate, isMemberApproved } from "@/lib/portalHelpers";
import type {
  DocumentKind,
  HostelLicenseRecord,
  MemberAccount,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { LicenseStatusBadge } from "@/components/licenses/LicenseStatusBadge";
import {
  downloadLicenseArtifact,
  LicensePreviewModal,
} from "@/components/licenses/LicensePreviewModal";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { AreaCredentialsSection } from "@/components/portal/AreaCredentialsSection";
import { MemberHostelsList } from "@/components/portal/MemberHostelsList";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StatusFilter = "All" | "Pending" | "Approved" | "Rejected" | "Suspended";

const APPROVAL_DOC_FIELDS: { kind: DocumentKind; label: string }[] = [
  { kind: "passportPhoto", label: "Owner Passport Photo" },
  { kind: "nameBoardPhoto", label: "Hostel Building Name Board Photo" },
  { kind: "aadhaarCard", label: "Aadhaar Card" },
];

export default function AdminApprovalsPage() {
  const {
    activeAdmin,
    members,
    approveMemberApplication,
    rejectMemberApplication,
    getDocumentMetaWithMemoryPreview,
  } = usePortal();

  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedMember, setSelectedMember] = useState<MemberAccount | null>(
    null
  );
  const [approveTarget, setApproveTarget] = useState<MemberAccount | null>(
    null
  );
  const [rejectTarget, setRejectTarget] = useState<MemberAccount | null>(null);
  const [docPreviewModal, setDocPreviewModal] = useState<{
    label: string;
    fileName: string;
    mimeType: string;
    fileKey?: string;
    backendDocumentId?: string;
    previewUrl: string;
    isTempObjectUrl?: boolean;
  } | null>(null);
  const [statutoryPreviewLicense, setStatutoryPreviewLicense] =
    useState<HostelLicenseRecord | null>(null);

  const handleDownloadVerificationDoc = async (doc: {
    label: string;
    fileName: string;
    mimeType: string;
    fileKey?: string;
    backendDocumentId?: string;
    previewUrl: string;
  }) => {
    try {
      const stored = doc.fileKey
        ? await getOriginalFileFromIdb(doc.fileKey)
        : null;
      const blob =
        (doc.backendDocumentId
          ? await apiDownload(
              `/applications/documents/${encodeURIComponent(doc.backendDocumentId)}/download`
            )
          : null) ??
        stored?.blob ??
        (doc.previewUrl.startsWith("data:")
          ? await dataUrlToBlob(doc.previewUrl)
          : null);
      if (!blob) {
        toast.error(
          `Original file data for "${doc.fileName}" is unavailable. Ask the member to upload the file again.`
        );
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = stored?.fileName || doc.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(`Downloaded ${stored?.fileName || doc.fileName}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not download the document."
      );
    }
  };

  const handleOpenVerificationDoc = async (doc: {
    label: string;
    fileName: string;
    mimeType: string;
    fileKey?: string;
    backendDocumentId?: string;
    previewUrl?: string;
  }) => {
    let tempObjectUrl: string | undefined;
    try {
      let resolvedUrl = doc.previewUrl ?? "";
      if (doc.backendDocumentId) {
        const blob = await apiDownload(
          `/applications/documents/${encodeURIComponent(doc.backendDocumentId)}/download`
        );
        tempObjectUrl = URL.createObjectURL(blob);
        resolvedUrl = tempObjectUrl;
      } else if (doc.fileKey) {
        const stored = await getOriginalFileFromIdb(doc.fileKey);
        if (stored?.blob) {
          tempObjectUrl = URL.createObjectURL(stored.blob);
          resolvedUrl = tempObjectUrl;
        }
      }

      if (!resolvedUrl) {
        toast.error(
          `Original file data for "${doc.fileName}" is unavailable. Ask the member to upload the file again.`
        );
        return;
      }
      setDocPreviewModal({
        ...doc,
        previewUrl: resolvedUrl,
        isTempObjectUrl: Boolean(tempObjectUrl),
      });
    } catch (error) {
      if (tempObjectUrl) URL.revokeObjectURL(tempObjectUrl);
      toast.error(
        error instanceof Error ? error.message : "Could not open the document."
      );
    }
  };

  useEffect(() => {
    const paramId = new URLSearchParams(window.location.search).get("memberId");
    if (!paramId) return;
    const match = members.find((m) => m.id === paramId);
    if (!match) return;
    Promise.resolve().then(() => setSelectedMember(match));
  }, [members]);

  const counts = useMemo(
    () => ({
      All: members.length,
      Pending: members.filter((m) => m.membershipStatus === "PENDING").length,
      Approved: members.filter(isMemberApproved).length,
      Rejected: members.filter((m) => m.membershipStatus === "REJECTED").length,
      Suspended: members.filter((m) => m.membershipStatus === "SUSPENDED").length,
    }),
    [members]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Pending" && m.membershipStatus === "PENDING") ||
        (statusFilter === "Approved" && isMemberApproved(m)) ||
        (statusFilter === "Rejected" && m.membershipStatus === "REJECTED") ||
        (statusFilter === "Suspended" && m.membershipStatus === "SUSPENDED");

      const matchesQuery =
        !q ||
        m.ownerName.toLowerCase().includes(q) ||
        m.hostelName.toLowerCase().includes(q) ||
        m.applicationRef.toLowerCase().includes(q) ||
        (m.membershipNumber ?? "").toLowerCase().includes(q) ||
        m.area.toLowerCase().includes(q) ||
        m.district.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q);

      return matchesStatus && matchesQuery;
    });
  }, [members, statusFilter, search]);
  const pageMembers = filteredMembers.slice((page - 1) * pageSize, page * pageSize);

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Membership Approvals"
      subtitle="Inspect membership applications, verification documents, and approval statuses across Tamil Nadu."
    >
      <div className="space-y-6">
        {/* Live Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#687586]">Pending</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
              {counts.Pending}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#147D78]">Approved</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#147D78]">
              {counts.Approved}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-xs font-bold uppercase text-red-600">Rejected</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-red-600">
              {counts.Rejected}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#687586]">
              Total Applications
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
              {counts.All}
            </p>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 md:flex-row md:items-center">
          <div className="flex flex-wrap gap-2">
            {(
              ["All", "Pending", "Approved", "Rejected", "Suspended"] as StatusFilter[]
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  statusFilter === tab
                    ? "bg-[#101E32] text-white"
                    : "bg-[#F4F2ED] text-[#687586] hover:text-[#101E32]"
                )}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, hostel, ID, area..."
              aria-label="Search membership applications"
              className="pl-10"
            />
          </div>
        </div>

        {/* Applications Table */}
        {filteredMembers.length === 0 ? (
          <EmptyState
            title="No matching applications"
            description="Adjust your status tab or search term to view membership applications."
            actionLabel="Reset Filters"
            onAction={() => {
              setStatusFilter("All");
              setSearch("");
              setPage(1);
            }}
          />
        ) : (
          <>
            <div className="space-y-3 2xl:hidden">
            {pageMembers.map((member) => {
              const approved = isMemberApproved(member);
              return (
                <article
                  key={member.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]">
                      <MemberProfilePhoto
                        member={member}
                        alt={member.ownerName}
                        fill
                        sizes="48px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-heading text-sm font-bold text-[#101E32]">
                        {member.ownerName}
                      </p>
                      <p className="break-all text-xs font-semibold text-[#147D78]">
                        {member.membershipNumber ?? member.applicationRef}
                      </p>
                      <div className="mt-2">
                        <MembershipStatusBadge status={member.membershipStatus} />
                      </div>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#E5E7EB] pt-3 text-xs">
                    <div className="min-w-0">
                      <dt className="text-[#687586]">Hostel</dt>
                      <dd className="break-words font-semibold text-[#101E32]">
                        {member.hostelName}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[#687586]">District / Area</dt>
                      <dd className="break-words font-semibold text-[#101E32]">
                        {member.district} / {member.area}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[#687586]">Contact</dt>
                      <dd className="break-all font-semibold text-[#101E32]">
                        {member.phone}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[#687586]">Payment</dt>
                      <dd className="font-semibold text-[#101E32]">
                        {member.paymentStatus}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setSelectedMember(member)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </Button>
                    {!isReadOnlyAdmin && !approved && (
                      <Button
                        type="button"
                        variant="teal"
                        size="sm"
                        className="flex-1"
                        onClick={() => setApproveTarget(member)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </Button>
                    )}
                    {!isReadOnlyAdmin && member.membershipStatus === "PENDING" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1 text-red-600 hover:bg-red-50"
                        onClick={() => setRejectTarget(member)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
            </div>

            <div className="hidden overflow-x-auto rounded-3xl border border-[#E5E7EB] bg-white shadow-2xs 2xl:block">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#101E32] text-white">
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Member / ID
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Centre / Hostel
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Contact
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    District &amp; Area
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Reg. Date
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">Status</th>
                  <th className="px-4 py-3.5 font-heading font-bold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {pageMembers.map((member) => {
                  const approved = isMemberApproved(member);
                  return (
                    <tr
                      key={member.id}
                      className="transition-colors hover:bg-[#F4F2ED]/50"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]">
                            <MemberProfilePhoto
                              member={member}
                              alt={member.ownerName}
                              fill
                              sizes="40px"
                              className="object-cover object-top"
                            />
                          </div>
                          <div>
                            <p className="font-heading text-sm font-bold text-[#101E32]">
                              {member.ownerName}
                            </p>
                            <p className="font-semibold text-[#147D78]">
                              {member.membershipNumber ?? member.applicationRef}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#101E32]">
                          {member.hostelName}
                        </p>
                        <p className="text-[#687586]">{member.bedCapacity} beds</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#101E32]">
                          {member.phone}
                        </p>
                        <p className="text-[#687586]">{member.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#101E32]">
                          {member.district}
                        </p>
                        <p className="text-[#687586]">{member.area}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#687586]">
                        {formatDisplayDate(member.registrationDate) || "Unavailable"}
                      </td>
                      <td className="px-4 py-3.5">
                        <MembershipStatusBadge status={member.membershipStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedMember(member)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </Button>
                          {!isReadOnlyAdmin && !approved && (
                            <Button
                              type="button"
                              variant="teal"
                              size="sm"
                              onClick={() => setApproveTarget(member)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </Button>
                          )}
                          {!isReadOnlyAdmin && member.membershipStatus === "PENDING" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setRejectTarget(member)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            <PaginationControls
              page={page}
              pageSize={pageSize}
              total={filteredMembers.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </div>

      {/* Member Detail Modal (with Certificate & ID Card if Approved) */}
      <Dialog.Root
        open={Boolean(selectedMember)}
        onOpenChange={(open) => !open && setSelectedMember(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[95vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            {selectedMember && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 overflow-hidden rounded-2xl border border-[#E5E7EB]">
                      <MemberProfilePhoto
                        member={selectedMember}
                        alt={selectedMember.ownerName}
                        fill
                        sizes="64px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Dialog.Title className="font-heading text-xl font-extrabold text-[#101E32]">
                          {selectedMember.ownerName}
                        </Dialog.Title>
                        <MembershipStatusBadge
                          status={selectedMember.membershipStatus}
                        />
                      </div>
                      <p className="text-xs font-semibold text-[#147D78]">
                        {selectedMember.membershipNumber ??
                          selectedMember.applicationRef}{" "}
                        • {selectedMember.hostelName}
                      </p>
                    </div>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close member details"
                      className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                <dl className="grid gap-4 rounded-2xl bg-[#F4F2ED]/60 p-5 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-[#687586]">Member / App ID</dt>
                    <dd className="font-semibold text-[#147D78]">
                      {selectedMember.membershipNumber ??
                        selectedMember.applicationRef}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">Application Status</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.applicationStatus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">Registration Date</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {formatDisplayDate(selectedMember.registrationDate) || "Unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">Owner Phone</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">Owner Email</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">Hostel / Centre</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.hostelName} ({selectedMember.bedCapacity}{" "}
                      beds)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">District</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.district}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">Area</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.area}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#687586]">PIN Code</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.pinCode}
                    </dd>
                  </div>
                  <div className="sm:col-span-3">
                    <dt className="text-xs text-[#687586]">Full Address</dt>
                    <dd className="font-semibold text-[#101E32]">
                      {selectedMember.address} – {selectedMember.pinCode}
                    </dd>
                  </div>
                  <div className="sm:col-span-3 flex flex-wrap items-center gap-4 border-t border-[#E5E7EB] pt-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#101E32]">
                      <CreditCard className="h-3.5 w-3.5 text-[#147D78]" />
                      Payment Status: {selectedMember.paymentStatus}
                    </span>
                    {selectedMember.paymentRef && (
                      <span className="text-[#687586]">
                        Ref: <strong className="text-[#101E32]">{selectedMember.paymentRef}</strong>
                      </span>
                    )}
                    {selectedMember.amountPaid !== undefined && (
                      <span className="text-[#687586]">
                        Amount: <strong className="text-[#101E32]">₹{selectedMember.amountPaid.toLocaleString("en-IN")}</strong>
                      </span>
                    )}
                    {selectedMember.submittedAt && (
                      <span className="text-[#687586]">
                        Submitted: {formatDisplayDate(selectedMember.submittedAt) || "Unavailable"}
                      </span>
                    )}
                  </div>
                </dl>

                {/* All Registered Hostels & Branches */}
                <MemberHostelsList member={selectedMember} />

                {/* Submitted Documents Verification Section */}
                {(() => {
                  const docs = getDocumentMetaWithMemoryPreview(selectedMember);
                  return (
                    <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="inline-flex items-center gap-2 font-heading text-base font-extrabold text-[#101E32]">
                          <FileText className="h-4 w-4 text-[#147D78]" />
                          <span>Submitted Verification Documents</span>
                        </h3>
                        <span className="text-[11px] text-[#687586]">
                          Verification files uploaded with this application
                        </span>
                      </div>

                      <div className="grid gap-3.5 sm:grid-cols-3">
                        {APPROVAL_DOC_FIELDS.map(({ kind, label }) => {
                          const doc = docs[kind];
                          const isImage = doc?.mimeType.startsWith("image/");
                          return (
                            <div
                              key={kind}
                              className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-heading text-xs font-extrabold text-[#101E32]">
                                  {label}
                                </p>
                                <Badge variant={doc ? "teal" : "muted"}>
                                  {doc ? "Uploaded" : "Not Uploaded"}
                                </Badge>
                              </div>

                              {doc ? (
                                <div className="mt-2 space-y-2 text-xs text-[#687586]">
                                  <p className="truncate font-semibold text-[#172B43]">
                                    {doc.fileName}
                                  </p>
                                  <p>
                                    {Math.max(1, Math.round(doc.fileSize / 1024))} KB •{" "}
                                    {doc.mimeType} • Uploaded{" "}
                                    {formatDisplayDate(doc.uploadedAt) || "Unavailable"}
                                  </p>
                                  {doc.previewUrl && isImage ? (
                                    <div className="space-y-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDocPreviewModal({
                                            label,
                                            fileName: doc.fileName,
                                            mimeType: doc.mimeType,
                                            fileKey: doc.fileKey,
                                            backendDocumentId: doc.backendDocumentId,
                                            previewUrl: doc.previewUrl as string,
                                          })
                                        }
                                        className="group relative block w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-white cursor-pointer"
                                      >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={doc.previewUrl}
                                          alt={label}
                                          className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-[#101E32]/85 px-2.5 py-1 text-[10px] font-bold text-white">
                                          <Eye className="h-3 w-3" />
                                          Live Preview
                                        </span>
                                      </button>
                                    </div>
                                  ) : doc.fileKey ||
                                    doc.backendDocumentId ||
                                    doc.previewUrl ? (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleOpenVerificationDoc({
                                          label,
                                          fileName: doc.fileName,
                                          mimeType: doc.mimeType,
                                          fileKey: doc.fileKey,
                                          backendDocumentId: doc.backendDocumentId,
                                          previewUrl: doc.previewUrl,
                                        })
                                      }
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      <span>Open Document Preview</span>
                                    </Button>
                                  ) : (
                                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#147D78]">
                                      <ShieldCheck className="h-3.5 w-3.5" />
                                      Document metadata recorded (re-upload in Documents tab for live file preview)
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <p className="mt-2 text-xs text-[#687586]">
                                  No file attached for this document slot.
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Statutory Licenses Section */}
                {(() => {
                  const category = inferHostelCategory(selectedMember);
                  const requiredTypes = getRequiredLicenseTypes(category);
                  return (
                    <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="inline-flex items-center gap-2 font-heading text-base font-extrabold text-[#101E32]">
                          <ShieldCheck className="h-4 w-4 text-[#147D78]" />
                          <span>Statutory Licenses</span>
                        </h3>
                        <Badge
                          variant={category === "WOMENS" ? "goldSolid" : "teal"}
                        >
                          {category === "WOMENS"
                            ? "Women's Hostel — 5 Statutory Docs"
                            : "Men's Hostel — 4 Statutory Docs"}
                        </Badge>
                      </div>

                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {requiredTypes.map((type) => {
                          const lic = getMemberLicenseRecord(selectedMember, type);
                          const effective = computeLicenseEffectiveStatus(lic);
                          const remaining = getDaysRemaining(lic.expiryDate);
                          return (
                            <div
                              key={type}
                              className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4"
                            >
                              <div>
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <p className="font-heading text-xs font-extrabold text-[#101E32]">
                                    {lic.label}
                                  </p>
                                  <LicenseStatusBadge
                                    status={effective}
                                    remainingDays={remaining}
                                  />
                                </div>

                                {lic.fileName ? (
                                  <div className="mt-2.5 space-y-1.5 text-xs text-[#687586]">
                                    <p className="truncate font-semibold text-[#172B43]">
                                      {lic.fileName}
                                    </p>
                                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                                      <span>
                                        Uploaded:{" "}
                                        <strong className="text-[#101E32]">
                                          {lic.uploadedAt
                                            ? formatDisplayDate(lic.uploadedAt)
                                            : "Demo Record"}
                                        </strong>
                                      </span>
                                      {lic.licenseNumber && (
                                        <span>
                                          No:{" "}
                                          <strong className="text-[#101E32]">
                                            {lic.licenseNumber}
                                          </strong>
                                        </span>
                                      )}
                                      {lic.expiryDate && (
                                        <span>
                                          Expiry:{" "}
                                          <strong className="text-[#147D78]">
                                            {formatDisplayDate(lic.expiryDate) || lic.expiryDate}
                                          </strong>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-2 text-xs text-[#687586]">
                                    Not uploaded during registration (can be
                                    uploaded from member dashboard).
                                  </p>
                                )}
                              </div>

                              {lic.fileName && (
                                <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setStatutoryPreviewLicense(lic)}
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Preview</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="gold"
                                    size="sm"
                                    onClick={() => downloadLicenseArtifact(lic)}
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download</span>
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {selectedMember.rejectionReason && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                    <strong>Rejection Reason:</strong>{" "}
                    {selectedMember.rejectionReason}
                  </div>
                )}

                {!isReadOnlyAdmin && !isMemberApproved(selectedMember) && (
                  <div className="flex flex-wrap justify-end gap-3 border-t border-[#E5E7EB] pt-5">
                    {selectedMember.membershipStatus === "PENDING" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="default"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => {
                          const target = selectedMember;
                          setSelectedMember(null);
                          setRejectTarget(target);
                        }}
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Reject Application</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="teal"
                      size="default"
                      onClick={() => {
                        const target = selectedMember;
                        setSelectedMember(null);
                        setApproveTarget(target);
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve Membership</span>
                    </Button>
                  </div>
                )}

                {isMemberApproved(selectedMember) && (
                  <div className="border-t border-[#E5E7EB] pt-5">
                    <AreaCredentialsSection member={selectedMember} />
                  </div>
                )}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Approve Confirmation Dialog */}
      <ConfirmActionDialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title="Approve Membership Application"
        description={
          approveTarget
            ? `Approve ${approveTarget.ownerName} (${approveTarget.hostelName})? A unique TNHOA membership ID will be generated and their Area Certificate + Common Digital ID Card will become available immediately.`
            : ""
        }
        confirmLabel="Approve Membership"
        confirmVariant="teal"
        onConfirm={async () => {
          if (!approveTarget) return;
          await approveMemberApplication(approveTarget.id);
          toast.success(
            `Approved ${approveTarget.ownerName}. Area Certificate and Common Digital ID Card generated.`
          );
          setApproveTarget(null);
        }}
      />

      {/* Reject Confirmation Dialog */}
      <ConfirmActionDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject Membership Application"
        description={
          rejectTarget
            ? `Provide a clear rejection reason for ${rejectTarget.ownerName} (${rejectTarget.hostelName}). This reason will appear on the member's dashboard.`
            : ""
        }
        confirmLabel="Confirm Rejection"
        confirmVariant="default"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g., Building name board photograph is blurred; please upload a clear front signage photo."
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          await rejectMemberApplication(rejectTarget.id, reason);
          toast.info(`Rejected ${rejectTarget.ownerName}'s application.`);
          setRejectTarget(null);
        }}
      />

      {/* Full Document Live Preview Modal */}
      <Dialog.Root
        open={Boolean(docPreviewModal)}
        onOpenChange={(open) => {
          if (!open) {
            if (
              docPreviewModal?.isTempObjectUrl &&
              docPreviewModal.previewUrl.startsWith("blob:")
            ) {
              URL.revokeObjectURL(docPreviewModal.previewUrl);
            }
            setDocPreviewModal(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-[#0B1728]/85 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[60] max-h-[92vh] w-[94vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            {docPreviewModal && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-3">
                  <div>
                    <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                      {docPreviewModal.label}
                    </Dialog.Title>
                    <p className="text-xs text-[#687586]">
                      {docPreviewModal.fileName} • {docPreviewModal.mimeType}
                    </p>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close document preview"
                      className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                {docPreviewModal.mimeType.startsWith("image/") ? (
                  <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={docPreviewModal.previewUrl}
                      alt={docPreviewModal.label}
                      className="mx-auto max-h-[70vh] w-auto rounded-xl object-contain"
                    />
                  </div>
                ) : (
                  <iframe
                    src={docPreviewModal.previewUrl}
                    title={docPreviewModal.label}
                    className="h-[70vh] w-full rounded-2xl border border-[#E5E7EB]"
                  />
                )}

                <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#E5E7EB] pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const stored = docPreviewModal.fileKey
                          ? await getOriginalFileFromIdb(docPreviewModal.fileKey)
                          : null;
                        const blob =
                          (docPreviewModal.backendDocumentId
                            ? await apiDownload(
                                `/applications/documents/${encodeURIComponent(docPreviewModal.backendDocumentId)}/download`
                              )
                            : null) ??
                          stored?.blob ??
                          (docPreviewModal.previewUrl.startsWith("data:")
                            ? await dataUrlToBlob(docPreviewModal.previewUrl)
                            : null);
                        if (!blob) {
                          toast.error("Original document binary unavailable.");
                          return;
                        }
                        const url = URL.createObjectURL(blob);
                        window.open(url, "_blank", "noopener,noreferrer");
                        setTimeout(() => URL.revokeObjectURL(url), 60000);
                      } catch (error) {
                        toast.error(
                          error instanceof Error
                            ? error.message
                            : "Could not open the document."
                        );
                      }
                    }}
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open in New Tab</span>
                  </Button>
                  <Button
                    type="button"
                    variant="gold"
                    size="sm"
                    onClick={() => handleDownloadVerificationDoc(docPreviewModal)}
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Original</span>
                  </Button>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <LicensePreviewModal
        open={Boolean(statutoryPreviewLicense)}
        onOpenChange={(open) => !open && setStatutoryPreviewLicense(null)}
        license={statutoryPreviewLicense}
        ownerName={selectedMember?.ownerName}
        hostelName={selectedMember?.hostelName}
      />
    </AdminShell>
  );
}

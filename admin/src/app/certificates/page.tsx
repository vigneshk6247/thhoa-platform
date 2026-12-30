"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, FileText, Search, Shield } from "lucide-react";
import {
  buildAreaCredentialRecords,
  filterMembersByAreas,
  formatDisplayDate,
  getAdminAssignedAreas,
  isMemberApproved,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AreaCredentialsSection } from "@/components/portal/AreaCredentialsSection";
import { DigitalIdCard } from "@/components/portal/DigitalIdCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminIdCardsPage() {
  const {
    members,
    hostels,
    areas,
    activeAdmin,
    administrators,
    areaAdminDocuments,
  } = usePortal();
  const [search, setSearch] = useState("");
  const [selectedOfficialId, setSelectedOfficialId] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberPage, setMemberPage] = useState(1);
  const [memberPageSize, setMemberPageSize] = useState(25);
  const [areaDocsPage, setAreaDocsPage] = useState(1);
  const [areaDocsPageSize, setAreaDocsPageSize] = useState(25);
  const [myDocumentsPage, setMyDocumentsPage] = useState(1);
  const [myDocumentsPageSize, setMyDocumentsPageSize] = useState(10);

  const activeOfficial =
    (activeAdmin?.role === "AREA_ADMIN" ? activeAdmin : undefined) ??
    administrators.find((a) => a.id === selectedOfficialId) ??
    administrators.find((a) => a.id === activeAdmin?.id) ??
    administrators[0] ??
    null;

  const approvedMembers = useMemo(
    () => {
      const visibleMembers =
        activeAdmin?.role === "AREA_ADMIN"
          ? filterMembersByAreas(members, getAdminAssignedAreas(activeAdmin), hostels)
          : members;
      return visibleMembers.filter(isMemberApproved);
    },
    [activeAdmin, members, hostels]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return approvedMembers;
    return approvedMembers.filter(
      (m) =>
        m.ownerName.toLowerCase().includes(q) ||
        m.hostelName.toLowerCase().includes(q) ||
        (m.membershipNumber ?? "").toLowerCase().includes(q) ||
        m.area.toLowerCase().includes(q)
    );
  }, [approvedMembers, search]);

  const currentMemberPage = Math.min(
    memberPage,
    Math.max(1, Math.ceil(filtered.length / memberPageSize))
  );
  const pageMembers = filtered.slice(
    (currentMemberPage - 1) * memberPageSize,
    currentMemberPage * memberPageSize
  );
  const currentAreaDocsPage = Math.min(
    areaDocsPage,
    Math.max(1, Math.ceil(areaAdminDocuments.length / areaDocsPageSize))
  );
  const pageAreaDocuments = areaAdminDocuments.slice(
    (currentAreaDocsPage - 1) * areaDocsPageSize,
    currentAreaDocsPage * areaDocsPageSize
  );
  const currentMyDocumentsPage = Math.min(
    myDocumentsPage,
    Math.max(1, Math.ceil(areaAdminDocuments.length / myDocumentsPageSize))
  );
  const pageMyDocuments = areaAdminDocuments.slice(
    (currentMyDocumentsPage - 1) * myDocumentsPageSize,
    currentMyDocumentsPage * myDocumentsPageSize
  );

  const activeMember =
    pageMembers.find((m) => m.id === selectedMemberId) ?? pageMembers[0] ?? null;

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN", "AREA_ADMIN"]}
      title="TNHOA Certificates & Digital ID Cards"
      subtitle={
        activeAdmin?.role === "AREA_ADMIN"
          ? "View your official Area Admin ID and certificates, plus ID cards and membership certificates for approved members in your assigned areas."
          : "Official ID Cards for Executive Office Bearers, plus Single-Area Membership Certificates and Common Digital ID Cards for Approved Members."
      }
    >
      <div className="min-w-0 space-y-5 sm:space-y-8">
        {/* Official Administrator ID Cards */}
        {activeAdmin?.role === "AREA_ADMIN" ? (
          <section className="min-w-0 rounded-2xl border border-[#D6A94F]/35 bg-white p-3 shadow-2xs sm:rounded-3xl sm:p-7">
            <div className="mb-5 border-b border-[#E5E7EB] pb-4">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                <Shield className="h-3.5 w-3.5" />
                <span>My Area Admin ID</span>
              </p>
              <h2 className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">
                Official Digital ID Card
              </h2>
            </div>
            <div className="grid gap-3 md:hidden">
              {pageMyDocuments.map((document) => (
                <article
                  key={document.id}
                  className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-[#101E32]">
                        {document.documentName}
                      </p>
                      <p className="mt-1 break-words text-xs text-[#147D78]">
                        {document.assignedArea}
                      </p>
                    </div>
                    <span className="shrink-0">
                      <Badge variant={document.status === "APPROVED" ? "teal" : "muted"}>
                        {document.status}
                      </Badge>
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-1 gap-2 text-xs">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-[#687586]">Submitted by</dt>
                      <dd className="mt-0.5 break-words font-semibold text-[#101E32]">{document.areaAdminName}</dd>
                      <dd className="break-all text-[11px] text-[#687586]">{document.areaAdminEmail}</dd>
                    </div>
                    <div className="grid grid-cols-2 gap-2 border-t border-[#E5E7EB] pt-2">
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-[#687586]">Type / Number</dt>
                        <dd className="mt-0.5 break-words text-[#172B43]">
                          {document.licenseType ?? "OTHER"}{document.licenseNumber ? ` • ${document.licenseNumber}` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-[#687586]">Submitted</dt>
                        <dd className="mt-0.5 text-[#172B43]">{formatDisplayDate(document.submissionDate)}</dd>
                      </div>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
            {areaAdminDocuments.length > 0 && (
              <div className="mt-4">
                <PaginationControls
                  page={currentMyDocumentsPage}
                  pageSize={myDocumentsPageSize}
                  total={areaAdminDocuments.length}
                  onPageChange={setMyDocumentsPage}
                  onPageSizeChange={(size) => {
                    setMyDocumentsPageSize(size);
                    setMyDocumentsPage(1);
                  }}
                />
              </div>
            )}
            <div className="min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-2 sm:rounded-3xl sm:p-6">
              <DigitalIdCard admin={activeAdmin} />
            </div>
          </section>
        ) : (
        <div className="min-w-0 rounded-2xl border border-[#D6A94F]/35 bg-white p-3 shadow-2xs sm:rounded-3xl sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                <Shield className="h-3.5 w-3.5" />
                <span>Executive Office Bearers</span>
              </p>
              <h2 className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">
                Administrator Digital ID Cards ({administrators.length})
              </h2>
              <p className="text-xs text-[#687586]">
                Generated using the unified TNHOA portrait ID layout with each administrator&apos;s official designation and unique TNHOA ID.
              </p>
            </div>
            <Badge variant="goldSolid">Active administrator accounts</Badge>
          </div>

          <div className="grid min-w-0 gap-4 lg:grid-cols-12 lg:gap-6">
            <div className="min-w-0 space-y-2.5 lg:col-span-5">
              {administrators.map((admin) => {
                const isSelected = activeOfficial.id === admin.id;
                const isSuper = admin.role === "SUPER_ADMIN";
                return (
                  <button
                    key={admin.id}
                    type="button"
                    onClick={() => setSelectedOfficialId(admin.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#101E32] bg-[#101E32] text-white shadow-md"
                        : "border-[#E5E7EB] bg-[#F4F2ED]/40 text-[#101E32] hover:border-[#147D78]"
                    }`}
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <span className="min-w-0 break-words font-heading text-sm font-extrabold">
                        {admin.name}
                      </span>
                      <span className="shrink-0"><Badge
                        variant={
                          isSuper
                            ? "goldSolid"
                            : isSelected
                              ? "teal"
                              : "muted"
                        }
                      >
                        {isSuper ? "SUPER ADMIN" : "ADMIN"}
                      </Badge></span>
                    </div>
                    <p
                      className={`mt-1 text-xs font-bold ${
                        isSelected ? "text-[#D6A94F]" : "text-[#147D78]"
                      }`}
                    >
                      {admin.designation || admin.title} •{" "}
                      <span className="font-mono">{admin.memberIdNumber}</span>
                    </p>
                    <p
                      className={`mt-1 break-words text-xs ${
                        isSelected ? "text-slate-300" : "text-[#687586]"
                      }`}
                    >
                      {admin.email} • {admin.phone}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-2 sm:rounded-3xl sm:p-6">
                {activeOfficial ? (
                  <DigitalIdCard admin={activeOfficial} />
                ) : (
                  <EmptyState
                    title="No administrators found"
                    description="Active administrator accounts will appear here."
                  />
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        <section className="min-w-0 space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-2xs sm:rounded-3xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                <FileText className="h-3.5 w-3.5" />
                <span>
                  {activeAdmin?.role === "AREA_ADMIN"
                    ? "My Area Certificates"
                    : "Area Executive Submissions"}
                </span>
              </p>
              <h2 className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">
                Area Certificates &amp; Documents ({areaAdminDocuments.length})
              </h2>
              <p className="text-xs text-[#687586]">
                {activeAdmin?.role === "AREA_ADMIN"
                  ? "Your submitted area certificates and supporting documents."
                  : "All area document submissions across Tamil Nadu."}
              </p>
            </div>
            <Link
              href={
                activeAdmin?.role === "AREA_ADMIN"
                  ? "/area/documents"
                  : "/licenses?tab=area-docs"
              }
              className="text-xs font-bold text-[#147D78] hover:underline"
            >
              {activeAdmin?.role === "AREA_ADMIN" ? "View my documents" : "Review submissions"}
            </Link>
          </div>
          {areaAdminDocuments.length === 0 ? (
            <EmptyState
              title="No area certificates submitted"
              description="Area Executive certificate and document submissions will appear here."
            />
          ) : (
            <>
            <div className="hidden overflow-x-auto rounded-2xl border border-[#E5E7EB] md:block">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-[#F4F2ED] text-[11px] font-bold uppercase tracking-wider text-[#101E32]">
                  <tr>
                    <th className="px-4 py-3">Document</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Submitted By</th>
                    <th className="px-4 py-3">License Type / Number</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {pageAreaDocuments.map((document) => (
                    <tr key={document.id}>
                      <td className="px-4 py-3 font-semibold text-[#101E32]">
                        {document.documentName}
                      </td>
                      <td className="px-4 py-3">{document.assignedArea}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{document.areaAdminName}</div>
                        <div className="text-[11px] text-[#687586]">{document.areaAdminEmail}</div>
                      </td>
                      <td className="px-4 py-3">
                        {document.licenseType ?? "OTHER"}
                        {document.licenseNumber ? ` • ${document.licenseNumber}` : ""}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={document.status === "APPROVED" ? "teal" : "muted"}>
                          {document.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {formatDisplayDate(document.submissionDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid min-w-0 gap-3 md:hidden">
              {pageAreaDocuments.map((document) => (
                <article
                  key={document.id}
                  className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-3.5"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-[#101E32]">
                        {document.documentName}
                      </p>
                      <p className="mt-1 break-words text-xs text-[#147D78]">
                        {document.assignedArea}
                      </p>
                    </div>
                    <span className="shrink-0">
                      <Badge variant={document.status === "APPROVED" ? "teal" : "muted"}>
                        {document.status}
                      </Badge>
                    </span>
                  </div>
                  <dl className="mt-3 grid gap-2 border-t border-[#E5E7EB] pt-3 text-xs">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-[#687586]">Submitted by</dt>
                      <dd className="mt-0.5 break-words font-semibold text-[#101E32]">{document.areaAdminName}</dd>
                      <dd className="break-all text-[11px] text-[#687586]">{document.areaAdminEmail}</dd>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-[#687586]">Type / Number</dt>
                        <dd className="mt-0.5 break-words text-[#172B43]">
                          {document.licenseType ?? "OTHER"}{document.licenseNumber ? ` • ${document.licenseNumber}` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-[#687586]">Submitted</dt>
                        <dd className="mt-0.5 text-[#172B43]">{formatDisplayDate(document.submissionDate)}</dd>
                      </div>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
            </>
          )}
        </section>
        {areaAdminDocuments.length > 0 && (
          <PaginationControls
            page={currentAreaDocsPage}
            pageSize={areaDocsPageSize}
            total={areaAdminDocuments.length}
            onPageChange={setAreaDocsPage}
            onPageSizeChange={(size) => {
              setAreaDocsPageSize(size);
              setAreaDocsPage(1);
            }}
          />
        )}

        {/* Approved Members Common ID Cards */}
        <div className="space-y-4">
          <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-3 sm:flex-row sm:items-center sm:rounded-3xl sm:p-5">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                <Award className="h-3.5 w-3.5" />
                <span>Approved Members</span>
              </p>
              <p className="mt-0.5 font-heading text-base font-extrabold text-[#101E32]">
                Member Certificates &amp; Common ID Cards ({approvedMembers.length})
              </p>
              <p className="text-xs text-[#687586]">
                Each member holds one Common ID Card and one Membership Certificate per registered area (no duplicate certificates when adding same-area branches).
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setMemberPage(1);
                  setSelectedMemberId(null);
                }}
                placeholder="Search approved members..."
                className="pl-10"
              />
            </div>
          </div>

              {filtered.length === 0 ? (
            <EmptyState
              title="No approved members yet"
              description="Approved hostel owner members will appear here with their Area Certificate and unified QR Digital ID Card."
            />
          ) : (
            <div className="grid min-w-0 gap-4 lg:grid-cols-12 lg:gap-6">
              <div className="min-w-0 space-y-2.5 lg:col-span-4">
                {pageMembers.map((m) => {
                  const isSelected = activeMember?.id === m.id;
                  const memberHostels = hostels.filter(
                    (h) => h.ownerId === (m.backendUserId ?? m.id)
                  );
                  const areaCertCount = buildAreaCredentialRecords(
                    m,
                    memberHostels,
                    areas
                  ).length;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMemberId(m.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#101E32] bg-[#101E32] text-white shadow-md"
                          : "border-[#E5E7EB] bg-white text-[#101E32] hover:border-[#147D78]"
                      }`}
                    >
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <span className="min-w-0 break-words font-heading text-sm font-extrabold">
                          {m.ownerName}
                        </span>
                        <div className="flex shrink-0 flex-wrap justify-end gap-1">
                          {areaCertCount > 1 && (
                            <Badge variant={isSelected ? "gold" : "muted"}>
                              {areaCertCount} Areas
                            </Badge>
                          )}
                          <Badge variant={isSelected ? "goldSolid" : "teal"}>
                            Approved
                          </Badge>
                        </div>
                      </div>
                      <p
                        className={`mt-1 font-mono text-xs font-semibold ${
                          isSelected ? "text-[#D6A94F]" : "text-[#147D78]"
                        }`}
                      >
                        {m.membershipNumber ?? m.applicationRef}
                      </p>
                      <p
                        className={`mt-1 break-words text-xs ${
                          isSelected ? "text-slate-300" : "text-[#687586]"
                        }`}
                      >
                        {m.hostelName} • {m.area}
                      </p>
                    </button>
                  );
                })}
              </div>

              {activeMember && (
                <div className="min-w-0 lg:col-span-8">
                  <AreaCredentialsSection member={activeMember} />
                </div>
              )}
            </div>
          )}
          {filtered.length > 0 && (
            <PaginationControls
              page={currentMemberPage}
              pageSize={memberPageSize}
              total={filtered.length}
              onPageChange={(nextPage) => {
                setMemberPage(nextPage);
                setSelectedMemberId(null);
              }}
              onPageSizeChange={(size) => {
                setMemberPageSize(size);
                setMemberPage(1);
                setSelectedMemberId(null);
              }}
            />
          )}
        </div>
      </div>
    </AdminShell>
  );
}

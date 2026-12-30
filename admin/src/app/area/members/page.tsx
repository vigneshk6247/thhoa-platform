"use client";

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Eye, Lock, Search, X } from "lucide-react";
import { inferHostelCategory } from "@/lib/licenseHelpers";
import {
  filterMembersByAreas,
  formatAdminAssignedAreas,
  formatDisplayDate,
  getAdminAssignedAreas,
  getMemberAllHostels,
} from "@/lib/portalHelpers";
import type { MemberAccount } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MemberHostelsList } from "@/components/portal/MemberHostelsList";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { AreaMemberDocuments } from "@/components/portal/AreaMemberDocuments";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AreaAdminMembersPage() {
  const { activeAdmin, members, hostels } = usePortal();
  const assignedAreas = getAdminAssignedAreas(activeAdmin);
  const assignedArea = formatAdminAssignedAreas(activeAdmin) || "Assigned Areas";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [inspectMember, setInspectMember] = useState<MemberAccount | null>(
    null
  );

  // Include members whose primary registration OR added branch hostel is in any assigned area
  const areaMembers = useMemo(
    () => filterMembersByAreas(members, assignedAreas, hostels),
    [members, assignedAreas, hostels]
  );

  useEffect(() => {
    const paramId = new URLSearchParams(window.location.search).get("memberId");
    if (!paramId) return;
    const match = areaMembers.find((m) => m.id === paramId);
    if (!match) return;
    Promise.resolve().then(() => setInspectMember(match));
  }, [areaMembers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return areaMembers.filter((m) => {
      const matchStatus =
        statusFilter === "All" || m.membershipStatus === statusFilter;
      const matchQ =
        !q ||
        m.ownerName.toLowerCase().includes(q) ||
        m.hostelName.toLowerCase().includes(q) ||
        (m.membershipNumber ?? m.applicationRef).toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [areaMembers, statusFilter, search]);
  const pageMembers = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area Members — ${assignedArea}`}
      subtitle="Read-only directory of members belonging strictly to your assigned area."
    >
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-2xl border border-[#147D78]/30 bg-white p-4 text-xs text-[#172B43]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
          <p>
            <strong className="text-[#101E32]">Read-Only Access:</strong> Area
            Executive Admins can search and view member profiles in{" "}
            <strong>{assignedArea}</strong> only. Approving, rejecting, editing,
            suspending, or deleting members is restricted to Super Admin.
          </p>
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search owner, centre, ID, phone..."
              className="pl-10"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter area members by status"
            className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
          >
            <option value="All">All Statuses ({areaMembers.length})</option>
            <option value="ACTIVE">Approved / Active</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No area members found"
            description={`No members match your filter inside ${assignedArea}.`}
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setStatusFilter("All");
              setPage(1);
            }}
          />
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-[#E5E7EB] bg-white shadow-2xs">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#101E32] text-white">
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Member Photo &amp; Name
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Centre Name
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    Membership ID
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">Phone</th>
                  <th className="px-4 py-3.5 font-heading font-bold">
                    District &amp; Area
                  </th>
                  <th className="px-4 py-3.5 font-heading font-bold">Status</th>
                  <th className="px-4 py-3.5 font-heading font-bold text-right">
                    Profile
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {pageMembers.map((m) => {
                  const totalHostels = getMemberAllHostels(m, hostels).length;
                  return (
                  <tr key={m.id} className="hover:bg-[#F4F2ED]/50">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB]">
                          <MemberProfilePhoto
                            member={m}
                            alt={m.ownerName}
                            fill
                            sizes="40px"
                            className="object-cover object-top"
                          />
                        </div>
                        <span className="font-heading text-sm font-bold text-[#101E32]">
                          {m.ownerName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#101E32]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{m.hostelName}</span>
                        {totalHostels > 1 && (
                          <Badge variant="gold">{totalHostels} Hostels</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#147D78]">
                      {m.membershipNumber ?? m.applicationRef}
                    </td>
                    <td className="px-4 py-3.5 text-[#172B43]">{m.phone}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#101E32]">{m.district}</p>
                      <p className="text-[#687586]">{m.area}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <MembershipStatusBadge status={m.membershipStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setInspectMember(m)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Details</span>
                      </Button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 0 && (
          <PaginationControls
            page={page}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* Read-Only Member Profile Modal */}
      <Dialog.Root
        open={Boolean(inspectMember)}
        onOpenChange={(open) => !open && setInspectMember(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            {inspectMember && (
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-[#E5E7EB]">
                      <MemberProfilePhoto
                        member={inspectMember}
                        alt={inspectMember.ownerName}
                        fill
                        sizes="56px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div>
                      <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                        {inspectMember.ownerName}
                      </Dialog.Title>
                      <p className="text-xs font-semibold text-[#147D78]">
                        {inspectMember.membershipNumber ??
                          inspectMember.applicationRef}
                      </p>
                    </div>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close member details"
                      className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                <dl className="grid gap-3 rounded-2xl bg-[#F4F2ED]/60 p-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#687586]">Centre / Hostel</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">
                      {inspectMember.hostelName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Status</dt>
                    <dd className="mt-1">
                      <MembershipStatusBadge
                        status={inspectMember.membershipStatus}
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Phone</dt>
                    <dd className="mt-0.5 font-semibold text-[#101E32]">
                      {inspectMember.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Email</dt>
                    <dd className="mt-0.5 truncate font-semibold text-[#101E32]">
                      {inspectMember.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Hostel Category</dt>
                    <dd className="mt-0.5 font-semibold text-[#101E32]">
                      {inferHostelCategory(inspectMember) === "WOMENS"
                        ? "Women's Hostel"
                        : "Men's Hostel"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Registration Date</dt>
                    <dd className="mt-0.5 font-semibold text-[#101E32]">
                      {formatDisplayDate(inspectMember.registrationDate) || "Unavailable"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#687586]">District &amp; Area</dt>
                    <dd className="mt-0.5 font-semibold text-[#101E32]">
                      {inspectMember.district} • {inspectMember.area}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#687586]">Address</dt>
                    <dd className="mt-0.5 font-semibold text-[#101E32]">
                      {inspectMember.address} – {inspectMember.pinCode}
                    </dd>
                  </div>
                </dl>

                <MemberHostelsList
                  member={inspectMember}
                  areaHighlight={assignedArea}
                />

                <AreaMemberDocuments member={inspectMember} />

                <p className="text-[11px] text-[#687586]">
                  Read-only view. Contact Super Admin for membership edits or
                  status changes.
                </p>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AdminShell>
  );
}

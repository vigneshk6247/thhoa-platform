"use client";

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { Eye, PauseCircle, RotateCcw, Search, X } from "lucide-react";
import { inferHostelCategory } from "@/lib/licenseHelpers";
import {
  formatDisplayDate,
  getMemberAllHostels,
  getMembershipValidityLabel,
  isMemberApproved,
  normalizeAreaKey,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MemberProfileCard } from "@/components/portal/MemberProfileCard";
import { MemberHostelsList } from "@/components/portal/MemberHostelsList";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { AreaCredentialsSection } from "@/components/portal/AreaCredentialsSection";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MemberAccount } from "@/types/portal";

export default function AdminAllMembersPage() {
  const {
    activeAdmin,
    members,
    hostels,
    districts,
    areas,
    suspendMemberAccount,
    reinstateMemberAccount,
  } = usePortal();

  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";

  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [planFilter, setPlanFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [viewTarget, setViewTarget] = useState<MemberAccount | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<MemberAccount | null>(
    null
  );

  useEffect(() => {
    const paramId = new URLSearchParams(window.location.search).get("memberId");
    if (!paramId) return;
    const match = members.find((m) => m.id === paramId);
    if (!match) return;
    Promise.resolve().then(() => setViewTarget(match));
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const allMemberHostels = getMemberAllHostels(m, hostels);
      const matchDist =
        districtFilter === "All" ||
        m.district === districtFilter ||
        allMemberHostels.some((h) => h.district === districtFilter);
      const matchArea =
        areaFilter === "All" ||
        normalizeAreaKey(m.area) === normalizeAreaKey(areaFilter) ||
        allMemberHostels.some(
          (h) => normalizeAreaKey(h.area) === normalizeAreaKey(areaFilter)
        );
      const matchStatus =
        statusFilter === "All" || m.membershipStatus === statusFilter;
      const matchPlan =
        planFilter === "All" || m.subscriptionTier === planFilter;
      const matchQ =
        !q ||
        m.ownerName.toLowerCase().includes(q) ||
        allMemberHostels.some((h) => h.name.toLowerCase().includes(q)) ||
        (m.membershipNumber ?? m.applicationRef).toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q);
      return matchDist && matchArea && matchStatus && matchPlan && matchQ;
    });
  }, [members, hostels, districtFilter, areaFilter, statusFilter, planFilter, search]);
  const pageMembers = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="All Members Directory"
      subtitle="Browse, search, and filter all hostel & PG owners across Tamil Nadu."
    >
      <div className="space-y-6">
        <div className="grid gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search owner, hostel, ID..."
              className="pl-10"
            />
          </div>

          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by district"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="All">All Districts</option>
            {districts.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by area"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="All">All Areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="All">All Statuses</option>
            <option value="ACTIVE">Approved / Active</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by membership plan"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="All">All Plans</option>
            <option value="ORDINARY_ANNUAL">Ordinary Annual Year Plan</option>
            <option value="ELITE_LIFETIME">Elite Lifetime Plan</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No members match these filters"
            description="Reset filters to view all registered members."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch("");
              setDistrictFilter("All");
              setAreaFilter("All");
              setStatusFilter("All");
              setPlanFilter("All");
              setPage(1);
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {pageMembers.map((member) => (
              <MemberProfileCard
                key={member.id}
                member={member}
                actions={
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setViewTarget(member)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View Details &amp; Hostels</span>
                    </Button>
                    {!isReadOnlyAdmin && member.membershipStatus === "ACTIVE" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-amber-700 hover:bg-amber-50"
                        onClick={() => setSuspendTarget(member)}
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        <span>Suspend</span>
                      </Button>
                    )}
                    {!isReadOnlyAdmin && member.membershipStatus === "SUSPENDED" && (
                      <Button
                        type="button"
                        variant="teal"
                        size="sm"
                        onClick={() => {
                          reinstateMemberAccount(member.id);
                          toast.success(`Reinstated ${member.ownerName}.`);
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reinstate</span>
                      </Button>
                    )}
                  </>
                }
              />
            ))}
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

      {/* Member Full Profile & Hostels Dialog */}
      <Dialog.Root
        open={Boolean(viewTarget)}
        onOpenChange={(open) => !open && setViewTarget(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            {viewTarget && (
              <div className="space-y-6">
                <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 overflow-hidden rounded-2xl border-2 border-[#D6A94F]">
                      <MemberProfilePhoto
                        member={viewTarget}
                        alt={viewTarget.ownerName}
                        fill
                        sizes="64px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div>
                      <Dialog.Title className="font-heading text-xl font-extrabold text-[#101E32]">
                        {viewTarget.ownerName}
                      </Dialog.Title>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#147D78]">
                        {viewTarget.membershipNumber ?? viewTarget.applicationRef}
                      </p>
                      <div className="mt-1.5">
                        <MembershipStatusBadge status={viewTarget.membershipStatus} />
                      </div>
                    </div>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close details"
                      className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                <dl className="grid gap-4 rounded-2xl bg-[#F4F2ED]/60 p-5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#687586]">Phone</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">{viewTarget.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Email</dt>
                    <dd className="mt-0.5 break-all font-bold text-[#101E32]">{viewTarget.email}</dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Hostel Category</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">
                      {inferHostelCategory(viewTarget) === "WOMENS"
                        ? "Women's Hostel"
                        : "Men's Hostel"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Primary District &amp; Area</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">
                      {viewTarget.district} • {viewTarget.area}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Registration Date</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">
                      {formatDisplayDate(viewTarget.registrationDate) || "Unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Membership Plan</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">
                      {viewTarget.subscriptionTier === "ELITE_LIFETIME"
                        ? "Elite Lifetime Plan"
                        : "Ordinary Annual Year Plan"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#687586]">Validity Date</dt>
                    <dd className="mt-0.5 font-bold text-[#101E32]">
                      {viewTarget.role === "AREA_ADMIN"
                        ? "Lifetime Membership"
                        : viewTarget.subscriptionTier === "ELITE_LIFETIME"
                          ? "Lifetime • No expiry"
                          : viewTarget.validityDate
                            ? getMembershipValidityLabel(
                                viewTarget.subscriptionTier,
                                viewTarget.validityDate
                              )
                            : "Pending Approval"}
                    </dd>
                  </div>
                  <div className="sm:col-span-3">
                    <dt className="text-[#687586]">Primary Address</dt>
                    <dd className="mt-0.5 font-semibold text-[#101E32]">
                      {viewTarget.address} – {viewTarget.pinCode}
                    </dd>
                  </div>
                </dl>

                <MemberHostelsList member={viewTarget} />

                {isMemberApproved(viewTarget) && (
                  <div className="border-t border-[#E5E7EB] pt-5">
                    <AreaCredentialsSection member={viewTarget} />
                  </div>
                )}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmActionDialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => !open && setSuspendTarget(null)}
        title="Suspend Member"
        description={
          suspendTarget
            ? `Suspend ${suspendTarget.ownerName}'s membership? Their dashboard will display a suspension status until reinstated.`
            : ""
        }
        confirmLabel="Confirm Suspend"
        confirmVariant="default"
        onConfirm={() => {
          if (!suspendTarget) return;
          suspendMemberAccount(suspendTarget.id);
          toast.info(`Suspended ${suspendTarget.ownerName}.`);
          setSuspendTarget(null);
        }}
      />
    </AdminShell>
  );
}

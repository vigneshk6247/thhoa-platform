"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PauseCircle, RotateCcw, Search } from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MemberProfileCard } from "@/components/portal/MemberProfileCard";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MemberAccount } from "@/types/portal";

export default function AdminAllMembersPage() {
  const {
    members,
    districts,
    areas,
    suspendMemberAccount,
    reinstateMemberAccount,
  } = usePortal();

  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [suspendTarget, setSuspendTarget] = useState<MemberAccount | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const matchDist =
        districtFilter === "All" || m.district === districtFilter;
      const matchArea = areaFilter === "All" || m.area === areaFilter;
      const matchStatus =
        statusFilter === "All" || m.membershipStatus === statusFilter;
      const matchQ =
        !q ||
        m.ownerName.toLowerCase().includes(q) ||
        m.hostelName.toLowerCase().includes(q) ||
        (m.membershipNumber ?? m.applicationRef).toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q);
      return matchDist && matchArea && matchStatus && matchQ;
    });
  }, [members, districtFilter, areaFilter, statusFilter, search]);

  return (
    <AdminShell
      requiredRole="SUPER_ADMIN"
      title="All Members Directory"
      subtitle="Browse, search, and filter all hostel & PG owners across Tamil Nadu."
    >
      <div className="space-y-6">
        <div className="grid gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search owner, hostel, ID..."
              className="pl-10"
            />
          </div>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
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
            onChange={(e) => setAreaFilter(e.target.value)}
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
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="All">All Statuses</option>
            <option value="ACTIVE">Approved / Active</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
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
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((member) => (
              <MemberProfileCard
                key={member.id}
                member={member}
                actions={
                  <>
                    {member.membershipStatus === "ACTIVE" && (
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
                    {member.membershipStatus === "SUSPENDED" && (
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
      </div>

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

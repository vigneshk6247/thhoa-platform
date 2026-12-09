"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { filterMembersByArea, isMemberApproved } from "@/lib/portalHelpers";
import type { AreaAdminAssignment, MemberAccount } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminExecutivesPage() {
  const {
    areaAdmins,
    areas,
    members,
    meetings,
    addAreaAdmin,
    reassignAreaExecutive,
    removeAreaExecutive,
    toggleAreaAdmin,
  } = usePortal();

  const [selectedArea, setSelectedArea] = useState(
    areas.find((a) => !areaAdmins.some((e) => e.assignedArea === a.name))?.name ??
      areas[0]?.name ??
      ""
  );
  const [memberSearch, setMemberSearch] = useState("");
  const [assignTarget, setAssignTarget] = useState<MemberAccount | null>(null);

  const [reassignTarget, setReassignTarget] =
    useState<AreaAdminAssignment | null>(null);
  const [reassignArea, setReassignArea] = useState("");
  const [removeTarget, setRemoveTarget] =
    useState<AreaAdminAssignment | null>(null);

  const areaMembers = useMemo(
    () => filterMembersByArea(members, selectedArea),
    [members, selectedArea]
  );

  const filteredAreaMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return areaMembers;
    return areaMembers.filter(
      (m) =>
        m.ownerName.toLowerCase().includes(q) ||
        m.hostelName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.membershipNumber ?? m.applicationRef).toLowerCase().includes(q)
    );
  }, [areaMembers, memberSearch]);

  const currentAreaExecutive = useMemo(
    () =>
      areaAdmins.find(
        (exec) =>
          exec.assignedArea.trim().toLowerCase() ===
          selectedArea.trim().toLowerCase()
      ),
    [areaAdmins, selectedArea]
  );

  const handleConfirmAssign = () => {
    if (!assignTarget || !selectedArea) return;
    const matchedArea = areas.find((a) => a.name === selectedArea);
    addAreaAdmin(
      assignTarget.ownerName,
      assignTarget.email,
      selectedArea,
      assignTarget.phone,
      matchedArea?.districtName ?? assignTarget.district,
      assignTarget.ownerPhoto || "/images/user-icon.webp"
    );
    toast.success(
      `Assigned ${assignTarget.ownerName} as Area Executive Admin for ${selectedArea}.`
    );
    setAssignTarget(null);
  };

  return (
    <AdminShell
      requiredRole="SUPER_ADMIN"
      title="Area Executive Admins"
      subtitle="Assign coordinators to Tamil Nadu districts and areas, view area member/meeting counts, or update assignments."
    >
      <div className="space-y-6">
        {/* Select Area & Assign from Area Members */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
            <div className="flex items-center gap-2.5">
              <UserCog className="h-5 w-5 text-[#147D78]" />
              <div>
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Assign Area Executive from Area Members
                </h2>
                <p className="text-xs text-[#687586]">
                  Select a District &amp; Area to list its members, then click
                  Assign and confirm. Demo login password: <code>AreaAdmin@2026</code>
                </p>
              </div>
            </div>
            <Badge variant="muted">
              {areaMembers.length}{" "}
              {areaMembers.length === 1 ? "Member" : "Members"} in Selected Area
            </Badge>
          </div>

          {/* Dropdown & Search Controls */}
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="executive-area-select"
                className="mb-1 block text-xs font-bold uppercase text-[#101E32]"
              >
                Select District &amp; Area *
              </label>
              <select
                id="executive-area-select"
                value={selectedArea}
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setMemberSearch("");
                }}
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#172B43]"
              >
                {areas.map((a) => {
                  const count = filterMembersByArea(members, a.name).length;
                  return (
                    <option key={a.id} value={a.name}>
                      {a.name} ({count} {count === 1 ? "member" : "members"})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="executive-member-search"
                className="mb-1 block text-xs font-bold uppercase text-[#101E32]"
              >
                Filter Members in {selectedArea}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
                <Input
                  id="executive-member-search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search owner name, hostel, email, phone..."
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          {/* Current Assignment Status Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/70 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#101E32]">
              <MapPin className="h-4 w-4 text-[#D6A94F]" />
              <span>Area: {selectedArea}</span>
            </div>
            {currentAreaExecutive ? (
              <div className="flex items-center gap-2 text-[#147D78] font-bold">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  Current Area Executive: {currentAreaExecutive.name} (
                  {currentAreaExecutive.email})
                </span>
              </div>
            ) : (
              <span className="font-semibold text-amber-700">
                No Area Executive assigned yet — choose a member below
              </span>
            )}
          </div>

          {/* Members List for Selected Area */}
          {filteredAreaMembers.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F4F2ED]/40 p-8 text-center">
              <Users className="mx-auto h-7 w-7 text-[#687586]" />
              <p className="mt-2 font-heading text-sm font-bold text-[#101E32]">
                No members found in {selectedArea}
              </p>
              <p className="mt-1 text-xs text-[#687586]">
                {memberSearch
                  ? "Try clearing your search filter."
                  : "No registered hostel owners belong to this area yet."}
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {filteredAreaMembers.map((member) => {
                const isAlreadyAssigned =
                  currentAreaExecutive &&
                  currentAreaExecutive.email.trim().toLowerCase() ===
                    member.email.trim().toLowerCase();

                return (
                  <div
                    key={member.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors ${
                      isAlreadyAssigned
                        ? "border-[#147D78]/40 bg-[#147D78]/5"
                        : "border-[#E5E7EB] bg-white hover:border-[#101E32]/25"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]">
                          <SafeImage
                            src={member.ownerPhoto || "/images/user-icon.webp"}
                            alt={member.ownerName}
                            fill
                            sizes="48px"
                            className="object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate font-heading text-sm font-extrabold text-[#101E32]">
                            {member.ownerName}
                          </h3>
                          <p className="flex items-center gap-1 truncate text-xs font-semibold text-[#147D78]">
                            <Building2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{member.hostelName}</span>
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#687586]">
                            {member.membershipNumber ?? member.applicationRef}
                          </p>
                        </div>
                      </div>
                      <MembershipStatusBadge status={member.membershipStatus} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3">
                      <div className="space-y-0.5 text-xs text-[#687586]">
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-[#147D78]" />
                          <span className="truncate">{member.email}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                          <span>{member.phone}</span>
                        </p>
                      </div>

                      {isAlreadyAssigned ? (
                        <Button
                          type="button"
                          variant="teal"
                          size="sm"
                          disabled
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Assigned</span>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="gold"
                          size="sm"
                          onClick={() => setAssignTarget(member)}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Assign</span>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
            Assigned Area Executive Admins ({areaAdmins.length})
          </h2>
        </div>

        {/* Reassign Inline Modal */}
        {reassignTarget && (
          <div className="rounded-3xl border border-[#147D78]/40 bg-white p-6 shadow-md">
            <h3 className="font-heading text-base font-extrabold text-[#101E32]">
              Change Assigned Area for {reassignTarget.name}
            </h3>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <select
                value={reassignArea}
                onChange={(e) => setReassignArea(e.target.value)}
                className="flex h-11 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
              >
                {areas.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReassignTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  onClick={() => {
                    const matched = areas.find((a) => a.name === reassignArea);
                    reassignAreaExecutive(
                      reassignTarget.id,
                      matched?.districtName ?? reassignTarget.assignedDistrict,
                      reassignArea
                    );
                    toast.success(
                      `Reassigned ${reassignTarget.name} to ${reassignArea}.`
                    );
                    setReassignTarget(null);
                  }}
                >
                  Save Reassignment
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Executive Admins Grid */}
        <div className="grid gap-5 md:grid-cols-2">
          {areaAdmins.map((exec) => {
            const areaMembersCount = filterMembersByArea(
              members,
              exec.assignedArea
            ).length;
            const areaMeetingsCount = meetings.filter(
              (m) => m.area === exec.assignedArea
            ).length;

            return (
              <article
                key={exec.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]">
                        <SafeImage
                          src={exec.photo || "/images/user-icon.webp"}
                          alt={exec.name}
                          fill
                          sizes="56px"
                          className="object-cover object-top"
                        />
                      </div>
                      <div>
                        <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                          {exec.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#147D78]">
                          {exec.assignedDistrict}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleAreaAdmin(exec.id)}
                      className="cursor-pointer"
                    >
                      <Badge variant={exec.active ? "teal" : "muted"}>
                        {exec.active ? "Active" : "Paused"}
                      </Badge>
                    </button>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#687586]">
                    <p className="flex items-center gap-2 font-semibold text-[#101E32]">
                      <MapPin className="h-3.5 w-3.5 text-[#D6A94F]" />
                      <span>{exec.assignedArea}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-[#147D78]" />
                      <span>{exec.email}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                      <span>{exec.phone}</span>
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#F4F2ED]/70 p-3 text-xs font-bold text-[#101E32]">
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#147D78]" />
                      {areaMembersCount} Area Members
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                      {areaMeetingsCount} Area Meetings
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReassignTarget(exec);
                      setReassignArea(exec.assignedArea);
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Change Area</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setRemoveTarget(exec)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <ConfirmActionDialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => !open && setAssignTarget(null)}
        title="Confirm Area Executive Assignment"
        description={
          assignTarget
            ? `Assign ${assignTarget.ownerName} (${assignTarget.hostelName}) as Area Executive Admin for ${selectedArea}?${
                currentAreaExecutive
                  ? ` This will replace current executive ${currentAreaExecutive.name} for ${selectedArea}.`
                  : ""
              }${
                !isMemberApproved(assignTarget)
                  ? ` Note: Member status is currently ${assignTarget.membershipStatus}.`
                  : ""
              }`
            : ""
        }
        confirmLabel="Confirm & Assign"
        confirmVariant="gold"
        onConfirm={handleConfirmAssign}
      />

      <ConfirmActionDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove Area Executive Assignment"
        description={
          removeTarget
            ? `Remove ${removeTarget.name} from ${removeTarget.assignedArea}?`
            : ""
        }
        confirmLabel="Remove Assignment"
        confirmVariant="default"
        onConfirm={() => {
          if (!removeTarget) return;
          removeAreaExecutive(removeTarget.id);
          toast.info(`Removed ${removeTarget.name}.`);
          setRemoveTarget(null);
        }}
      />
    </AdminShell>
  );
}

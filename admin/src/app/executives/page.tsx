"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  Shield,
  Pencil,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import {
  filterMembersByArea,
  filterMembersByAreas,
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  isAreaCoveredByAdmin,
  isMemberApproved,
} from "@/lib/portalHelpers";
import type { AdminUser, AreaAdminAssignment, MemberAccount } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { SafeImage } from "@/components/shared/SafeImage";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { portalService } from "@/services/portal.service";

const STATE_ADMIN_DESIGNATIONS = [
  { value: "STATE_PRESIDENT", label: "State President" },
  { value: "STATE_SECRETARY", label: "State Secretary" },
  { value: "STATE_VICE_PRESIDENT", label: "Vice President" },
  { value: "STATE_JOINT_SECRETARY", label: "Joint Secretary" },
] as const;
type StateAdminDesignation = (typeof STATE_ADMIN_DESIGNATIONS)[number]["value"];

export default function AdminExecutivesPage() {
  const {
    activeAdmin,
    areaAdmins,
    areas,
    members,
    hostels,
    meetings,
    addAreaAdmin,
    assignAreasToExecutive,
    removeAreaExecutive,
    toggleAreaAdmin,
    refreshCurrentSession,
  } = usePortal();

  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";
  const isSuperAdmin = activeAdmin?.role === "SUPER_ADMIN";
  const [stateAdmins, setStateAdmins] = useState<AdminUser[]>([]);
  const [stateAdminEmail, setStateAdminEmail] = useState("");
  const [stateAdminDesignation, setStateAdminDesignation] =
    useState<StateAdminDesignation>("STATE_VICE_PRESIDENT");
  const [editingStateAdmin, setEditingStateAdmin] = useState<AdminUser | null>(null);
  const [replaceStateAdmin, setReplaceStateAdmin] = useState(false);
  const [stateAdminBusy, setStateAdminBusy] = useState(false);
  const [removeStateAdminTarget, setRemoveStateAdminTarget] = useState<AdminUser | null>(null);

  const refreshStateAdmins = useCallback(async () => {
    try {
      setStateAdmins(await portalService.listStateAdmins());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load State Admins.");
    }
  }, []);

  useEffect(() => {
    if (activeAdmin?.role === "SUPER_ADMIN" || activeAdmin?.role === "ADMIN") {
      void portalService.listStateAdmins()
        .then(setStateAdmins)
        .catch((error: unknown) => {
          toast.error(error instanceof Error ? error.message : "Could not load State Admins.");
        });
    }
  }, [activeAdmin?.role]);

  const [selectedArea, setSelectedArea] = useState(
    areas.find((a) => !areaAdmins.some((e) => e.assignedArea === a.name))?.name ??
      areas[0]?.name ??
      ""
  );
  const [memberSearch, setMemberSearch] = useState("");
  const [memberPage, setMemberPage] = useState(1);
  const [memberPageSize, setMemberPageSize] = useState(25);
  const [executivePage, setExecutivePage] = useState(1);
  const [executivePageSize, setExecutivePageSize] = useState(25);
  const [assignTarget, setAssignTarget] = useState<MemberAccount | null>(null);
  const [assignSelectedAreas, setAssignSelectedAreas] = useState<string[]>([]);

  const [managingAreasTarget, setManagingAreasTarget] =
    useState<AreaAdminAssignment | null>(null);
  const [managedAreasSelection, setManagedAreasSelection] = useState<string[]>(
    []
  );
  const [removeTarget, setRemoveTarget] =
    useState<AreaAdminAssignment | null>(null);

  const areaMembers = useMemo(
    () =>
      selectedArea === "ALL"
        ? members
        : filterMembersByArea(members, selectedArea, hostels),
    [members, selectedArea, hostels]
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
  const currentMemberPage = Math.min(
    memberPage,
    Math.max(1, Math.ceil(filteredAreaMembers.length / memberPageSize))
  );
  const pageAreaMembers = filteredAreaMembers.slice(
    (currentMemberPage - 1) * memberPageSize,
    currentMemberPage * memberPageSize
  );
  const currentExecutivePage = Math.min(
    executivePage,
    Math.max(1, Math.ceil(areaAdmins.length / executivePageSize))
  );
  const pageExecutives = areaAdmins.slice(
    (currentExecutivePage - 1) * executivePageSize,
    currentExecutivePage * executivePageSize
  );

  const currentAreaExecutives = useMemo(
    () =>
      selectedArea === "ALL"
        ? areaAdmins.filter((exec) => exec.active)
        : areaAdmins.filter(
            (exec) => exec.active && isAreaCoveredByAdmin(selectedArea, exec)
          ),
    [areaAdmins, selectedArea]
  );

  const openAssignModal = (member: MemberAccount) => {
    const existingExec = areaAdmins.find(
      (exec) =>
        (exec.memberId && exec.memberId === member.id) ||
        exec.email.trim().toLowerCase() === member.email.trim().toLowerCase()
    );
    const existingAreas = existingExec ? getAdminAssignedAreas(existingExec) : [];
    const defaultArea =
      selectedArea !== "ALL" && selectedArea ? selectedArea : member.area;
    const initialSelection = Array.from(
      new Set([...existingAreas, defaultArea].filter(Boolean))
    );
    setAssignSelectedAreas(initialSelection);
    setAssignTarget(member);
  };

  const toggleAssignAreaOption = (areaName: string) => {
    setAssignSelectedAreas((prev) =>
      prev.includes(areaName)
        ? prev.filter((item) => item !== areaName)
        : [...prev, areaName]
    );
  };

  const toggleManagedAreaOption = (areaName: string) => {
    setManagedAreasSelection((prev) =>
      prev.includes(areaName)
        ? prev.filter((item) => item !== areaName)
        : [...prev, areaName]
    );
  };

  const handleConfirmAssign = async () => {
    if (!assignTarget || assignSelectedAreas.length === 0) {
      toast.error("Select at least one area to assign.");
      return;
    }
    try {
      await addAreaAdmin(
        assignTarget.email,
        assignSelectedAreas,
        assignTarget.id
      );
      toast.success(
        `Assigned ${assignTarget.ownerName} as Area Executive Admin for ${assignSelectedAreas.join(", ")}.`
      );
      setAssignTarget(null);
      setAssignSelectedAreas([]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not assign Area Admin.");
    }
  };

  const handleStateAdminSubmit = async () => {
    if (!editingStateAdmin && !stateAdminEmail.trim()) {
      toast.error("Enter the email of an existing verified account.");
      return;
    }
    setStateAdminBusy(true);
    try {
      if (editingStateAdmin) {
        await portalService.updateStateAdmin(
          editingStateAdmin.id,
          stateAdminDesignation,
          replaceStateAdmin
        );
        toast.success(`Updated ${editingStateAdmin.name}'s State Admin designation.`);
      } else {
        await portalService.assignStateAdmin(
          stateAdminEmail.trim(),
          stateAdminDesignation,
          replaceStateAdmin
        );
        toast.success("State Admin assigned.");
      }
      setStateAdminEmail("");
      setEditingStateAdmin(null);
      setReplaceStateAdmin(false);
      await Promise.all([refreshStateAdmins(), refreshCurrentSession()]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update State Admin assignment.");
    } finally {
      setStateAdminBusy(false);
    }
  };

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Admin Management"
      subtitle="Manage statewide designations and Area Admin assignments. State Admins have read-only access and can schedule meetings."
    >
      <div className="space-y-6">
        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:p-6 xl:p-8">
          <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                State Admins
              </h2>
              <p className="text-xs text-[#687586]">
                Statewide designations use the existing ADMIN role; President and Secretary each have one seat.
              </p>
            </div>
          </div>

          {isSuperAdmin && (
            <div className="mt-5 grid gap-3 rounded-2xl bg-[#F4F2ED]/60 p-4 md:grid-cols-[minmax(0,1fr)_minmax(180px,0.7fr)_auto]">
              <div>
                <label htmlFor="state-admin-email" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Existing verified account
                </label>
                <Input
                  id="state-admin-email"
                  type="email"
                  value={editingStateAdmin?.email ?? stateAdminEmail}
                  onChange={(event) => setStateAdminEmail(event.target.value)}
                  disabled={stateAdminBusy || Boolean(editingStateAdmin)}
                  placeholder="person@example.com"
                />
              </div>
              <div>
                <label htmlFor="state-admin-designation" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Designation
                </label>
                <select
                  id="state-admin-designation"
                  value={stateAdminDesignation}
                  onChange={(event) => {
                    const selected = STATE_ADMIN_DESIGNATIONS.find(
                      (option) => option.value === event.target.value
                    );
                    if (selected) setStateAdminDesignation(selected.value);
                  }}
                  disabled={stateAdminBusy}
                  className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
                >
                  {STATE_ADMIN_DESIGNATIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button type="button" disabled={stateAdminBusy} onClick={() => void handleStateAdminSubmit()}>
                  {stateAdminBusy ? "Saving..." : editingStateAdmin ? "Update designation" : "Assign State Admin"}
                </Button>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#596575] md:col-span-3">
                <input
                  type="checkbox"
                  checked={replaceStateAdmin}
                  onChange={(event) => setReplaceStateAdmin(event.target.checked)}
                  className="h-4 w-4 accent-[#147D78]"
                />
                Replace an occupied President or Secretary seat; the outgoing administrator returns to the MEMBER role.
              </label>
              {editingStateAdmin && (
                <button
                  type="button"
                  className="text-left text-xs font-semibold text-[#147D78] underline md:col-span-3"
                  onClick={() => {
                    setEditingStateAdmin(null);
                    setStateAdminEmail("");
                    setReplaceStateAdmin(false);
                  }}
                >
                  Cancel designation update
                </button>
              )}
            </div>
          )}

          {stateAdmins.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-[#E5E7EB] p-6 text-center text-sm text-[#687586]">
              No State Admins have been assigned.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {stateAdmins.map((admin) => (
                <article key={admin.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] p-4">
                  <div className="min-w-0">
                    <p className="break-words font-bold text-[#101E32]">{admin.name}</p>
                    <p className="break-all text-xs text-[#687586]">{admin.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge variant="teal">
                        {STATE_ADMIN_DESIGNATIONS.find((item) => item.value === admin.designation)?.label ?? "Admin"}
                      </Badge>
                      <Badge variant={admin.status === "ACTIVE" ? "muted" : "goldSolid"}>
                        {admin.status ?? "ACTIVE"}
                      </Badge>
                    </div>
                  </div>
                  {isSuperAdmin && (
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Update ${admin.name}'s designation`}
                        onClick={() => {
                          setEditingStateAdmin(admin);
                          const designation = STATE_ADMIN_DESIGNATIONS.find(
                            (item) => item.value === admin.designation
                          );
                          setStateAdminDesignation(designation?.value ?? "STATE_VICE_PRESIDENT");
                          setReplaceStateAdmin(false);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        aria-label={`Remove ${admin.name} as State Admin`}
                        onClick={() => setRemoveStateAdminTarget(admin)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Select Area & Assign from Area Members */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:p-6 xl:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
            <div className="flex items-center gap-2.5">
              <UserCog className="h-5 w-5 text-[#147D78]" />
              <div>
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Assign Area Executive(s) from Members
                </h2>
                <p className="text-xs text-[#687586]">
                  Assign an existing registered member to one or more areas. Their current account credentials remain unchanged.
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
                  setMemberPage(1);
                }}
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#172B43]"
              >
                <option value="ALL">
                  All Registered Areas ({members.length} members)
                </option>
                {areas.map((a) => {
                  const count = filterMembersByArea(members, a.name, hostels).length;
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
                Filter Members in {selectedArea === "ALL" ? "All Areas" : selectedArea}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
                <Input
                  id="executive-member-search"
                  value={memberSearch}
                  onChange={(e) => {
                    setMemberSearch(e.target.value);
                    setMemberPage(1);
                  }}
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
              <span>
                {selectedArea === "ALL"
                  ? "Scope: All Areas"
                  : `Area: ${selectedArea}`}
              </span>
            </div>
            {currentAreaExecutives.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 font-bold text-[#147D78]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Active Executive(s) ({currentAreaExecutives.length}):{" "}
                  {currentAreaExecutives.map((exec) => exec.name).join(", ")}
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
                No members found in {selectedArea === "ALL" ? "selected filter" : selectedArea}
              </p>
              <p className="mt-1 text-xs text-[#687586]">
                {memberSearch
                  ? "Try clearing your search filter."
                  : "No registered hostel owners belong to this area yet."}
              </p>
            </div>
          ) : (
            <>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {pageAreaMembers.map((member) => {
                const matchingExec = areaAdmins.find(
                  (exec) =>
                    (exec.memberId && exec.memberId === member.id) ||
                    exec.email.trim().toLowerCase() ===
                      member.email.trim().toLowerCase()
                );
                const isCoveringSelectedArea = Boolean(
                  matchingExec &&
                    (selectedArea === "ALL"
                      ? getAdminAssignedAreas(matchingExec).length > 0
                      : isAreaCoveredByAdmin(selectedArea, matchingExec))
                );

                return (
                  <div
                    key={member.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors ${
                      isCoveringSelectedArea
                        ? "border-[#147D78]/40 bg-[#147D78]/5"
                        : "border-[#E5E7EB] bg-white hover:border-[#101E32]/25"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]">
                          <MemberProfilePhoto
                            member={member}
                            alt={member.ownerName}
                            fill
                            sizes="48px"
                            className="object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="break-words font-heading text-sm font-extrabold text-[#101E32]">
                            {member.ownerName}
                          </h3>
                          <p className="flex min-w-0 items-center gap-1 text-xs font-semibold text-[#147D78]">
                            <Building2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="break-words">{member.hostelName}</span>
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
                          <span className="break-all">{member.email}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                          <span>{member.phone}</span>
                        </p>
                      </div>

                      {!isReadOnlyAdmin && (
                        <Button
                          type="button"
                          variant={isCoveringSelectedArea ? "teal" : "gold"}
                          size="sm"
                          onClick={() => openAssignModal(member)}
                        >
                          {isCoveringSelectedArea ? (
                            <RefreshCw className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {matchingExec
                              ? "Assign / Add Areas"
                              : "Assign"}
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>
                );
                })}
              </div>
              <PaginationControls
                page={currentMemberPage}
                pageSize={memberPageSize}
                total={filteredAreaMembers.length}
                onPageChange={setMemberPage}
                onPageSizeChange={(size) => {
                  setMemberPageSize(size);
                  setMemberPage(1);
                }}
              />
            </>
          )}
        </div>

        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
            Assigned Area Executive Admins ({areaAdmins.length})
          </h2>
        </div>

        {/* Manage Multiple Assigned Areas Inline Panel */}
        {managingAreasTarget && (
          <div className="space-y-4 rounded-3xl border border-[#147D78]/40 bg-white p-4 shadow-md sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                  Manage Assigned Areas for {managingAreasTarget.name}
                </h3>
                <p className="text-xs text-[#687586]">
                  Select one or multiple areas to assign under this Area Executive Admin.
                </p>
              </div>
              <Badge variant="teal">
                {managedAreasSelection.length} Area(s) Selected
              </Badge>
            </div>

            <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {areas.map((a) => {
                const checked = managedAreasSelection.includes(a.name);
                return (
                  <label
                    key={a.id}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                      checked
                        ? "border-[#147D78] bg-[#147D78]/10 font-bold text-[#101E32]"
                        : "border-[#E5E7EB] bg-[#FAF8F4] text-[#596575]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleManagedAreaOption(a.name)}
                      className="h-4 w-4 accent-[#147D78]"
                    />
                    <span className="truncate">{a.name}</span>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setManagingAreasTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={async () => {
                  if (managedAreasSelection.length === 0) {
                    toast.error("Select at least one area.");
                    return;
                  }
                  try {
                    await assignAreasToExecutive(
                      managingAreasTarget.id,
                      managedAreasSelection
                    );
                    toast.success(
                      `Updated assigned areas for ${managingAreasTarget.name}: ${managedAreasSelection.join(", ")}.`
                    );
                    setManagingAreasTarget(null);
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Could not update areas.");
                  }
                }}
              >
                Save Assigned Areas
              </Button>
            </div>
          </div>
        )}

        {/* Executive Admins Grid */}
        <div className="grid gap-5 md:grid-cols-2">
          {pageExecutives.map((exec) => {
            const execAreas = getAdminAssignedAreas(exec);
            const execDistrictLabel =
              exec.assignedDistricts && exec.assignedDistricts.length > 0
                ? exec.assignedDistricts.join(", ")
                : exec.assignedDistrict;
            const areaMembersCount = filterMembersByAreas(
              members,
              execAreas,
              hostels
            ).length;
            const areaMeetingsCount = meetings.filter((m) =>
              isAreaCoveredByAdmin(m.area, exec)
            ).length;

            return (
              <article
                key={exec.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-6"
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
                          {execDistrictLabel}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isReadOnlyAdmin}
                      onClick={async () => {
                        if (isReadOnlyAdmin) return;
                        try {
                          await toggleAreaAdmin(exec.id);
                          toast.success(
                            `Area Admin ${exec.active ? "suspended" : "reactivated"}.`
                          );
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not update status.");
                        }
                      }}
                      className={isReadOnlyAdmin ? "cursor-default" : "cursor-pointer"}
                    >
                      <Badge variant={exec.active ? "teal" : "muted"}>
                        {exec.active ? "Active" : "Paused"}
                      </Badge>
                    </button>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#687586]">
                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#101E32]">
                        <MapPin className="h-3.5 w-3.5 text-[#D6A94F]" />
                        <span>
                          Assigned Areas ({execAreas.length}):{" "}
                          {formatAdminAssignedAreas(exec)}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {execAreas.map((areaName) => (
                          <Badge key={areaName} variant="teal">
                            {areaName}
                          </Badge>
                        ))}
                      </div>
                    </div>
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

                {!isReadOnlyAdmin && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setManagingAreasTarget(exec);
                        setManagedAreasSelection(execAreas);
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Manage Areas ({execAreas.length})</span>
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
                )}
              </article>
            );
          })}
        </div>
        {areaAdmins.length > 0 && (
          <PaginationControls
            page={currentExecutivePage}
            pageSize={executivePageSize}
            total={areaAdmins.length}
            onPageChange={setExecutivePage}
            onPageSizeChange={(size) => {
              setExecutivePageSize(size);
              setExecutivePage(1);
            }}
          />
        )}
      </div>

      {/* Multi-Area Assign Executive Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Assign Area Executive Admin
                </h3>
                <p className="text-xs text-[#687586]">
                  Assigning{" "}
                  <strong className="text-[#101E32]">
                    {assignTarget.ownerName}
                  </strong>{" "}
                  ({assignTarget.hostelName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isMemberApproved(assignTarget) && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                Note: Member approval status is currently{" "}
                <strong>{assignTarget.membershipStatus}</strong>.
              </div>
            )}

            <div className="rounded-2xl border border-[#147D78]/25 bg-[#147D78]/5 px-3.5 py-2.5 text-xs text-[#101E32]">
              Multiple Area Admins are supported per area. Select one or more
              areas below to assign under{" "}
              <strong>{assignTarget.ownerName}</strong>:
            </div>

            <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {areas.map((a) => {
                const checked = assignSelectedAreas.includes(a.name);
                return (
                  <label
                    key={a.id}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                      checked
                        ? "border-[#147D78] bg-[#147D78]/10 font-bold text-[#101E32]"
                        : "border-[#E5E7EB] bg-[#FAF8F4] text-[#596575]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAssignAreaOption(a.name)}
                      className="h-4 w-4 accent-[#147D78]"
                    />
                    <span className="truncate">{a.name}</span>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
              <span className="text-xs font-bold text-[#101E32]">
                {assignSelectedAreas.length} Area(s) selected
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAssignTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  onClick={handleConfirmAssign}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Confirm &amp; Assign</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmActionDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove Area Executive Assignment"
        description={
          removeTarget
            ? `Remove ${removeTarget.name} from ${formatAdminAssignedAreas(removeTarget)}?`
            : ""
        }
        confirmLabel="Remove Assignment"
        confirmVariant="default"
        onConfirm={async () => {
          if (!removeTarget) return;
          try {
            await removeAreaExecutive(removeTarget.id);
            toast.info(`Removed ${removeTarget.name}.`);
            setRemoveTarget(null);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not remove Area Admin.");
          }
        }}
      />
      <ConfirmActionDialog
        open={Boolean(removeStateAdminTarget)}
        onOpenChange={(open) => !open && setRemoveStateAdminTarget(null)}
        title="Remove State Admin"
        description={
          removeStateAdminTarget
            ? `Remove ${removeStateAdminTarget.name} from the State Admin role? Their account will return to MEMBER.`
            : ""
        }
        confirmLabel="Remove State Admin"
        confirmVariant="default"
        onConfirm={async () => {
          if (!removeStateAdminTarget) return;
          try {
            await portalService.removeStateAdmin(removeStateAdminTarget.id);
            toast.info(`${removeStateAdminTarget.name} is no longer a State Admin.`);
            setRemoveStateAdminTarget(null);
            await Promise.all([refreshStateAdmins(), refreshCurrentSession()]);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not remove State Admin.");
          }
        }}
      />
    </AdminShell>
  );
}

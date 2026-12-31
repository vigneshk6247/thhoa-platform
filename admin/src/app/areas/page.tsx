"use client";

import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { Edit3, MapPin, Plus, Search, Users, X } from "lucide-react";
import { filterMembersByArea, normalizeAreaKey } from "@/lib/portalHelpers";
import type { AreaRecord } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MemberProfileCard } from "@/components/portal/MemberProfileCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminDistrictAreaPage() {
  const { activeAdmin, districts, areas, members, hostels, addDistrict, addArea, updateArea } =
    usePortal();
  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";

  const [newDistrictName, setNewDistrictName] = useState("");
  const [selectedDistrictOverride, setSelectedDistrictId] = useState("");
  const selectedDistrictId = selectedDistrictOverride || districts[0]?.id || "";
  const [newAreaName, setNewAreaName] = useState("");
  const [newAreaCode, setNewAreaCode] = useState("");
  const [newAreaPincode, setNewAreaPincode] = useState("");
  const [newAreaDesc, setNewAreaDesc] = useState("");

  const [districtFilter, setDistrictFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [editingArea, setEditingArea] = useState<AreaRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editPincode, setEditPincode] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const [inspectArea, setInspectArea] = useState<AreaRecord | null>(null);
  const [inspectPage, setInspectPage] = useState(1);
  const [inspectPageSize, setInspectPageSize] = useState(10);

  const handleAddDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newDistrictName.trim().length < 2) {
      toast.error("Enter a valid district name.");
      return;
    }
    if (
      districts.some(
        (d) => d.name.toLowerCase() === newDistrictName.trim().toLowerCase()
      )
    ) {
      toast.error("This district already exists.");
      return;
    }
    try {
      const created = await addDistrict(newDistrictName);
      setSelectedDistrictId(created.id);
      setNewDistrictName("");
      toast.success(`Added district: ${created.name}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add district.");
    }
  };

  const handleAddArea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDistrictId || newAreaName.trim().length < 2) {
      toast.error("Select a district and enter an area name.");
      return;
    }
    if (!newAreaCode.trim()) {
      toast.error("Enter an area code.");
      return;
    }
    if (newAreaPincode.trim() && !/^[1-9]\d{5}$/.test(newAreaPincode.trim())) {
      toast.error("Enter a valid six-digit Indian PIN code.");
      return;
    }
    try {
      const created = await addArea(
        selectedDistrictId,
        newAreaName,
        newAreaCode,
        newAreaDesc,
        newAreaPincode
      );
      toast.success(`Added area: ${created.name}`);
      setNewAreaName("");
      setNewAreaCode("");
      setNewAreaPincode("");
      setNewAreaDesc("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add area.");
    }
  };

  const openEditArea = (area: AreaRecord) => {
    setEditingArea(area);
    setEditName(area.name);
    setEditCode(area.code);
    setEditPincode(area.pincode ?? "");
    setEditDesc(area.description ?? "");
  };

  const handleSaveAreaEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArea || editName.trim().length < 2) return;
    if (editPincode.trim() && !/^[1-9]\d{5}$/.test(editPincode.trim())) {
      toast.error("Enter a valid six-digit Indian PIN code.");
      return;
    }
    try {
      await updateArea(editingArea.id, {
        name: editName,
        code: editCode,
        description: editDesc,
        pincode: editPincode.trim() || undefined,
      });
      toast.success(`Updated area: ${editName}`);
      setEditingArea(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update area.");
    }
  };

  const filteredAreas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return areas.filter((a) => {
      const matchDist =
        districtFilter === "All" || a.districtName === districtFilter;
      const matchQ =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.districtName.toLowerCase().includes(q);
      return matchDist && matchQ;
    });
  }, [areas, districtFilter, search]);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredAreas.length / pageSize))
  );
  const pageAreas = filteredAreas.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const duplicateAreaNames = useMemo(() => {
    const names = new Map<string, { name: string; count: number }>();
    for (const area of areas) {
      const key = normalizeAreaKey(area.name);
      const entry = names.get(key);
      names.set(key, { name: entry?.name ?? area.name, count: (entry?.count ?? 0) + 1 });
    }
    return [...names.values()].filter((entry) => entry.count > 1);
  }, [areas]);

  const inspectAreaMembers = inspectArea
    ? filterMembersByArea(members, inspectArea.name, hostels)
    : [];
  const currentInspectPage = Math.min(
    inspectPage,
    Math.max(1, Math.ceil(inspectAreaMembers.length / inspectPageSize))
  );
  const pageInspectMembers = inspectAreaMembers.slice(
    (currentInspectPage - 1) * inspectPageSize,
    currentInspectPage * inspectPageSize
  );

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="District & Area Management"
      subtitle="Manage Tamil Nadu districts, areas, area-wise member counts, and inspect members per area."
    >
      <div className="space-y-6">
        {/* Districts Overview + Add District */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5E7EB] pb-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Tamil Nadu Districts ({districts.length})
              </h2>
              <p className="text-xs text-[#687586]">
                Add new districts and organize hostel &amp; PG operating zones.
              </p>
            </div>
            {!isReadOnlyAdmin && (
              <form
                onSubmit={handleAddDistrict}
                className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row"
              >
                <Input
                  value={newDistrictName}
                  onChange={(e) => setNewDistrictName(e.target.value)}
                  placeholder="New District (e.g., Salem)"
                  className="sm:w-56"
                />
                <Button type="submit" variant="default" size="default">
                  <Plus className="h-4 w-4" />
                  <span>Add District</span>
                </Button>
              </form>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {districts.map((dist) => {
              const areaCount = areas.filter(
                (a) => a.districtId === dist.id || a.districtName === dist.name
              ).length;
              const memberCount = members.filter(
                (m) => m.district.toLowerCase() === dist.name.toLowerCase()
              ).length;
              return (
                <button
                  key={dist.id}
                  type="button"
                  onClick={() => {
                    setDistrictFilter((prev) =>
                      prev === dist.name ? "All" : dist.name
                    );
                    setPage(1);
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    districtFilter === dist.name
                      ? "border-[#147D78] bg-[#147D78]/10"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/50 hover:border-[#101E32]/30"
                  }`}
                >
                  <p className="font-heading text-sm font-extrabold text-[#101E32]">
                    {dist.name}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#687586]">
                    {areaCount} areas • {memberCount} members
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Area Form */}
        {!isReadOnlyAdmin && (
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Add Area Under District
            </h2>
            <form
              onSubmit={handleAddArea}
              className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              <select
                value={selectedDistrictId}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                aria-label="Select district"
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <Input
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                placeholder="Area Name (e.g., Guindy)"
              />
              <Input
                value={newAreaCode}
                onChange={(e) => setNewAreaCode(e.target.value)}
                placeholder="Code (e.g., GND)"
              />
              <Input
                value={newAreaPincode}
                onChange={(e) => setNewAreaPincode(e.target.value)}
                placeholder="Optional six-digit PIN"
                inputMode="numeric"
                maxLength={6}
              />
              <Button type="submit" variant="gold">
                <Plus className="h-4 w-4" />
                <span>Add Area</span>
              </Button>
              <div className="sm:col-span-2 lg:col-span-5">
                <Input
                  value={newAreaDesc}
                  onChange={(e) => setNewAreaDesc(e.target.value)}
                  placeholder="Optional area description / corridors covered..."
                />
              </div>
            </form>
          </div>
        )}

        {/* Search & Filter Areas */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase text-[#687586]">
              District:
            </span>
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter areas by district"
              className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
            >
              <option value="All">All Districts</option>
              {districts.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search area name or code..."
              className="pl-10"
            />
          </div>
        </div>

        {/* Edit Area Panel */}
        {editingArea && (
          <form
            onSubmit={handleSaveAreaEdit}
          className="rounded-3xl border border-[#147D78]/40 bg-white p-4 shadow-md space-y-4 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                Edit Area: {editingArea.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingArea(null)}
                className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Area Name"
                required
              />
              <Input
                value={editCode}
                onChange={(e) => setEditCode(e.target.value)}
                placeholder="Area Code"
                required
              />
              <Input
                value={editPincode}
                onChange={(e) => setEditPincode(e.target.value)}
                placeholder="Optional six-digit PIN"
                inputMode="numeric"
                maxLength={6}
              />
              <Input
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Description"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingArea(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="gold" size="sm">
                Save Area
              </Button>
            </div>
          </form>
        )}

        {/* Areas List */}
        {duplicateAreaNames.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <p className="font-bold">Duplicate legacy area names need review.</p>
            <p className="mt-1">
              {duplicateAreaNames.map((entry) => entry.name).join(", ")}. Rename duplicate records to distinct
              names. New duplicate area names are now rejected.
            </p>
          </div>
        )}
        {filteredAreas.length === 0 ? (
          <EmptyState
            title="No areas match your filter"
            description="Adjust the district filter or search term."
            actionLabel="Show All Areas"
            onAction={() => {
              setDistrictFilter("All");
              setSearch("");
              setPage(1);
            }}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pageAreas.map((area) => {
              const areaMembers = filterMembersByArea(members, area.name, hostels);
              return (
                <div
                  key={area.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="teal">{area.districtName}</Badge>
                        <h3 className="mt-2 font-heading text-base font-extrabold text-[#101E32]">
                          {area.name}
                        </h3>
                        {duplicateAreaNames.some(
                          (entry) => normalizeAreaKey(entry.name) === normalizeAreaKey(area.name)
                        ) && (
                          <Badge className="mt-2" variant="goldSolid">Duplicate name</Badge>
                        )}
                      </div>
                      <Badge variant="muted">{area.code}</Badge>
                    </div>
                    {area.description && (
                      <p className="mt-2 text-xs leading-relaxed text-[#687586]">
                        {area.description}
                      </p>
                    )}
                    {area.pincode && (
                      <p className="mt-2 text-xs font-semibold text-[#687586]">
                        PIN code: {area.pincode}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101E32]">
                      <Users className="h-4 w-4 text-[#147D78]" />
                      {areaMembers.length} registered members
                    </span>

                    <div className="flex gap-2">
                      {!isReadOnlyAdmin && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditArea(area)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => {
                          setInspectArea(area);
                          setInspectPage(1);
                        }}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>View Members</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {filteredAreas.length > 0 && (
          <PaginationControls
            page={currentPage}
            pageSize={pageSize}
            total={filteredAreas.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* View Area Members Dialog */}
      <Dialog.Root
        open={Boolean(inspectArea)}
        onOpenChange={(open) => !open && setInspectArea(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            {inspectArea && (
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
                  <div>
                    <Badge variant="teal">{inspectArea.districtName}</Badge>
                    <Dialog.Title className="mt-2 font-heading text-xl font-extrabold text-[#101E32]">
                      Members in {inspectArea.name} ({inspectAreaMembers.length})
                    </Dialog.Title>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close members list"
                      className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                {inspectAreaMembers.length === 0 ? (
                  <EmptyState
                    title="No members registered in this area yet"
                    description="Approve applications or register new hostels under this area to see them here."
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {pageInspectMembers.map((m) => (
                      <MemberProfileCard key={m.id} member={m} />
                    ))}
                  </div>
                )}
                {inspectAreaMembers.length > 0 && (
                  <PaginationControls
                    page={currentInspectPage}
                    pageSize={inspectPageSize}
                    total={inspectAreaMembers.length}
                    onPageChange={setInspectPage}
                    onPageSizeChange={(size) => {
                      setInspectPageSize(size);
                      setInspectPage(1);
                    }}
                  />
                )}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AdminShell>
  );
}

"use client";

import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  Award,
  Building2,
  CheckCircle2,
  Eye,
  Lock,
  MapPin,
  Phone,
  Search,
  User,
  Users,
  XCircle,
  X,
} from "lucide-react";
import {
  formatDisplayDate,
  getPrimaryHostelInArea,
  getMemberAllHostels,
  normalizeAreaKey,
  resolveDistrictForArea,
} from "@/lib/portalHelpers";
import {
  MAX_HOSTEL_PHOTOS,
  normalizeHostelPhotos,
  hostelService,
} from "@/services/hostel.service";
import type { HostelFormInput } from "@/schemas/membership";
import type { HostelPhotoItem, HostelRecord, MemberAccount } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { HostelMediaGallery } from "@/components/portal/HostelMediaGallery";
import { buildHostelPhotoItem } from "@/components/portal/HostelPhotosUploader";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface HostelDirectoryItem {
  hostel: HostelRecord;
  member?: MemberAccount;
  isPrimaryHostel: boolean;
  ownerName: string;
  ownerEmail?: string;
  ownerIdentifier?: string;
  ownerRole?: HostelRecord["ownerRole"];
  district: string;
}

type OwnerRoleFilter = "ALL" | "MEMBER" | "AREA_ADMIN" | "ADMIN";

function ownerRoleLabel(role?: HostelRecord["ownerRole"]) {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    case "AREA_ADMIN":
      return "Area Admin";
    case "MEMBER":
      return "Member";
    default:
      return "Unknown owner role";
  }
}

export default function AdminHostelsDirectoryPage() {
  const {
    activeAdmin,
    administrators,
    members,
    hostels,
    districts,
    areas,
    updateHostel,
    refreshCurrentSession,
  } = usePortal();

  const isSuperAdmin = activeAdmin?.role === "SUPER_ADMIN";

  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState<
    "ALL" | "PRIMARY" | "ADDITIONAL"
  >("ALL");
  const [ownerRoleFilter, setOwnerRoleFilter] =
    useState<OwnerRoleFilter>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [reviewingHostelId, setReviewingHostelId] = useState<string | null>(null);
  const [rejectingHostel, setRejectingHostel] = useState<HostelRecord | null>(null);

  const approveHostelBranch = async (hostel: HostelRecord) => {
    setReviewingHostelId(hostel.id);
    try {
      await hostelService.reviewHostel(hostel.id, "APPROVED");
      await refreshCurrentSession();
      toast.success(`${hostel.name} is approved and active.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not approve this hostel branch."
      );
    } finally {
      setReviewingHostelId(null);
    }
  };

  const allHostelEntries = useMemo<HostelDirectoryItem[]>(() => {
    const administratorsById = new Map(
      [...administrators, ...(activeAdmin ? [activeAdmin] : [])].map(
        (admin) => [admin.id, admin] as const,
      ),
    );
    const hostelsByAdminId = new Map<string, HostelRecord[]>();
    for (const hostel of hostels) {
      const owner = administratorsById.get(hostel.ownerId);
      if (
        !owner ||
        (owner.role !== "ADMIN" && owner.role !== "SUPER_ADMIN")
      ) {
        continue;
      }
      const ownerHostels = hostelsByAdminId.get(owner.id) ?? [];
      ownerHostels.push(hostel);
      hostelsByAdminId.set(owner.id, ownerHostels);
    }
    const primaryAdminHostelIds = new Set<string>();
    for (const [ownerId, ownerHostels] of hostelsByAdminId) {
      const admin = administratorsById.get(ownerId);
      const primaryHostel = getPrimaryHostelInArea(
        ownerHostels,
        admin?.registeredArea ?? "",
      );
      if (primaryHostel) primaryAdminHostelIds.add(primaryHostel.id);
    }

    const membersByOwnerId = new Map(
      members.map((member) => [
        member.backendUserId ?? member.id,
        member,
      ])
    );
    const list = hostels.map((hostel) => {
      const member = membersByOwnerId.get(hostel.ownerId);
      const admin = administratorsById.get(hostel.ownerId);
      const ownerRole =
        hostel.ownerRole ??
        admin?.role ??
        (member
          ? member.role === "AREA_ADMIN"
            ? "AREA_ADMIN"
            : "MEMBER"
          : undefined);
      return {
        hostel,
        member,
        isPrimaryHostel:
          ownerRole === "ADMIN" || ownerRole === "SUPER_ADMIN"
            ? primaryAdminHostelIds.has(hostel.id)
            : Boolean(hostel.isPrimaryBranch),
        ownerName: hostel.ownerName ?? member?.ownerName ?? "Unknown owner",
        ownerEmail: hostel.ownerEmail ?? member?.email,
        ownerIdentifier:
          hostel.ownerMemberIdNumber ??
          member?.membershipNumber ??
          member?.applicationRef,
        ownerRole,
        district:
          hostel.district ??
          resolveDistrictForArea(hostel.area, areas, member?.district),
      };
    });
    const listedHostelIds = new Set(hostels.map((hostel) => hostel.id));
    for (const member of members) {
      for (const hostel of getMemberAllHostels(member, hostels)) {
        if (!hostel.id.startsWith("primary-") || listedHostelIds.has(hostel.id)) {
          continue;
        }
        list.push({
          hostel,
          member,
          isPrimaryHostel: Boolean(hostel.isPrimaryBranch),
          ownerName: hostel.ownerName ?? member.ownerName,
          ownerEmail: hostel.ownerEmail ?? member.email,
          ownerIdentifier: member.membershipNumber ?? member.applicationRef,
          ownerRole: member.role === "AREA_ADMIN" ? "AREA_ADMIN" : "MEMBER",
          district:
            hostel.district ??
            resolveDistrictForArea(hostel.area, areas, member.district),
        });
      }
    }
    return list;
  }, [activeAdmin, administrators, members, hostels, areas]);

  const availableAreas = useMemo(() => {
    if (districtFilter === "All") return areas;
    return areas.filter(
      (a) => a.districtName.toLowerCase() === districtFilter.toLowerCase()
    );
  }, [areas, districtFilter]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allHostelEntries.filter(
      ({ hostel, ownerName, ownerEmail, ownerIdentifier, ownerRole, district, isPrimaryHostel }) => {
      if (districtFilter !== "All" && district !== districtFilter) {
        return false;
      }
      if (
        areaFilter !== "All" &&
        normalizeAreaKey(hostel.area) !== normalizeAreaKey(areaFilter)
      ) {
        return false;
      }
      if (branchFilter === "PRIMARY" && !isPrimaryHostel) {
        return false;
      }
      if (branchFilter === "ADDITIONAL" && isPrimaryHostel) {
        return false;
      }
      if (
        ownerRoleFilter === "AREA_ADMIN" &&
        ownerRole !== "AREA_ADMIN"
      ) {
        return false;
      }
      if (ownerRoleFilter === "MEMBER" && ownerRole !== "MEMBER") {
        return false;
      }
      if (
        ownerRoleFilter === "ADMIN" &&
        ownerRole !== "ADMIN" &&
        ownerRole !== "SUPER_ADMIN"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        hostel.name.toLowerCase().includes(q) ||
        hostel.area.toLowerCase().includes(q) ||
        district.toLowerCase().includes(q) ||
        ownerName.toLowerCase().includes(q) ||
        (ownerEmail ?? "").toLowerCase().includes(q) ||
        (ownerIdentifier ?? "").toLowerCase().includes(q) ||
        hostel.contactNumber.toLowerCase().includes(q)
      );
      }
    );
  }, [
    allHostelEntries,
    districtFilter,
    areaFilter,
    branchFilter,
    ownerRoleFilter,
    search,
  ]);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredEntries.length / pageSize))
  );
  const pageEntries = filteredEntries.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const selectedEntry = useMemo(
    () =>
      selectedEntryId
        ? allHostelEntries.find((e) => e.hostel.id === selectedEntryId) ?? null
        : null,
    [allHostelEntries, selectedEntryId]
  );

  const toHostelInput = (h: HostelRecord): HostelFormInput => ({
    name: h.name,
    category: h.category ?? "MENS",
    bedCapacity: h.bedCapacity,
    area: h.area,
    address: h.address,
    pinCode: h.pinCode,
    contactNumber: h.contactNumber,
    additionalInfo: h.additionalInfo,
  });

  const totalBeds = useMemo(
    () =>
      filteredEntries.reduce(
        (sum, item) => sum + (item.hostel.bedCapacity || 0),
        0
      ),
    [filteredEntries]
  );

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Hostels Directory & Photo Galleries"
      subtitle="Browse all registered Tamil Nadu hostels & PG branches, inspect capacity and address details, and preview hostel logos & photographs."
    >
      <div className="space-y-6">
        {/* Role Permission Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#147D78]/30 bg-white px-5 py-3.5 text-xs text-[#172B43]">
          <div className="flex items-center gap-2.5">
            {isSuperAdmin ? (
              <Building2 className="h-4 w-4 shrink-0 text-[#147D78]" />
            ) : (
              <Lock className="h-4 w-4 shrink-0 text-[#D6A94F]" />
            )}
            <span>
              {isSuperAdmin ? (
                <>
                  <strong className="text-[#101E32]">
                    Super Admin Directory Access:
                  </strong>{" "}
                  View all statewide hostel details and manage hostel logos
                  &amp; photographs (up to {MAX_HOSTEL_PHOTOS} photos per
                  hostel).
                </>
              ) : (
                <>
                  <strong className="text-[#101E32]">
                    Admin Read-Only Access:
                  </strong>{" "}
                  Inspect statewide hostel details and preview logos &amp; photo
                  galleries. Editing or deleting hostel media is restricted to
                  Super Admin and hostel owners.
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="teal">
              {filteredEntries.length} Hostel(s) • {totalBeds} Beds
            </Badge>
          </div>
        </div>

        {/* Filters */}
        <div className={`grid gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-2 sm:p-5 ${isSuperAdmin ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search hostel, owner, ID..."
              className="pl-10"
            />
          </div>

          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setAreaFilter("All");
              setPage(1);
            }}
            aria-label="Filter hostels by district"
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
            aria-label="Filter hostels by area"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="All">All Areas</option>
            {availableAreas.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(
                e.target.value as "ALL" | "PRIMARY" | "ADDITIONAL"
              );
              setPage(1);
            }}
            aria-label="Filter by branch type"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="ALL">All Branch Types</option>
            <option value="PRIMARY">Primary Registered Hostels</option>
            <option value="ADDITIONAL">Additional Branches</option>
          </select>

          <select
            value={ownerRoleFilter}
            onChange={(event) => {
              setOwnerRoleFilter(event.target.value as OwnerRoleFilter);
              setPage(1);
            }}
            aria-label="Filter hostels by owner role"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="ALL">All Owner Roles</option>
            <option value="MEMBER">Members</option>
            <option value="AREA_ADMIN">Area Admins</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>

        {/* Hostels Grid */}
        {filteredEntries.length === 0 ? (
          <EmptyState
            title="No hostels found"
            description="Registered hostel details and galleries will appear here once members register or match your filters."
            actionLabel={
              search ||
              districtFilter !== "All" ||
              areaFilter !== "All" ||
              branchFilter !== "ALL" ||
              ownerRoleFilter !== "ALL"
                ? "Reset Filters"
                : undefined
            }
            onAction={() => {
              setSearch("");
              setDistrictFilter("All");
              setAreaFilter("All");
              setBranchFilter("ALL");
              setOwnerRoleFilter("ALL");
              setPage(1);
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {pageEntries.map(
              ({ hostel, ownerName, ownerEmail, ownerIdentifier, ownerRole, district, isPrimaryHostel }) => (
              <article
                key={hostel.id}
                className="flex min-w-0 flex-col justify-between space-y-4 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-heading text-base font-extrabold text-[#101E32]">
                        {hostel.name}
                      </h2>
                      <p className="mt-0.5 inline-flex min-w-0 items-start gap-1.5 text-xs font-semibold text-[#147D78]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="break-words">
                          {district} • {hostel.area}
                        </span>
                      </p>
                    </div>
                    <Badge variant={isPrimaryHostel ? "gold" : "teal"}>
                      {isPrimaryHostel
                        ? "Primary Hostel"
                        : "Additional Branch"}
                    </Badge>
                  </div>

                  <div className="grid gap-2 rounded-2xl bg-[#F4F2ED]/60 p-3.5 text-xs text-[#596575] sm:grid-cols-2">
                    <div className="flex min-w-0 items-start gap-1.5 font-semibold text-[#101E32]">
                      <User className="h-3.5 w-3.5 text-[#147D78]" />
                      <span className="break-words">
                        {ownerName}
                        {ownerIdentifier ? ` (${ownerIdentifier})` : ""}
                      </span>
                    </div>
                    {ownerEmail && (
                      <p className="break-all text-[#687586] sm:col-span-2">
                        {ownerEmail}
                      </p>
                    )}
                    <Badge variant="muted">{ownerRoleLabel(ownerRole)}</Badge>
                    <div className="flex min-w-0 items-start gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#147D78]" />
                      <span>{hostel.bedCapacity} beds</span>
                    </div>
                    <div className="flex min-w-0 items-start gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                      <span className="break-words">{hostel.contactNumber}</span>
                    </div>
                    {hostel.certificateNumber && (
                      <div className="flex min-w-0 items-start gap-1.5 font-semibold text-[#101E32]">
                        <Award className="h-3.5 w-3.5 text-[#D6A94F]" />
                        <span className="break-words">
                          {hostel.certificateNumber}
                        </span>
                      </div>
                    )}
                    <p className="break-words sm:col-span-2 text-[#172B43]">
                      {hostel.address}, PIN {hostel.pinCode}
                    </p>
                  </div>

                  <HostelMediaGallery hostel={hostel} compact />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[#E5E7EB] pt-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-[#687586]">
                      Reg: {formatDisplayDate(hostel.registeredDate ?? hostel.createdAt) || "Unavailable"}
                    </span>
                    <Badge
                      variant={
                        hostel.registrationStatus === "PENDING_VERIFICATION"
                          ? "goldSolid"
                          : hostel.registrationStatus === "REJECTED"
                            ? "muted"
                            : "teal"
                      }
                    >
                      {hostel.registrationStatus ?? "ACTIVE"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    {isSuperAdmin &&
                      hostel.registrationStatus === "PENDING_VERIFICATION" && (
                        <>
                          <Button
                            type="button"
                            variant="teal"
                            size="sm"
                            disabled={reviewingHostelId === hostel.id}
                            onClick={() => void approveHostelBranch(hostel)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              {reviewingHostelId === hostel.id
                                ? "Approving..."
                                : "Approve Branch"}
                            </span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={reviewingHostelId === hostel.id}
                            onClick={() => setRejectingHostel(hostel)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </Button>
                        </>
                      )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedEntryId(hostel.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>
                        {isSuperAdmin ? "Inspect & Manage Gallery" : "View Full Gallery"}
                      </span>
                    </Button>
                  </div>
                </div>
              </article>
              )
            )}
          </div>
        )}
        {filteredEntries.length > 0 && (
          <PaginationControls
            page={currentPage}
            pageSize={pageSize}
            total={filteredEntries.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* Full Hostel Details & Gallery Modal */}
      <Dialog.Root
        open={Boolean(selectedEntry)}
        onOpenChange={(open) => !open && setSelectedEntryId(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            {selectedEntry &&
              (() => {
                const {
                  hostel,
                  ownerName,
                  ownerEmail,
                  ownerIdentifier,
                  ownerRole,
                  district,
                } = selectedEntry;
                const canManageMedia =
                  isSuperAdmin && !hostel.id.startsWith("primary-");

                return (
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                      <div>
                        <Dialog.Title className="font-heading text-xl font-extrabold text-[#101E32]">
                          {hostel.name}
                        </Dialog.Title>
                        <p className="mt-0.5 text-xs font-semibold text-[#147D78]">
                          {district} • {hostel.area} • Owner: {ownerName}
                          {ownerEmail ? ` (${ownerEmail})` : ""}
                          {ownerIdentifier ? ` (${ownerIdentifier})` : ""} •{" "}
                          {ownerRoleLabel(ownerRole)}
                        </p>
                      </div>
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          aria-label="Close hostel details"
                          className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </Dialog.Close>
                    </div>

                    <dl className="grid gap-3 rounded-2xl bg-[#F4F2ED]/60 p-4 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="text-[#687586]">Bed Capacity</dt>
                        <dd className="mt-0.5 font-bold text-[#101E32]">
                          {hostel.bedCapacity} beds
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#687586]">Contact Number</dt>
                        <dd className="mt-0.5 font-bold text-[#101E32]">
                          {hostel.contactNumber}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#687586]">Registered Date</dt>
                        <dd className="mt-0.5 font-bold text-[#101E32]">
                          {formatDisplayDate(hostel.registeredDate ?? hostel.createdAt) || "Unavailable"}
                        </dd>
                      </div>
                      <div className="sm:col-span-3">
                        <dt className="text-[#687586]">Address</dt>
                        <dd className="mt-0.5 font-semibold text-[#101E32]">
                          {hostel.address} – {hostel.pinCode}
                        </dd>
                      </div>
                      {hostel.additionalInfo && (
                        <div className="sm:col-span-3">
                          <dt className="text-[#687586]">Facilities &amp; Notes</dt>
                          <dd className="mt-0.5 font-medium text-[#172B43]">
                            {hostel.additionalInfo}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <HostelMediaGallery
                      hostel={hostel}
                      editable={canManageMedia}
                      onReplaceLogo={async (file) => {
                        const item = await buildHostelPhotoItem(
                          file,
                          "Hostel Logo"
                        );
                        if (!item) return;
                        try {
                          await updateHostel(hostel.id, toHostelInput(hostel), {
                            logoPreviewUrl: item.previewUrl,
                            logoFileName: item.fileName,
                            logoFileKey: item.fileKey,
                          });
                          toast.success("Hostel logo updated.");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not update hostel logo.");
                        }
                      }}
                      onDeleteLogo={async () => {
                        try {
                          await updateHostel(hostel.id, toHostelInput(hostel), {
                            logoPreviewUrl: null,
                            logoFileName: null,
                            logoFileKey: null,
                          });
                          toast.info("Hostel logo removed.");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not remove hostel logo.");
                        }
                      }}
                      onAddPhotos={async (files) => {
                        const current = normalizeHostelPhotos(hostel);
                        const remaining = MAX_HOSTEL_PHOTOS - current.length;
                        if (remaining <= 0) {
                          toast.warning(
                            `Maximum ${MAX_HOSTEL_PHOTOS} hostel photographs allowed.`
                          );
                          return;
                        }
                        const picked = Array.from(files);
                        const created: HostelPhotoItem[] = [];
                        for (const f of picked.slice(0, remaining)) {
                          const item = await buildHostelPhotoItem(
                            f,
                            `Hostel Photo ${current.length + created.length + 1}`
                          );
                          if (item) created.push(item);
                        }
                        if (created.length > 0) {
                          try {
                            await updateHostel(hostel.id, toHostelInput(hostel), {
                              photos: [...current, ...created].slice(
                                0,
                                MAX_HOSTEL_PHOTOS
                              ),
                            });
                            toast.success(`Added ${created.length} photo(s).`);
                          } catch (error) {
                            toast.error(error instanceof Error ? error.message : "Could not save hostel photos.");
                          }
                        }
                      }}
                      onReplacePhoto={async (photoId, file) => {
                        const current = normalizeHostelPhotos(hostel);
                        const existing = current.find((p) => p.id === photoId);
                        const item = await buildHostelPhotoItem(
                          file,
                          existing?.label ?? "Hostel Photo"
                        );
                        if (!item) return;
                        try {
                          await updateHostel(hostel.id, toHostelInput(hostel), {
                            photos: current.map((p) =>
                              p.id === photoId ? { ...item, id: photoId } : p
                            ),
                          });
                          toast.success("Hostel photograph replaced.");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not replace hostel photo.");
                        }
                      }}
                      onDeletePhoto={async (photoId) => {
                        const current = normalizeHostelPhotos(hostel);
                        try {
                          await updateHostel(hostel.id, toHostelInput(hostel), {
                            photos: current.filter((p) => p.id !== photoId),
                          });
                          toast.info("Hostel photograph deleted.");
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Could not delete hostel photo.");
                        }
                      }}
                    />
                  </div>
                );
              })()}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ConfirmActionDialog
        open={Boolean(rejectingHostel)}
        onOpenChange={(open) => !open && setRejectingHostel(null)}
        title="Reject New-Area Hostel Branch"
        description={
          rejectingHostel
            ? `Provide a reason for rejecting ${rejectingHostel.name} in ${rejectingHostel.area}.`
            : ""
        }
        confirmLabel="Reject Branch"
        confirmVariant="default"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="Explain what needs to be corrected."
        onConfirm={async (reason) => {
          if (!rejectingHostel || !reason?.trim()) return;
          setReviewingHostelId(rejectingHostel.id);
          try {
            await hostelService.reviewHostel(
              rejectingHostel.id,
              "REJECTED",
              reason.trim()
            );
            await refreshCurrentSession();
            toast.info(`${rejectingHostel.name} was rejected.`);
            setRejectingHostel(null);
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Could not reject this hostel branch."
            );
          } finally {
            setReviewingHostelId(null);
          }
        }}
      />
    </AdminShell>
  );
}

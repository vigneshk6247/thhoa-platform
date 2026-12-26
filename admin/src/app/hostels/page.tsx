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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface HostelDirectoryItem {
  hostel: HostelRecord;
  member: MemberAccount;
  district: string;
}

export default function AdminHostelsDirectoryPage() {
  const {
    activeAdmin,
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
    const list: HostelDirectoryItem[] = [];
    for (const member of members) {
      const owned = getMemberAllHostels(member, hostels);
      for (const hostel of owned) {
        const district =
          hostel.district ??
          resolveDistrictForArea(hostel.area, areas, member.district);
        list.push({ hostel, member, district });
      }
    }
    return list;
  }, [members, hostels, areas]);

  const availableAreas = useMemo(() => {
    if (districtFilter === "All") return areas;
    return areas.filter(
      (a) => a.districtName.toLowerCase() === districtFilter.toLowerCase()
    );
  }, [areas, districtFilter]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allHostelEntries.filter(({ hostel, member, district }) => {
      if (districtFilter !== "All" && district !== districtFilter) {
        return false;
      }
      if (
        areaFilter !== "All" &&
        normalizeAreaKey(hostel.area) !== normalizeAreaKey(areaFilter)
      ) {
        return false;
      }
      if (branchFilter === "PRIMARY" && !hostel.isPrimaryBranch) {
        return false;
      }
      if (branchFilter === "ADDITIONAL" && hostel.isPrimaryBranch) {
        return false;
      }
      if (!q) return true;
      const memId = (
        member.membershipNumber ?? member.applicationRef
      ).toLowerCase();
      return (
        hostel.name.toLowerCase().includes(q) ||
        hostel.area.toLowerCase().includes(q) ||
        district.toLowerCase().includes(q) ||
        member.ownerName.toLowerCase().includes(q) ||
        memId.includes(q) ||
        hostel.contactNumber.toLowerCase().includes(q)
      );
    });
  }, [allHostelEntries, districtFilter, areaFilter, branchFilter, search]);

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
        <div className="grid gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hostel, owner, ID..."
              className="pl-10"
            />
          </div>

          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setAreaFilter("All");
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
            onChange={(e) => setAreaFilter(e.target.value)}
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
            onChange={(e) =>
              setBranchFilter(
                e.target.value as "ALL" | "PRIMARY" | "ADDITIONAL"
              )
            }
            aria-label="Filter by branch type"
            className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="ALL">All Branch Types</option>
            <option value="PRIMARY">Primary Registered Hostels</option>
            <option value="ADDITIONAL">Additional Branches</option>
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
              branchFilter !== "ALL"
                ? "Reset Filters"
                : undefined
            }
            onAction={() => {
              setSearch("");
              setDistrictFilter("All");
              setAreaFilter("All");
              setBranchFilter("ALL");
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredEntries.map(({ hostel, member, district }) => (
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
                    <Badge variant={hostel.isPrimaryBranch ? "gold" : "teal"}>
                      {hostel.isPrimaryBranch
                        ? "Primary Hostel"
                        : "Additional Branch"}
                    </Badge>
                  </div>

                  <div className="grid gap-2 rounded-2xl bg-[#F4F2ED]/60 p-3.5 text-xs text-[#596575] sm:grid-cols-2">
                    <div className="flex min-w-0 items-start gap-1.5 font-semibold text-[#101E32]">
                      <User className="h-3.5 w-3.5 text-[#147D78]" />
                      <span className="break-words">
                        {member.ownerName} (
                        {member.membershipNumber ?? member.applicationRef})
                      </span>
                    </div>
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
            ))}
          </div>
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
                const { hostel, member, district } = selectedEntry;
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
                          {district} • {hostel.area} • Owner: {member.ownerName} (
                          {member.membershipNumber ?? member.applicationRef})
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

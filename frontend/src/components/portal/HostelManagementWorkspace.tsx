"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  Award,
  Building2,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  Lock,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  filterMembersByAreas,
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  getMemberAllHostels,
  isAreaCoveredByAdmin,
  isMemberApproved,
  normalizeAreaKey,
  resolveDistrictForArea,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";
import { hostelFormSchema, type HostelFormInput } from "@/schemas/membership";
import {
  MAX_HOSTEL_PHOTOS,
  normalizeHostelPhotos,
} from "@/services/hostel.service";
import { paymentService } from "@/services/payment.service";
import type { HostelPhotoItem, HostelRecord } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { HostelMediaGallery } from "@/components/portal/HostelMediaGallery";
import {
  buildHostelPhotoItem,
  HostelPhotosUploader,
  type HostelLogoValue,
} from "@/components/portal/HostelPhotosUploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface HostelManagementWorkspaceProps {
  actor?: "MEMBER" | "AREA_ADMIN";
}

export function HostelManagementWorkspace({
  actor = "MEMBER",
}: HostelManagementWorkspaceProps) {
  const {
    activeMember,
    activeAdmin,
    areaAdmins,
    members,
    hostels,
    areas,
    addHostel,
    updateHostel,
  } = usePortal();

  const isAreaAdminActor = actor === "AREA_ADMIN";
  const linkedMember = isAreaAdminActor
    ? resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members)
    : activeMember;

  const isApproved = isAreaAdminActor
    ? activeAdmin?.role === "AREA_ADMIN"
    : activeMember
      ? isMemberApproved(activeMember)
      : false;

  const assignedAreas = isAreaAdminActor
    ? getAdminAssignedAreas(activeAdmin)
    : [];
  const defaultArea =
    linkedMember?.area ?? assignedAreas[0] ?? areas[0]?.name ?? "";
  const defaultContact = linkedMember?.phone ?? activeAdmin?.phone ?? "";

  const ownerId = linkedMember?.id ?? activeAdmin?.id ?? "";
  const ownedHostels: HostelRecord[] = linkedMember
    ? getMemberAllHostels(linkedMember, hostels)
    : hostels.filter((h) => h.ownerId === ownerId);

  const [showForm, setShowForm] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("add") === "1"
  );
  const [editingHostel, setEditingHostel] = useState<HostelRecord | null>(null);
  const [viewingHostelId, setViewingHostelId] = useState<string | null>(null);
  const [areaTab, setAreaTab] = useState<"mine" | "area">("mine");
  const [logoValue, setLogoValue] = useState<HostelLogoValue | undefined>();
  const [photoItems, setPhotoItems] = useState<HostelPhotoItem[]>([]);

  // Demo payment gate for external area branch registration
  const [pendingSubmitData, setPendingSubmitData] =
    useState<HostelFormInput | null>(null);
  const [paying, setPaying] = useState(false);

  const formRef = useRef<HTMLDivElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<HostelFormInput>({
    resolver: zodResolver(hostelFormSchema),
    defaultValues: {
      name: "",
      bedCapacity: 40,
      area: defaultArea,
      address: "",
      pinCode: "",
      contactNumber: defaultContact,
      additionalInfo: "",
    },
  });

  const watchedArea = useWatch({ control, name: "area" }) || defaultArea;

  const isAreaUnlocked = (areaName: string): boolean => {
    if (!areaName.trim()) return false;
    const key = normalizeAreaKey(areaName);
    if (linkedMember && normalizeAreaKey(linkedMember.area) === key) {
      return true;
    }
    if (isAreaAdminActor && isAreaCoveredByAdmin(areaName, activeAdmin)) {
      return true;
    }
    return ownedHostels.some(
      (h) =>
        normalizeAreaKey(h.area) === key &&
        (Boolean(h.paymentRef) || (h.feePaid ?? 0) > 0)
    );
  };

  const selectedAreaFree = isAreaUnlocked(watchedArea);

  const openAddForm = () => {
    setEditingHostel(null);
    setLogoValue(undefined);
    setPhotoItems([]);
    reset({
      name: "",
      bedCapacity: 40,
      area: defaultArea,
      address: "",
      pinCode: "",
      contactNumber: defaultContact,
      additionalInfo: "",
    });
    setShowForm(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const openEditForm = (hostel: HostelRecord) => {
    setEditingHostel(hostel);
    setLogoValue(
      hostel.logoPreviewUrl
        ? {
            previewUrl: hostel.logoPreviewUrl,
            fileName: hostel.logoFileName ?? "hostel-logo.jpg",
            fileKey: hostel.logoFileKey,
          }
        : undefined
    );
    setPhotoItems(normalizeHostelPhotos(hostel));
    reset({
      name: hostel.name,
      bedCapacity: hostel.bedCapacity,
      area: hostel.area,
      address: hostel.address,
      pinCode: hostel.pinCode,
      contactNumber: hostel.contactNumber,
      additionalInfo: hostel.additionalInfo,
    });
    setShowForm(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const commitHostelCreation = (
    data: HostelFormInput,
    payment?: { paymentRef?: string; feePaid?: number }
  ) => {
    const created = addHostel(
      data,
      {
        logoPreviewUrl: logoValue?.previewUrl,
        logoFileName: logoValue?.fileName,
        logoFileKey: logoValue?.fileKey,
        buildingPhotoUrl: photoItems[0]?.previewUrl,
        nameBoardPhotoUrl: photoItems[1]?.previewUrl,
        photos: photoItems.slice(0, MAX_HOSTEL_PHOTOS),
      },
      payment
    );
    if (!created) {
      toast.error("Unable to add hostel branch. Please verify form details.");
      return;
    }
    toast.success(
      `Hostel "${created.name}" registered in ${created.area} successfully.`
    );
    setShowForm(false);
    setEditingHostel(null);
    setPendingSubmitData(null);
  };

  const onSubmit = (data: HostelFormInput) => {
    if (editingHostel) {
      updateHostel(editingHostel.id, data, {
        logoPreviewUrl: logoValue?.previewUrl ?? null,
        logoFileName: logoValue?.fileName ?? null,
        logoFileKey: logoValue?.fileKey ?? null,
        photos: photoItems.slice(0, MAX_HOSTEL_PHOTOS),
      });
      toast.success(`Hostel "${data.name}" details updated.`);
      setShowForm(false);
      setEditingHostel(null);
      return;
    }

    if (isAreaUnlocked(data.area)) {
      commitHostelCreation(data, { feePaid: 0 });
    } else {
      setPendingSubmitData(data);
    }
  };

  const handleSimulatedPayment = async (
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ) => {
    if (!pendingSubmitData) return;
    setPaying(true);
    try {
      const res = await paymentService.simulatePayment(outcome);
      if (res.paymentStatus === "SUCCESS" && res.paymentRef) {
        commitHostelCreation(pendingSubmitData, {
          paymentRef: res.paymentRef,
          feePaid: res.amount,
        });
      } else {
        toast.error(
          outcome === "FAILED"
            ? "Demo payment failed. Please retry."
            : "Branch registration payment cancelled."
        );
      }
    } finally {
      setPaying(false);
    }
  };

  if (!isApproved) {
    return (
      <div className="rounded-3xl border border-dashed border-[#D6A94F] bg-white p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-[#D6A94F]" />
        <h2 className="mt-4 font-heading text-xl font-extrabold text-[#101E32]">
          Membership Approval Required
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#687586]">
          Adding and managing additional hostel or PG branches unlocks once your
          TNHOA membership application is reviewed and approved by the State
          Super Admin.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild variant="default" size="sm">
            <Link href="/member/dashboard">Back to Dashboard</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/member/membership">Check Approval Status</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Action Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Registered Hostels &amp; PG Branches ({ownedHostels.length})
            </h2>
            <Badge variant="teal">
              {ownedHostels.reduce((s, h) => s + (h.bedCapacity || 0), 0)} Total
              Beds
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[#687586]">
            {isAreaAdminActor
              ? "As an Area Executive Admin, you can register and manage hostel branches freely within your assigned area(s), or expand into new zones."
              : "Branches added in your primary or previously paid area are complimentary; registering a branch in a new area requires a ₹3,000 zone fee."}
          </p>
        </div>

        <Button
          type="button"
          variant={showForm ? "outline" : "teal"}
          size="sm"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              setEditingHostel(null);
            } else {
              openAddForm();
            }
          }}
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>Add New Hostel / Branch</span>
            </>
          )}
        </Button>
      </div>

      {/* Add / Edit Hostel Form */}
      {showForm && (
        <div
          ref={formRef}
          className="rounded-3xl border border-[#147D78]/35 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                {editingHostel
                  ? `Edit Branch Details — ${editingHostel.name}`
                  : "Register New Hostel / PG Branch"}
              </h3>
              <p className="text-xs text-[#687586]">
                {editingHostel
                  ? "Update capacity, contact information, address, or branch photos."
                  : "Complete the hostel details below. Area registration charges apply only to newly added external areas."}
              </p>
            </div>
            {!editingHostel && (
              <Badge variant={selectedAreaFree ? "teal" : "goldSolid"}>
                {selectedAreaFree
                  ? "₹0 — Free in Registered / Assigned Area"
                  : "₹3,000 — New External Area Fee"}
              </Badge>
            )}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  Hostel / PG Name *
                </label>
                <Input
                  {...register("name")}
                  placeholder="e.g., Sri Venkateshwara Men's PG - Branch 2"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  Bed Capacity *
                </label>
                <Input
                  type="number"
                  {...register("bedCapacity", { valueAsNumber: true })}
                  min={5}
                  max={5000}
                />
                {errors.bedCapacity && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.bedCapacity.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  Area / Zone *
                </label>
                <select
                  {...register("area")}
                  disabled={Boolean(editingHostel)}
                  className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#101E32] disabled:bg-[#F4F2ED]"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}{" "}
                      {isAreaUnlocked(a.name) ? "(Free Zone)" : "(₹3,000)"}
                    </option>
                  ))}
                </select>
                {errors.area && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.area.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  Contact Number *
                </label>
                <Input
                  {...register("contactNumber")}
                  placeholder="10-digit mobile number"
                />
                {errors.contactNumber && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.contactNumber.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  PIN Code *
                </label>
                <Input {...register("pinCode")} placeholder="600097" />
                {errors.pinCode && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.pinCode.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  Additional Info / Facilities
                </label>
                <Input
                  {...register("additionalInfo")}
                  placeholder="Men's / Women's PG, Wi-Fi, CC TV, Mess details..."
                />
                {errors.additionalInfo && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.additionalInfo.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                Complete Hostel Address *
              </label>
              <Input
                {...register("address")}
                placeholder="Door No, Street, Landmark, Locality"
              />
              {errors.address && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.address.message}
                </p>
              )}
            </div>

            <HostelPhotosUploader
              logo={logoValue}
              onLogoChange={setLogoValue}
              photos={photoItems}
              onPhotosChange={setPhotoItems}
            />

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E5E7EB] pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowForm(false);
                  setEditingHostel(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={selectedAreaFree || editingHostel ? "teal" : "gold"}
                size="sm"
                disabled={isSubmitting}
              >
                {editingHostel
                  ? "Save Branch Updates"
                  : selectedAreaFree
                    ? "Register Branch (Free)"
                    : "Proceed to Zone Payment (₹3,000)"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Demo Payment Simulation Dialog for New Area */}
      {pendingSubmitData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-[#D6A94F]" />
                <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                  New Area Branch Fee — ₹3,000
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingSubmitData(null)}
                className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#596575]">
              You are registering{" "}
              <strong className="text-[#101E32]">
                {pendingSubmitData.name}
              </strong>{" "}
              in a new area (
              <strong className="text-[#101E32]">
                {pendingSubmitData.area}
              </strong>
              ). Complete this frontend demo payment to unlock{" "}
              {pendingSubmitData.area} permanently for future branches too.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <Button
                type="button"
                variant="gold"
                disabled={paying}
                onClick={() => handleSimulatedPayment("SUCCESS")}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {paying ? "Processing..." : "Simulate Payment Success (₹3,000)"}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={paying}
                onClick={() => handleSimulatedPayment("FAILED")}
              >
                Simulate Payment Failed
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={paying}
                onClick={() => setPendingSubmitData(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Area Admin Tab Switcher: My Hostels vs Area Hostels Directory (Read-Only) */}
      {isAreaAdminActor && (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-2">
          <button
            type="button"
            onClick={() => setAreaTab("mine")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors",
              areaTab === "mine"
                ? "bg-[#101E32] text-white"
                : "text-[#687586] hover:bg-[#F4F2ED] hover:text-[#101E32]"
            )}
          >
            <Building2 className="h-4 w-4 text-[#D6A94F]" />
            <span>My Hostels &amp; Branches ({ownedHostels.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setAreaTab("area")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors",
              areaTab === "area"
                ? "bg-[#101E32] text-white"
                : "text-[#687586] hover:bg-[#F4F2ED] hover:text-[#101E32]"
            )}
          >
            <MapPin className="h-4 w-4 text-[#147D78]" />
            <span>
              Area Hostels Directory — Read-Only (
              {formatAdminAssignedAreas(activeAdmin) || "Assigned Areas"})
            </span>
          </button>
        </div>
      )}

      {/* Area Hostels Directory (Read-Only) */}
      {isAreaAdminActor && areaTab === "area" ? (
        (() => {
          const areaMembers = filterMembersByAreas(
            members,
            assignedAreas,
            hostels
          );
          const areaHostelEntries = areaMembers.flatMap((m) =>
            getMemberAllHostels(m, hostels)
              .filter((h) => isAreaCoveredByAdmin(h.area, activeAdmin))
              .map((h) => ({ member: m, hostel: h }))
          );

          if (areaHostelEntries.length === 0) {
            return (
              <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
                <Building2 className="mx-auto h-9 w-9 text-[#687586]/60" />
                <p className="mt-3 font-heading text-sm font-bold text-[#101E32]">
                  No member hostels registered in {formatAdminAssignedAreas(activeAdmin)} yet
                </p>
                <p className="mt-1 text-xs text-[#687586]">
                  Hostels belonging to members in your assigned area(s) will
                  appear here with read-only gallery previews.
                </p>
              </div>
            );
          }

          return (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#147D78]/30 bg-white px-4 py-3 text-xs text-[#172B43]">
                <Lock className="h-4 w-4 shrink-0 text-[#147D78]" />
                <span>
                  <strong className="text-[#101E32]">Read-Only View:</strong>{" "}
                  Displaying {areaHostelEntries.length} hostel(s) inside{" "}
                  <strong>{formatAdminAssignedAreas(activeAdmin)}</strong>. You
                  can inspect details and preview gallery photos.
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {areaHostelEntries.map(({ member, hostel }) => {
                  const district =
                    hostel.district ??
                    resolveDistrictForArea(
                      hostel.area,
                      areas,
                      member.district
                    );
                  return (
                    <article
                      key={hostel.id}
                      className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                              {hostel.name}
                            </h3>
                            <p className="mt-0.5 text-xs font-semibold text-[#147D78]">
                              Owner: {member.ownerName} (
                              {member.membershipNumber ?? member.applicationRef})
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#687586]">
                              <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                              <span>
                                {district} • {hostel.area}
                              </span>
                            </p>
                          </div>
                          <Badge variant={hostel.isPrimaryBranch ? "gold" : "teal"}>
                            {hostel.isPrimaryBranch
                              ? "Primary Hostel"
                              : "Branch"}
                          </Badge>
                        </div>

                        <div className="grid gap-2 rounded-2xl bg-[#F4F2ED]/60 p-3.5 text-xs text-[#596575] sm:grid-cols-2">
                          <div className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[#101E32]" />
                            <span>{hostel.bedCapacity} beds</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-[#101E32]" />
                            <span>{hostel.contactNumber}</span>
                          </div>
                          <p className="sm:col-span-2">
                            {hostel.address}, PIN {hostel.pinCode}
                          </p>
                        </div>

                        <HostelMediaGallery hostel={hostel} compact />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })()
      ) : ownedHostels.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
          <Building2 className="mx-auto h-9 w-9 text-[#687586]/60" />
          <p className="mt-3 font-heading text-sm font-bold text-[#101E32]">
            No hostel branches added yet
          </p>
          <p className="mt-1 text-xs text-[#687586]">
            Click &ldquo;Add New Hostel / Branch&rdquo; above to register your
            hostel or PG branch.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {ownedHostels.map((hostel) => {
            const district =
              hostel.district ??
              resolveDistrictForArea(
                hostel.area,
                areas,
                linkedMember?.district ?? activeAdmin?.assignedDistrict ?? "Tamil Nadu"
              );
            const isSyntheticPrimary = hostel.id.startsWith("primary-");

            return (
              <article
                key={hostel.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 transition-all hover:border-[#147D78]/40 hover:shadow-sm"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                        {hostel.name}
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#147D78]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {district} • {hostel.area}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        variant={hostel.isPrimaryBranch ? "gold" : "teal"}
                      >
                        {hostel.isPrimaryBranch
                          ? "Primary Branch"
                          : "Additional Branch"}
                      </Badge>
                      <Badge variant="navyOutline">
                        {(hostel.feePaid ?? 0) > 0
                          ? `₹${hostel.feePaid} Paid`
                          : "Free Zone"}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid gap-2 rounded-2xl bg-[#F4F2ED]/60 p-3.5 text-xs text-[#596575] sm:grid-cols-2">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#101E32]" />
                      <span>Capacity: {hostel.bedCapacity} beds</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#101E32]" />
                      <span>{hostel.contactNumber}</span>
                    </div>
                    <p className="sm:col-span-2">
                      {hostel.address}, PIN {hostel.pinCode}
                    </p>
                    {hostel.certificateNumber && (
                      <div className="flex items-center gap-1.5 font-semibold text-[#101E32] sm:col-span-2">
                        <Award className="h-3.5 w-3.5 text-[#D6A94F]" />
                        <span>Cert Ref: {hostel.certificateNumber}</span>
                      </div>
                    )}
                  </div>

                  <HostelMediaGallery hostel={hostel} compact />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#147D78]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{hostel.registrationStatus ?? "APPROVED"}</span>
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setViewingHostelId(hostel.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View &amp; Gallery</span>
                    </Button>
                    {!isSyntheticPrimary && (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => openEditForm(hostel)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* View Branch & Gallery Modal */}
      {(() => {
        const viewingHostel = viewingHostelId
          ? ownedHostels.find((h) => h.id === viewingHostelId) ?? null
          : null;
        if (!viewingHostel) return null;
        const canEditViewing = !viewingHostel.id.startsWith("primary-");

        const toHostelInput = (h: HostelRecord): HostelFormInput => ({
          name: h.name,
          bedCapacity: h.bedCapacity,
          area: h.area,
          address: h.address,
          pinCode: h.pinCode,
          contactNumber: h.contactNumber,
          additionalInfo: h.additionalInfo,
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-8">
              <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                <div>
                  <h3 className="font-heading text-lg font-extrabold text-[#101E32]">
                    {viewingHostel.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#147D78]">
                    {viewingHostel.area} • {viewingHostel.bedCapacity} Beds
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingHostelId(null)}
                  className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2.5 text-xs text-[#596575]">
                <p>
                  <strong className="text-[#101E32]">Address:</strong>{" "}
                  {viewingHostel.address} — PIN {viewingHostel.pinCode}
                </p>
                <p>
                  <strong className="text-[#101E32]">Contact:</strong>{" "}
                  {viewingHostel.contactNumber}
                </p>
                {viewingHostel.additionalInfo && (
                  <p>
                    <strong className="text-[#101E32]">Facilities:</strong>{" "}
                    {viewingHostel.additionalInfo}
                  </p>
                )}
                {viewingHostel.certificateNumber && (
                  <p>
                    <strong className="text-[#101E32]">
                      Area Certificate:
                    </strong>{" "}
                    {viewingHostel.certificateNumber}
                  </p>
                )}
              </div>

              <div className="mt-5">
                <HostelMediaGallery
                  hostel={viewingHostel}
                  editable={canEditViewing}
                  onReplaceLogo={async (file) => {
                    const item = await buildHostelPhotoItem(file, "Hostel Logo");
                    if (!item) return;
                    updateHostel(viewingHostel.id, toHostelInput(viewingHostel), {
                      logoPreviewUrl: item.previewUrl,
                      logoFileName: item.fileName,
                      logoFileKey: item.fileKey,
                    });
                    toast.success("Hostel logo updated.");
                  }}
                  onDeleteLogo={() => {
                    updateHostel(viewingHostel.id, toHostelInput(viewingHostel), {
                      logoPreviewUrl: null,
                      logoFileName: null,
                      logoFileKey: null,
                    });
                    toast.info("Hostel logo removed.");
                  }}
                  onAddPhotos={async (files) => {
                    const current = normalizeHostelPhotos(viewingHostel);
                    const remaining = MAX_HOSTEL_PHOTOS - current.length;
                    if (remaining <= 0) {
                      toast.warning(
                        `Maximum ${MAX_HOSTEL_PHOTOS} hostel photographs allowed.`
                      );
                      return;
                    }
                    const picked = Array.from(files);
                    if (picked.length > remaining) {
                      toast.warning(
                        `Only ${remaining} more photo slot(s) available.`
                      );
                    }
                    const created: HostelPhotoItem[] = [];
                    for (const f of picked.slice(0, remaining)) {
                      const item = await buildHostelPhotoItem(
                        f,
                        `Hostel Photo ${current.length + created.length + 1}`
                      );
                      if (item) created.push(item);
                    }
                    if (created.length > 0) {
                      updateHostel(
                        viewingHostel.id,
                        toHostelInput(viewingHostel),
                        {
                          photos: [...current, ...created].slice(
                            0,
                            MAX_HOSTEL_PHOTOS
                          ),
                        }
                      );
                      toast.success(`Added ${created.length} photo(s).`);
                    }
                  }}
                  onReplacePhoto={async (photoId, file) => {
                    const current = normalizeHostelPhotos(viewingHostel);
                    const existing = current.find((p) => p.id === photoId);
                    const item = await buildHostelPhotoItem(
                      file,
                      existing?.label ?? "Hostel Photo"
                    );
                    if (!item) return;
                    updateHostel(
                      viewingHostel.id,
                      toHostelInput(viewingHostel),
                      {
                        photos: current.map((p) =>
                          p.id === photoId ? { ...item, id: photoId } : p
                        ),
                      }
                    );
                    toast.success("Hostel photograph replaced.");
                  }}
                  onDeletePhoto={(photoId) => {
                    const current = normalizeHostelPhotos(viewingHostel);
                    updateHostel(
                      viewingHostel.id,
                      toHostelInput(viewingHostel),
                      {
                        photos: current.filter((p) => p.id !== photoId),
                      }
                    );
                    toast.info("Hostel photograph deleted.");
                  }}
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                {canEditViewing && (
                  <Button
                    type="button"
                    variant="teal"
                    size="sm"
                    onClick={() => {
                      setViewingHostelId(null);
                      openEditForm(viewingHostel);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Full Details</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setViewingHostelId(null)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

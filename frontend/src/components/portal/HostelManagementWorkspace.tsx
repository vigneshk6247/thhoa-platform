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
  getAdminAssignedAreas,
  getMemberAllHostels,
  isAreaCoveredByAdmin,
  isMemberApproved,
  normalizeAreaKey,
  resolveDistrictForArea,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";
import { hostelFormSchema, type HostelFormInput } from "@/schemas/membership";
import { paymentService } from "@/services/payment.service";
import type { HostelRecord, UploadedDocumentMeta } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  const [viewingHostel, setViewingHostel] = useState<HostelRecord | null>(null);
  const [logoDoc, setLogoDoc] = useState<UploadedDocumentMeta | undefined>();
  const [buildingDoc, setBuildingDoc] = useState<
    UploadedDocumentMeta | undefined
  >();
  const [boardDoc, setBoardDoc] = useState<UploadedDocumentMeta | undefined>();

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
    setLogoDoc(undefined);
    setBuildingDoc(undefined);
    setBoardDoc(undefined);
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
    setLogoDoc(
      hostel.logoPreviewUrl
        ? {
            kind: "passportPhoto",
            label: "Current Logo",
            fileName: "hostel-logo.jpg",
            fileSize: 12000,
            mimeType: "image/jpeg",
            uploadedAt: hostel.updatedAt,
            required: false,
            previewUrl: hostel.logoPreviewUrl,
          }
        : undefined
    );
    setBuildingDoc(
      hostel.buildingPhotoUrl
        ? {
            kind: "hostelLicence",
            label: "Current Building Photo",
            fileName: "hostel-building.jpg",
            fileSize: 18000,
            mimeType: "image/jpeg",
            uploadedAt: hostel.updatedAt,
            required: false,
            previewUrl: hostel.buildingPhotoUrl,
          }
        : undefined
    );
    setBoardDoc(
      hostel.nameBoardPhotoUrl
        ? {
            kind: "nameBoardPhoto",
            label: "Current Name Board Photo",
            fileName: "hostel-nameboard.jpg",
            fileSize: 15000,
            mimeType: "image/jpeg",
            uploadedAt: hostel.updatedAt,
            required: false,
            previewUrl: hostel.nameBoardPhotoUrl,
          }
        : undefined
    );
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
        logoPreviewUrl: logoDoc?.previewUrl,
        buildingPhotoUrl: buildingDoc?.previewUrl,
        nameBoardPhotoUrl: boardDoc?.previewUrl,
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
        logoPreviewUrl: logoDoc?.previewUrl,
        buildingPhotoUrl: buildingDoc?.previewUrl,
        nameBoardPhotoUrl: boardDoc?.previewUrl,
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

            <div className="grid gap-4 md:grid-cols-3">
              <DocumentDropzone
                kind="passportPhoto"
                label="Hostel Logo (Optional)"
                helperText="JPG/PNG/WEBP up to 5 MB"
                acceptPdf={false}
                value={logoDoc}
                onChange={setLogoDoc}
              />
              <DocumentDropzone
                kind="hostelLicence"
                label="Building Exterior Photo (Optional)"
                helperText="JPG/PNG/WEBP up to 5 MB"
                acceptPdf={false}
                value={buildingDoc}
                onChange={setBuildingDoc}
              />
              <DocumentDropzone
                kind="nameBoardPhoto"
                label="Hostel Name Board Photo (Optional)"
                helperText="JPG/PNG/WEBP up to 5 MB"
                acceptPdf={false}
                value={boardDoc}
                onChange={setBoardDoc}
              />
            </div>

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

      {/* Hostels Grid */}
      {ownedHostels.length === 0 ? (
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
                <div>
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

                  <div className="mt-4 grid gap-2 rounded-2xl bg-[#F4F2ED]/60 p-3.5 text-xs text-[#596575] sm:grid-cols-2">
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
                      onClick={() => setViewingHostel(hostel)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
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

      {/* View Branch Modal */}
      {viewingHostel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-8">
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
                onClick={() => setViewingHostel(null)}
                className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#596575]">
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
                  <strong className="text-[#101E32]">Area Certificate:</strong>{" "}
                  {viewingHostel.certificateNumber}
                </p>
              )}
            </div>

            {(viewingHostel.logoPreviewUrl ||
              viewingHostel.buildingPhotoUrl ||
              viewingHostel.nameBoardPhotoUrl) && (
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Hostel Logo", src: viewingHostel.logoPreviewUrl },
                  {
                    label: "Building Exterior",
                    src: viewingHostel.buildingPhotoUrl,
                  },
                  {
                    label: "Name Board",
                    src: viewingHostel.nameBoardPhotoUrl,
                  },
                ]
                  .filter((p) => Boolean(p.src))
                  .map((photo) => (
                    <div
                      key={photo.label}
                      className="overflow-hidden rounded-2xl border border-[#E5E7EB]"
                    >
                      <div className="relative h-32 w-full bg-[#F4F2ED]">
                        <SafeImage
                          src={photo.src!}
                          alt={photo.label}
                          fill
                          sizes="220px"
                          className="object-cover"
                        />
                      </div>
                      <p className="px-3 py-1.5 text-[11px] font-bold text-[#101E32]">
                        {photo.label}
                      </p>
                    </div>
                  ))}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setViewingHostel(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

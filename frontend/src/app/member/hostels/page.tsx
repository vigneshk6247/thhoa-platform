"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { hostelFormSchema, type HostelFormInput } from "@/schemas/membership";
import { ANNUAL_DEMO_MEMBERSHIP_FEE } from "@/data/portalMockData";
import { paymentService } from "@/services/payment.service";
import type { HostelRecord, UploadedDocumentMeta } from "@/types/portal";
import {
  isMemberApproved,
  resolveDistrictForArea,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/shared/SafeImage";

export default function MemberHostelsPage() {
  const { activeMember, activeMemberHostels, areas, addHostel, updateHostel } =
    usePortal();

  const [formOpen, setFormOpen] = useState(false);
  const [editingHostel, setEditingHostel] = useState<HostelRecord | null>(null);
  const [viewingHostel, setViewingHostel] = useState<HostelRecord | null>(null);
  const [pendingPaidHostel, setPendingPaidHostel] = useState<{
    values: HostelFormInput;
    media: {
      logoPreviewUrl?: string;
      buildingPhotoUrl?: string;
      nameBoardPhotoUrl?: string;
    };
  } | null>(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [logoDoc, setLogoDoc] = useState<UploadedDocumentMeta | undefined>();
  const [buildingDoc, setBuildingDoc] = useState<
    UploadedDocumentMeta | undefined
  >();
  const [nameBoardDoc, setNameBoardDoc] = useState<
    UploadedDocumentMeta | undefined
  >();

  const form = useForm<HostelFormInput>({
    resolver: zodResolver(hostelFormSchema),
    defaultValues: {
      name: "",
      bedCapacity: 60,
      area: areas[0]?.name ?? "",
      address: "",
      pinCode: "",
      contactNumber: "",
      additionalInfo: "",
    },
  });

  const watchedArea = useWatch({ control: form.control, name: "area" });
  const isApproved = activeMember ? isMemberApproved(activeMember) : false;

  const isAreaUnlocked = (areaName: string) => {
    if (!activeMember) {
      return { unlocked: false, reason: "paymentRequired" as const };
    }
    const normalized = areaName.trim().toLowerCase();
    if (normalized === activeMember.area.trim().toLowerCase()) {
      return { unlocked: true, reason: "registered" as const };
    }
    const alreadyPaid = activeMemberHostels.some(
      (h) =>
        h.area.trim().toLowerCase() === normalized &&
        (Boolean(h.paymentRef) || (h.feePaid ?? 0) > 0)
    );
    if (alreadyPaid) {
      return { unlocked: true, reason: "alreadyPaid" as const };
    }
    return { unlocked: false, reason: "paymentRequired" as const };
  };

  const selectedAreaStatus = isAreaUnlocked(watchedArea ?? "");
  const isSameRegisteredArea = selectedAreaStatus.unlocked;

  const openAddForm = () => {
    setEditingHostel(null);
    setLogoDoc(undefined);
    setBuildingDoc(undefined);
    setNameBoardDoc(undefined);
    form.reset({
      name: "",
      bedCapacity: 60,
      area: activeMember?.area ?? areas[0]?.name ?? "",
      address: "",
      pinCode: "",
      contactNumber: activeMember?.phone ?? "",
      additionalInfo: "",
    });
    setFormOpen(true);
  };

  const openEditForm = (hostel: HostelRecord) => {
    setEditingHostel(hostel);
    setLogoDoc(undefined);
    setBuildingDoc(undefined);
    setNameBoardDoc(undefined);
    form.reset({
      name: hostel.name,
      bedCapacity: hostel.bedCapacity,
      area: hostel.area,
      address: hostel.address,
      pinCode: hostel.pinCode,
      contactNumber: hostel.contactNumber,
      additionalInfo: hostel.additionalInfo,
    });
    setFormOpen(true);
  };

  const onSubmit = (values: HostelFormInput) => {
    if (!activeMember) return;

    const media = {
      logoPreviewUrl: logoDoc?.previewUrl,
      buildingPhotoUrl: buildingDoc?.previewUrl,
      nameBoardPhotoUrl: nameBoardDoc?.previewUrl,
    };

    if (editingHostel) {
      updateHostel(editingHostel.id, values, media);
      toast.success(`Updated hostel branch: ${values.name}`);
      setFormOpen(false);
      setEditingHostel(null);
      return;
    }

    const areaCheck = isAreaUnlocked(values.area);

    if (areaCheck.unlocked) {
      const created = addHostel(
        { ...values, area: values.area.trim() },
        media,
        { feePaid: 0 }
      );
      if (!created) return;
      toast.success(
        areaCheck.reason === "alreadyPaid"
          ? `Added hostel branch in ${values.area} (Free — area already paid): ${values.name}`
          : `Added free hostel branch in your registered area (${activeMember.area}): ${values.name}`
      );
      setFormOpen(false);
      setEditingHostel(null);
      return;
    }

    // Outside registered area requires payment (₹3,000 demo fee)
    setPaymentError(null);
    setPendingPaidHostel({ values, media });
  };

  const handleBranchPayment = async (
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ) => {
    if (!pendingPaidHostel) return;
    setPaymentError(null);
    setPaymentProcessing(true);
    const result = await paymentService.simulatePayment(outcome);
    setPaymentProcessing(false);

    if (outcome === "CANCELLED") {
      toast.info("Branch payment cancelled. No branch was added.");
      setPendingPaidHostel(null);
      return;
    }

    if (outcome === "FAILED") {
      setPaymentError(
        "Simulated payment failed. Retry simulated payment or select your registered area for a free branch."
      );
      return;
    }

    const created = addHostel(
      pendingPaidHostel.values,
      pendingPaidHostel.media,
      {
        paymentRef: result.paymentRef,
        feePaid: result.amount,
      }
    );
    if (!created) return;

    toast.success(
      `Demo payment ${result.paymentRef} (₹${result.amount.toLocaleString("en-IN")}) succeeded! Added branch in ${pendingPaidHostel.values.area}.`
    );
    setPendingPaidHostel(null);
    setFormOpen(false);
    setEditingHostel(null);
  };

  return (
    <MemberShell
      title="My Hostels & PG Branches"
      subtitle="Add, edit, and manage multiple hostel branches under your active TNHOA membership."
    >
      {activeMember && !isApproved ? (
        /* Locked Feature Screen for Pending Members */
        <div className="rounded-3xl border border-[#D6A94F]/50 bg-white p-8 text-center shadow-sm sm:p-14">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#101E32] text-[#D6A94F]">
            <Lock className="h-8 w-8" />
          </div>
          <div className="mt-4 inline-flex">
            <Badge variant="gold">Feature Locked — Pending Approval</Badge>
          </div>
          <h2 className="mt-4 font-heading text-2xl font-extrabold text-[#101E32]">
            Hostel Management Unlocks After Admin Approval
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#687586]">
            Your membership application (Ref:{" "}
            <strong className="text-[#101E32]">
              {activeMember.applicationRef}
            </strong>
            ) is currently{" "}
            <strong className="text-[#101E32]">
              {activeMember.applicationStatus}
            </strong>
            . Once an association Super Admin approves your application, you can
            add and manage multiple hostel branches here.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline" size="default">
              <Link href="/member/membership">View Approval Lifecycle</Link>
            </Button>
            <Button asChild variant="default" size="default">
              <Link href="/member/profile">Review Submitted Details</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Actions */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Registered Hostel Branches ({activeMemberHostels.length})
              </h2>
              <p className="text-xs text-[#687586]">
                Branches in your registered area (
                <strong className="text-[#101E32]">{activeMember?.area}</strong>
                ) are <strong className="text-[#147D78]">Free</strong>; branches
                in other areas require the standard ₹
                {ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")} fee.
              </p>
            </div>
            <Button type="button" variant="gold" size="default" onClick={openAddForm}>
              <Plus className="h-4 w-4" />
              <span>Add New Hostel</span>
            </Button>
          </div>

          {/* Add / Edit Hostel Form Drawer */}
          {formOpen && (
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="rounded-3xl border border-[#147D78]/40 bg-white p-6 shadow-lg sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
                <div>
                  <h3 className="font-heading text-xl font-extrabold text-[#101E32]">
                    {editingHostel
                      ? `Edit: ${editingHostel.name}`
                      : "Register Additional Hostel Branch"}
                  </h3>
                  {!editingHostel && activeMember && (
                    <p className="mt-1 text-xs text-[#687586]">
                      Under existing membership{" "}
                      <strong className="text-[#101E32]">
                        {activeMember.membershipNumber ?? activeMember.applicationRef}
                      </strong>{" "}
                      ({activeMember.ownerName})
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  aria-label="Close hostel form"
                  className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {!editingHostel && activeMember && (
                <div className="grid gap-3 rounded-2xl border border-[#147D78]/30 bg-[#FAF8F4] p-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[#687586]">
                      Existing Account
                    </p>
                    <p className="mt-0.5 font-bold text-[#101E32]">
                      {activeMember.ownerName} (
                      {activeMember.membershipNumber ?? activeMember.applicationRef})
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[#687586]">
                      Primary Registered Area
                    </p>
                    <p className="mt-0.5 font-semibold text-[#147D78]">
                      {activeMember.area}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[#687586]">
                      Selected District
                    </p>
                    <p className="mt-0.5 font-semibold text-[#101E32]">
                      {resolveDistrictForArea(
                        watchedArea || activeMember.area,
                        areas,
                        activeMember.district
                      )}{" "}
                      • Additional Branch
                    </p>
                  </div>
                  <p className="sm:col-span-3 border-t border-[#E5E7EB] pt-2 text-[11px] leading-relaxed text-[#687586]">
                    This hostel will be registered as an additional branch under
                    your active membership. Registering a branch in a new area
                    unlocks a separate Area Certificate and Digital ID Card while
                    keeping all your existing area certificates active.
                  </p>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    Hostel Name *
                  </label>
                  <Input
                    placeholder="e.g., Sri Sai Tech Living — Block B"
                    {...form.register("name")}
                  />
                  {form.formState.errors.name && (
                    <p className="mt-1 text-xs text-red-600">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    Bed Capacity *
                  </label>
                  <Input
                    type="number"
                    {...form.register("bedCapacity", { valueAsNumber: true })}
                  />
                  {form.formState.errors.bedCapacity && (
                    <p className="mt-1 text-xs text-red-600">
                      {form.formState.errors.bedCapacity.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    Branch Area *
                  </label>
                  {editingHostel ? (
                    <>
                      <Input
                        value={editingHostel.area}
                        readOnly
                        disabled
                        className="bg-[#F4F2ED] font-semibold text-[#101E32]"
                      />
                      <input type="hidden" {...form.register("area")} />
                    </>
                  ) : (
                    <select
                      className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
                      {...form.register("area")}
                    >
                      {areas.map((a) => {
                        const status = isAreaUnlocked(a.name);
                        const suffix =
                          status.reason === "registered"
                            ? " (Registered Area — Free)"
                            : status.reason === "alreadyPaid"
                              ? " (Already Paid — Free)"
                              : ` (Other Area — ₹${ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")})`;
                        return (
                          <option key={a.id} value={a.name}>
                            {a.name}
                            {suffix}
                          </option>
                        );
                      })}
                    </select>
                  )}
                  {!editingHostel && (
                    <div
                      className={`mt-2 rounded-xl border px-3 py-2 text-[11px] font-medium ${
                        isSameRegisteredArea
                          ? "border-[#147D78]/30 bg-[#147D78]/5 text-[#147D78]"
                          : "border-[#D6A94F]/50 bg-[#D6A94F]/10 text-[#936c1f]"
                      }`}
                    >
                      {selectedAreaStatus.reason === "registered"
                        ? `Free branch addition inside your registered area (${activeMember?.area}).`
                        : selectedAreaStatus.reason === "alreadyPaid"
                          ? `You have already paid for ${watchedArea}. Adding more branches in ${watchedArea} is Free (₹0).`
                          : `Selected area is outside ${activeMember?.area}. A ₹${ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")} demo branch fee applies upon submission.`}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    Contact Number *
                  </label>
                  <Input
                    placeholder="+91 98XXX XXXXX"
                    {...form.register("contactNumber")}
                  />
                  {form.formState.errors.contactNumber && (
                    <p className="mt-1 text-xs text-red-600">
                      {form.formState.errors.contactNumber.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    PIN Code *
                  </label>
                  <Input
                    placeholder="600097"
                    maxLength={6}
                    {...form.register("pinCode")}
                  />
                  {form.formState.errors.pinCode && (
                    <p className="mt-1 text-xs text-red-600">
                      {form.formState.errors.pinCode.message}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    Full Address *
                  </label>
                  <Textarea
                    placeholder="Complete street address and landmark"
                    {...form.register("address")}
                  />
                  {form.formState.errors.address && (
                    <p className="mt-1 text-xs text-red-600">
                      {form.formState.errors.address.message}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    Additional Information
                  </label>
                  <Textarea
                    placeholder="Facilities, men's/women's category, CCTV/biometric notes..."
                    {...form.register("additionalInfo")}
                  />
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <DocumentDropzone
                  kind="passportPhoto"
                  label="Hostel Logo"
                  helperText="Branch logo (optional)"
                  value={logoDoc}
                  onChange={setLogoDoc}
                />
                <DocumentDropzone
                  kind="nameBoardPhoto"
                  label="Building Photograph"
                  helperText="Exterior building photo (optional)"
                  value={buildingDoc}
                  onChange={setBuildingDoc}
                />
                <DocumentDropzone
                  kind="hostelLicence"
                  label="Name-Board Photograph"
                  helperText="Visible signage photo (optional)"
                  value={nameBoardDoc}
                  onChange={setNameBoardDoc}
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E5E7EB] pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold">
                  {editingHostel
                    ? "Save Branch Changes"
                    : isSameRegisteredArea
                      ? "Add Free Branch"
                      : `Proceed to Pay ₹${ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")}`}
                </Button>
              </div>
            </form>
          )}

          {/* Hostels Grid */}
          {activeMemberHostels.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center">
              <Building2 className="mx-auto h-10 w-10 text-[#147D78]" />
              <h3 className="mt-4 font-heading text-lg font-bold text-[#101E32]">
                No Hostel Branches Added Yet
              </h3>
              <p className="mt-1 text-sm text-[#687586]">
                Click &ldquo;Add New Hostel&rdquo; to register your hostel branch
                details.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {activeMemberHostels.map((hostel) => (
                <article
                  key={hostel.id}
                  className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-2xs transition-shadow hover:shadow-md"
                >
                  <div className="relative aspect-[16/9] bg-[#182C45]">
                    {hostel.buildingPhotoUrl?.startsWith("blob:") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hostel.buildingPhotoUrl}
                        alt={hostel.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <SafeImage
                        src={hostel.buildingPhotoUrl ?? "/images/tem1.png"}
                        alt={hostel.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 450px"
                        className="object-cover"
                      />
                    )}
                    <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                      <Badge variant="goldSolid">{hostel.area}</Badge>
                      <Badge variant="teal">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>
                          {hostel.registrationStatus === "APPROVED"
                            ? "Approved Branch"
                            : "Additional Branch Active"}
                        </span>
                      </Badge>
                      {hostel.feePaid && hostel.feePaid > 0 ? (
                        <Badge variant="gold">
                          Paid ₹{hostel.feePaid.toLocaleString("en-IN")}
                        </Badge>
                      ) : (
                        <Badge variant="muted">Registered Area</Badge>
                      )}
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-heading text-lg font-extrabold text-[#101E32]">
                        {hostel.name}
                      </h3>
                      {hostel.certificateNumber && (
                        <span className="rounded-lg bg-[#F4F2ED] px-2 py-0.5 font-heading text-[11px] font-bold text-[#147D78]">
                          Cert: {hostel.certificateNumber}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs text-[#687586]">
                      <p className="flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>
                          Membership:{" "}
                          <strong className="text-[#101E32]">
                            {activeMember?.membershipNumber ??
                              activeMember?.applicationRef}
                          </strong>{" "}
                          • District:{" "}
                          {hostel.district ??
                            resolveDistrictForArea(
                              hostel.area,
                              areas,
                              activeMember?.district
                            )}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{hostel.bedCapacity} beds</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                        <span>
                          {hostel.address} – {hostel.pinCode}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{hostel.contactNumber}</span>
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#E5E7EB] pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setViewingHostel(hostel)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </Button>
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => openEditForm(hostel)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button asChild type="button" variant="ghost" size="sm">
                        <Link href="/member/membership">
                          Area Certificate &amp; ID
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* View Hostel Detail Modal */}
          {viewingHostel && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#101E32]/75 p-4 backdrop-blur-xs"
              onClick={() => setViewingHostel(null)}
            >
              <div
                className="w-full max-w-xl rounded-3xl bg-white p-7 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                  <div>
                    <Badge variant="teal">{viewingHostel.area}</Badge>
                    <h3 className="mt-2 font-heading text-xl font-extrabold text-[#101E32]">
                      {viewingHostel.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingHostel(null)}
                    className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <dl className="mt-5 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#687586]">
                      Bed Capacity
                    </dt>
                    <dd className="font-semibold text-[#101E32]">
                      {viewingHostel.bedCapacity} beds
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#687586]">
                      Full Address
                    </dt>
                    <dd className="font-semibold text-[#101E32]">
                      {viewingHostel.address} – {viewingHostel.pinCode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-[#687586]">
                      Contact Number
                    </dt>
                    <dd className="font-semibold text-[#101E32]">
                      {viewingHostel.contactNumber}
                    </dd>
                  </div>
                  {viewingHostel.additionalInfo && (
                    <div>
                      <dt className="text-xs font-bold uppercase text-[#687586]">
                        Additional Information
                      </dt>
                      <dd className="text-[#172B43]">
                        {viewingHostel.additionalInfo}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="mt-6 flex justify-end gap-3 border-t border-[#E5E7EB] pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setViewingHostel(null)}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    variant="gold"
                    onClick={() => {
                      const target = viewingHostel;
                      setViewingHostel(null);
                      openEditForm(target);
                    }}
                  >
                    Edit Branch
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Paid Other-Area Branch Demo Payment Dialog */}
      <Dialog.Root
        open={Boolean(pendingPaidHostel)}
        onOpenChange={(open) => {
          if (!open && !paymentProcessing) {
            setPendingPaidHostel(null);
            setPaymentError(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <Badge variant="gold">Demo Payment Simulation</Badge>
                  <Dialog.Title className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">
                    Pay Out-of-Area Branch Fee
                  </Dialog.Title>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  disabled={paymentProcessing}
                  aria-label="Close payment modal"
                  className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            {pendingPaidHostel && (
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/70 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[#687586]">Branch Name</span>
                    <span className="font-bold text-[#101E32]">
                      {pendingPaidHostel.values.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#687586]">Branch Area</span>
                    <span className="font-bold text-[#147D78]">
                      {pendingPaidHostel.values.area}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2">
                    <span className="font-semibold text-[#101E32]">
                      Annual Branch Membership Fee
                    </span>
                    <span className="font-heading text-lg font-extrabold text-[#101E32]">
                      ₹{ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#687586]">
                  Adding branches in your primary area (
                  <strong className="text-[#101E32]">
                    {activeMember?.area}
                  </strong>
                  ) is free. Because{" "}
                  <strong className="text-[#101E32]">
                    {pendingPaidHostel.values.area}
                  </strong>{" "}
                  is in a different area, the standard ₹
                  {ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")} fee is
                  required (simulated demo only — no real charge).
                </p>

                {paymentError && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <div className="space-y-2.5">
                  <Button
                    type="button"
                    variant="teal"
                    size="lg"
                    className="w-full"
                    disabled={paymentProcessing}
                    onClick={() => handleBranchPayment("SUCCESS")}
                  >
                    {paymentProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Processing Demo Payment...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          Simulate Successful Payment (₹
                          {ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")})
                        </span>
                      </>
                    )}
                  </Button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      disabled={paymentProcessing}
                      onClick={() => handleBranchPayment("FAILED")}
                    >
                      Simulate Failed
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="default"
                      disabled={paymentProcessing}
                      onClick={() => handleBranchPayment("CANCELLED")}
                    >
                      Cancel Payment
                    </Button>
                  </div>
                </div>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#687586]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#147D78]" />
                  <span>Frontend-only demo checkout simulation</span>
                </p>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </MemberShell>
  );
}

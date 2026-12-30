"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  Award,
  Building2,
  CreditCard,
  Edit3,
  Eye,
  Lock,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  getMemberAllHostels,
  getPrimaryHostelInArea,
  isAreaCoveredByAdmin,
  isMemberApproved,
  normalizeAreaKey,
  resolveDistrictForArea,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";
import { hostelFormSchema, type HostelFormInput } from "@/schemas/membership";
import {
  MAX_HOSTEL_PHOTOS,
  hostelService,
  normalizeHostelPhotos,
} from "@/services/hostel.service";
import { paymentService } from "@/services/payment.service";
import { startRazorpayCheckout } from "@/services/razorpay.service";
import type { AreaRecord, HostelPhotoItem, HostelRecord } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { HostelMediaGallery } from "@/components/portal/HostelMediaGallery";
import { MemberLicenseSection } from "@/components/licenses/MemberLicenseSection";
import { portalService } from "@/services/portal.service";
import {
  buildHostelPhotoItem,
  HostelPhotosUploader,
  type HostelLogoValue,
} from "@/components/portal/HostelPhotosUploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/PaginationControls";

interface HostelManagementWorkspaceProps {
  actor?: "MEMBER" | "AREA_ADMIN" | "ADMIN";
  view?: "mine" | "directory";
}

export function HostelManagementWorkspace({
  actor = "MEMBER",
  view = "mine",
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
    refreshCurrentSession,
  } = usePortal();

  const isAdminActor = actor === "ADMIN";
  const isAreaAdminActor = actor === "AREA_ADMIN";
  const linkedMember = isAreaAdminActor || isAdminActor
    ? resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members)
    : activeMember;

  const isApproved =
    isAdminActor ||
    (isAreaAdminActor
      ? activeAdmin?.role === "AREA_ADMIN"
      : activeMember
        ? isMemberApproved(activeMember)
        : false);

  const assignedAreas = isAreaAdminActor
    ? getAdminAssignedAreas(activeAdmin)
    : [];
  const defaultArea =
    linkedMember?.area ?? assignedAreas[0] ?? areas[0]?.name ?? "";
  const defaultContact = linkedMember?.phone ?? activeAdmin?.phone ?? "";

  const ownerId = isAdminActor
    ? activeAdmin?.id ?? ""
    : linkedMember?.backendUserId ?? linkedMember?.id ?? activeAdmin?.id ?? "";
  const ownedHostels: HostelRecord[] =
    isAdminActor || !linkedMember
      ? hostels.filter((hostel) => hostel.ownerId === ownerId)
      : getMemberAllHostels(linkedMember, hostels);
  const adminPrimaryHostel = isAdminActor
    ? getPrimaryHostelInArea(ownedHostels, activeAdmin?.registeredArea ?? "")
    : undefined;

  const [showForm, setShowForm] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("add") === "1"
  );
  const [freshHostelAreas, setFreshHostelAreas] = useState<AreaRecord[] | null>(
    null
  );
  const hostelAreaOptions = freshHostelAreas ?? areas;
  const [editingHostel, setEditingHostel] = useState<HostelRecord | null>(null);
  const [viewingHostelId, setViewingHostelId] = useState<string | null>(null);
  const [logoValue, setLogoValue] = useState<HostelLogoValue | undefined>();
  const [photoItems, setPhotoItems] = useState<HostelPhotoItem[]>([]);
  const [directoryAreaFilter, setDirectoryAreaFilter] = useState("ALL");
  const [minePage, setMinePage] = useState(1);
  const [minePageSize, setMinePageSize] = useState(25);
  const [directoryPage, setDirectoryPage] = useState(1);
  const [directoryPageSize, setDirectoryPageSize] = useState(25);
  const [mineSearch, setMineSearch] = useState("");
  const [mineAreaFilter, setMineAreaFilter] = useState("ALL");
  const [mineStatusFilter, setMineStatusFilter] = useState("ALL");
  const [mineSort, setMineSort] = useState("recent");
  const mineAreas = useMemo(
    () => [...new Set(ownedHostels.map((hostel) => hostel.area))].sort((a, b) => a.localeCompare(b)),
    [ownedHostels]
  );
  const filteredOwnedHostels = useMemo(() => {
    const query = mineSearch.trim().toLocaleLowerCase();
    return ownedHostels
      .filter((hostel) => {
        const status = hostel.registrationStatus ?? "APPROVED";
        const district = hostel.district ?? resolveDistrictForArea(
          hostel.area,
          areas,
          linkedMember?.district ?? activeAdmin?.assignedDistrict
        );
        const matchesQuery = !query || [
          hostel.name,
          hostel.area,
          district,
          hostel.address,
          hostel.contactNumber,
          hostel.pinCode,
          hostel.category,
          status,
        ].some((value) => value?.toLocaleLowerCase().includes(query));
        return matchesQuery &&
          (mineAreaFilter === "ALL" || hostel.area === mineAreaFilter) &&
          (mineStatusFilter === "ALL" || status === mineStatusFilter);
      })
      .sort((left, right) => mineSort === "name"
        ? left.name.localeCompare(right.name)
        : new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime());
  }, [
    ownedHostels,
    mineSearch,
    mineAreaFilter,
    mineStatusFilter,
    mineSort,
    areas,
    linkedMember?.district,
    activeAdmin?.assignedDistrict,
  ]);
  const mineCurrentPage = Math.min(
    minePage,
    Math.max(1, Math.ceil(filteredOwnedHostels.length / minePageSize))
  );
  const pageOwnedHostels = filteredOwnedHostels.slice(
    (mineCurrentPage - 1) * minePageSize,
    mineCurrentPage * minePageSize
  );

  // Member and Area Admin branches may require payment for a new area.
  const [pendingSubmitData, setPendingSubmitData] =
    useState<HostelFormInput | null>(null);
  const [paying, setPaying] = useState(false);
  const [branchFee, setBranchFee] = useState<number | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<
    Awaited<ReturnType<typeof paymentService.createBranchOrder>> | null
  >(null);

  const formRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showForm) return;
    let active = true;
    void portalService
      .listPublicAreas()
      .then((items) => {
        if (active) setFreshHostelAreas(items);
      })
      .catch((error) => {
        toast.error(
          error instanceof Error ? error.message : "Could not load active areas."
        );
      });
    return () => {
      active = false;
    };
  }, [showForm]);

  useEffect(() => {
    if (isAdminActor) return;
    let active = true;
    void paymentService.getMembershipPlanPricing().then((pricing) => {
      if (active) setBranchFee(pricing.branchFee);
    }).catch((error) => {
      toast.error(error instanceof Error ? error.message : "Could not load branch pricing.");
    });
    return () => {
      active = false;
    };
  }, [isAdminActor]);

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
      category: linkedMember?.hostelCategory ?? "MENS",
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
    if (isAdminActor) return true;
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
      category: linkedMember?.hostelCategory ?? "MENS",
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
      category: hostel.category ?? linkedMember?.hostelCategory ?? "MENS",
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

  const uploadBranchMedia = async (hostelId: string) => {
    const uploads = [
      ...(logoValue?.fileKey
        ? [{
            fileKey: logoValue.fileKey,
            kind: "OTHER" as const,
            media: {
              mediaType: "LOGO" as const,
              mediaId: "logo",
              label: "Hostel Logo",
            },
          }]
        : []),
      ...photoItems
        .filter((photo) => photo.fileKey)
        .map((photo) => ({
          fileKey: photo.fileKey as string,
          kind: photo.label.toLowerCase().includes("name board")
            ? ("nameBoardPhoto" as const)
            : ("OTHER" as const),
          media: {
            mediaType: "PHOTO" as const,
            mediaId: photo.id,
            label: photo.label,
          },
        })),
    ];
    const uploaded = new Set<string>();
    for (const upload of uploads) {
      if (uploaded.has(upload.fileKey)) continue;
      await hostelService.uploadHostelDocument(
        hostelId,
        upload.kind,
        upload.fileKey,
        upload.media
      );
      uploaded.add(upload.fileKey);
    }
  };

  const finishBranchPayment = async (hostelId: string) => {
    let uploadError: unknown;
    try {
      await uploadBranchMedia(hostelId);
    } catch (error) {
      uploadError = error;
    }
    await refreshCurrentSession();
    setShowForm(false);
    setPendingSubmitData(null);
    setPaymentOrder(null);
    if (uploadError) {
      throw new Error(
        `Payment was verified and the branch was registered, but a media upload failed: ${uploadError instanceof Error ? uploadError.message : "unknown upload error"}.`
      );
    }
    toast.success("Payment verified; the branch is awaiting Super Admin approval.");
  };

  const onSubmit = async (data: HostelFormInput) => {
    if (editingHostel) {
      try {
        await updateHostel(editingHostel.id, data, {
          logoPreviewUrl: logoValue?.previewUrl ?? null,
          logoFileName: logoValue?.fileName ?? null,
          logoFileKey: logoValue?.fileKey ?? null,
          photos: photoItems.slice(0, MAX_HOSTEL_PHOTOS),
        });
        toast.success(`Hostel "${data.name}" details updated.`);
        setShowForm(false);
        setEditingHostel(null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update hostel.");
      }
      return;
    }

    if (isAreaUnlocked(data.area)) {
      try {
        const created = await addHostel(data, {
          logoPreviewUrl: logoValue?.previewUrl,
          logoFileName: logoValue?.fileName,
          logoFileKey: logoValue?.fileKey,
          buildingPhotoUrl: photoItems[0]?.previewUrl,
          nameBoardPhotoUrl: photoItems[1]?.previewUrl,
          photos: photoItems.slice(0, MAX_HOSTEL_PHOTOS),
        });
        toast.success(`Hostel "${created.name}" registered in ${created.area}.`);
        setShowForm(false);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not register hostel.");
      }
    } else {
      setPendingSubmitData(data);
      setPaymentOrder(null);
    }
  };

  const handlePaymentStart = async () => {
    if (!pendingSubmitData) return;
    setPaying(true);
    try {
      const location = hostelAreaOptions.find(
        (area) => area.name === pendingSubmitData.area
      );
      if (!location) throw new Error("Select an active area.");
      const order = await paymentService.createBranchOrder({
        ...pendingSubmitData,
        district: location.districtName,
        category: pendingSubmitData.category,
      });
      await startRazorpayCheckout(
        order,
        async (verification) => {
          if (!verification.hostelId) {
            throw new Error("Payment was verified, but no branch ID was returned.");
          }
          await finishBranchPayment(verification.hostelId);
        },
        async () => {
          await paymentService.cancelPayment(order.paymentId).catch(() => undefined);
          setPaying(false);
        }
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start payment.");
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
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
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
      {view === "mine" && (
        <>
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
            {isAdminActor
              ? "Register, edit, and manage your own hostels directly. No membership approval, branch fee, or additional review is required."
              : isAreaAdminActor
              ? "As an Area Executive Admin, you can register and manage hostel branches freely within your assigned area(s), or expand into new zones."
              : `Branches added in your primary or previously paid area are complimentary; a new area requires ${branchFee === null ? "a configured zone fee" : `₹${branchFee.toLocaleString("en-IN")}`} per branch.`}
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
          className="min-w-0 rounded-3xl border border-[#147D78]/35 bg-white p-4 shadow-sm sm:p-8"
        >
          <div className="mb-5 flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                {editingHostel
                  ? `Edit Branch Details — ${editingHostel.name}`
                  : "Register New Hostel / PG Branch"}
              </h3>
              <p className="text-xs text-[#687586]">
                {editingHostel
                  ? "Update capacity, contact information, address, or branch photos."
                  : isAdminActor
                    ? "Complete the details below. Your hostel will be available immediately without an additional approval workflow."
                    : "Complete the hostel details below. Area registration charges apply only to newly added external areas."}
              </p>
            </div>
            {!editingHostel && (
              <Badge variant={selectedAreaFree ? "teal" : "goldSolid"}>
                {selectedAreaFree
                  ? isAdminActor
                    ? "Direct registration — no review"
                    : "₹0 — Free in Registered / Assigned Area"
                  : branchFee === null
                    ? "New Area Fee"
                    : `₹${branchFee.toLocaleString("en-IN")} — New Area Fee`}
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
                  Hostel Category *
                </label>
                <select
                  {...register("category")}
                  className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#101E32]"
                >
                  <option value="MENS">Men&apos;s Hostel</option>
                  <option value="WOMENS">Women&apos;s Hostel</option>
                </select>
                {errors.category && (
                  <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>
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
                  {hostelAreaOptions.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}{" "}
                      {isAreaUnlocked(a.name)
                        ? isAdminActor
                          ? "(Direct registration)"
                          : "(Free Zone)"
                        : branchFee === null
                          ? "(Fee loading)"
                          : `(₹${branchFee.toLocaleString("en-IN")})`}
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
                  : isAdminActor
                    ? "Register Hostel"
                  : selectedAreaFree
                    ? "Register Branch (Free)"
                    : "Proceed to Secure Payment"}
              </Button>
            </div>
          </form>
        </div>
      )}
        </>
      )}

      {/* Backend branch-payment workflow */}
      {view === "mine" && pendingSubmitData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-3 sm:p-4">
          <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex min-w-0 items-center gap-2">
                <CreditCard className="h-5 w-5 text-[#D6A94F]" />
                <h3 className="break-words font-heading text-base font-extrabold text-[#101E32]">
                  New Area Branch Fee
                  {paymentOrder
                    ? ` — ₹${(paymentOrder.amountPaise / 100).toLocaleString("en-IN")}`
                    : ""}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingSubmitData(null);
                  setPaymentOrder(null);
                }}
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
              ). Complete the backend-verified payment to submit this branch.
              It becomes active only after Super Admin approval.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {!paymentOrder && (
                <Button
                  type="button"
                  variant="gold"
                  disabled={paying}
                  onClick={handlePaymentStart}
                >
                  {paying ? "Processing..." : "Continue to Payment"}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                disabled={paying}
                onClick={() => {
                  setPendingSubmitData(null);
                  setPaymentOrder(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {isAdminActor && view === "mine" && ownedHostels.length > 0 && (
        <div className="space-y-3 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
              <Input
                value={mineSearch}
                onChange={(event) => {
                  setMineSearch(event.target.value);
                  setMinePage(1);
                }}
                placeholder="Search hostel, area, address, or contact..."
                aria-label="Search my hostels"
                className="pl-10"
              />
            </div>
            <select
              value={mineAreaFilter}
              onChange={(event) => {
                setMineAreaFilter(event.target.value);
                setMinePage(1);
              }}
              aria-label="Filter my hostels by area"
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
            >
              <option value="ALL">All areas</option>
              {mineAreas.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
            <select
              value={mineStatusFilter}
              onChange={(event) => {
                setMineStatusFilter(event.target.value);
                setMinePage(1);
              }}
              aria-label="Filter my hostels by registration status"
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
            >
              <option value="ALL">All statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_VERIFICATION">Pending verification</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
            <select
              value={mineSort}
              onChange={(event) => {
                setMineSort(event.target.value);
                setMinePage(1);
              }}
              aria-label="Sort my hostels"
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
            >
              <option value="recent">Recently updated</option>
              <option value="name">Hostel name A–Z</option>
            </select>
          </div>
          <p className="text-xs text-[#687586]" aria-live="polite">
            Showing {filteredOwnedHostels.length} matching hostel(s) of {ownedHostels.length}
          </p>
        </div>
      )}

      {/* Area Hostels Directory (Read-Only) */}
      {isAreaAdminActor && view === "directory" ? (
        (() => {
          const memberEntries = members.flatMap((m) =>
            getMemberAllHostels(m, hostels)
              .filter((h) => isAreaCoveredByAdmin(h.area, activeAdmin))
              .map((h) => ({ member: m, hostel: h }))
          );
          const listedIds = new Set(
            memberEntries.map(({ hostel }) => hostel.id)
          );
          const areaHostelEntries = [
            ...memberEntries,
            ...hostels
              .filter(
                (hostel) =>
                  isAreaCoveredByAdmin(hostel.area, activeAdmin) &&
                  !listedIds.has(hostel.id)
              )
              .map((hostel) => ({
                hostel,
                member: members.find(
                  (item) =>
                    (item.backendUserId ?? item.id) === hostel.ownerId
                ),
              })),
          ];
          const isAllAreasFilter =
            directoryAreaFilter === "ALL" ||
            normalizeAreaKey(directoryAreaFilter) ===
              normalizeAreaKey("All Tamil Nadu");
          const filteredAreaHostelEntries =
            isAllAreasFilter
              ? areaHostelEntries
              : areaHostelEntries.filter(
                  ({ hostel }) =>
                    normalizeAreaKey(hostel.area) ===
                    normalizeAreaKey(directoryAreaFilter),
                );
          const currentDirectoryPage = Math.min(
            directoryPage,
            Math.max(1, Math.ceil(filteredAreaHostelEntries.length / directoryPageSize))
          );
          const pageAreaHostelEntries = filteredAreaHostelEntries.slice(
            (currentDirectoryPage - 1) * directoryPageSize,
            currentDirectoryPage * directoryPageSize
          );

          return (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#147D78]/30 bg-white px-4 py-3 text-xs text-[#172B43]">
                <Lock className="h-4 w-4 shrink-0 text-[#147D78]" />
                <span>
                  <strong className="text-[#101E32]">Read-Only View:</strong>{" "}
                  Displaying {filteredAreaHostelEntries.length} hostel(s) inside{" "}
                  <strong>
                    {isAllAreasFilter
                      ? formatAdminAssignedAreas(activeAdmin)
                      : directoryAreaFilter}
                  </strong>
                  . You can inspect details and preview gallery photos.
                </span>
              </div>

              <div className="max-w-md">
                <label
                  htmlFor="area-hostel-directory-filter"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#101E32]"
                >
                  Area / Zone
                </label>
                <select
                  id="area-hostel-directory-filter"
                  aria-label="Filter hostels by assigned area or zone"
                  value={directoryAreaFilter}
                  onChange={(event) => {
                    setDirectoryAreaFilter(event.target.value)
                    setDirectoryPage(1);
                  }}
                  className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
                >
                  <option value="ALL">All Assigned Areas</option>
                  {assignedAreas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              {filteredAreaHostelEntries.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
                  <Building2 className="mx-auto h-9 w-9 text-[#687586]/60" />
                  <p className="mt-3 font-heading text-sm font-bold text-[#101E32]">
                    No hostels registered in{" "}
                    {isAllAreasFilter
                      ? formatAdminAssignedAreas(activeAdmin)
                      : directoryAreaFilter}
                  </p>
                  <p className="mt-1 text-xs text-[#687586]">
                    Hostels in your assigned areas will appear here with
                    read-only gallery previews.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {pageAreaHostelEntries.map(({ member, hostel }) => {
                    const district =
                      hostel.district ??
                      resolveDistrictForArea(
                        hostel.area,
                        areas,
                        member?.district,
                      );
                    const ownerRole =
                      hostel.ownerRole ??
                      (member
                        ? member.role === "AREA_ADMIN"
                          ? "AREA_ADMIN"
                          : "MEMBER"
                        : undefined);
                    const ownerRoleLabel =
                      ownerRole === "SUPER_ADMIN"
                        ? "Super Admin"
                        : ownerRole === "ADMIN"
                          ? "Admin"
                          : ownerRole === "AREA_ADMIN"
                            ? "Area Admin"
                            : ownerRole === "MEMBER"
                              ? "Member"
                              : "Unknown owner role";
                    return (
                      <article
                        key={hostel.id}
                        className="flex flex-col justify-between space-y-4 rounded-3xl border border-[#E5E7EB] bg-white p-6"
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                                {hostel.name}
                              </h3>
                              <p className="mt-0.5 text-xs font-semibold text-[#147D78]">
                                Owner:{" "}
                                {hostel.ownerName ??
                                  member?.ownerName ??
                                  "Hostel owner"}
                              </p>
                              <Badge variant="muted">{ownerRoleLabel}</Badge>
                              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#687586]">
                                <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                                <span>
                                  {district} • {hostel.area}
                                </span>
                              </p>
                            </div>
                            <Badge
                              variant={hostel.isPrimaryBranch ? "gold" : "teal"}
                            >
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
              )}
              {filteredAreaHostelEntries.length > 0 && (
                <PaginationControls
                  page={currentDirectoryPage}
                  pageSize={directoryPageSize}
                  total={filteredAreaHostelEntries.length}
                  onPageChange={setDirectoryPage}
                  onPageSizeChange={(size) => {
                    setDirectoryPageSize(size);
                    setDirectoryPage(1);
                  }}
                />
              )}
            </div>
          );
        })()
      ) : view === "mine" && ownedHostels.length === 0 ? (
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
      ) : view === "mine" && filteredOwnedHostels.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
          <Building2 className="mx-auto h-9 w-9 text-[#687586]/60" />
          <p className="mt-3 font-heading text-sm font-bold text-[#101E32]">
            No hostels match these filters
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setMineSearch("");
              setMineAreaFilter("ALL");
              setMineStatusFilter("ALL");
              setMineSort("recent");
              setMinePage(1);
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : view === "mine" ? (
        <div className="grid gap-5 md:grid-cols-2">
          {pageOwnedHostels.map((hostel) => {
            const district =
              hostel.district ??
              resolveDistrictForArea(
                hostel.area,
                areas,
                linkedMember?.district ?? activeAdmin?.assignedDistrict ?? "Tamil Nadu"
              );
            const isSyntheticPrimary = hostel.id.startsWith("primary-");
            const isPrimaryHostel = isAdminActor
              ? adminPrimaryHostel?.id === hostel.id
              : hostel.isPrimaryBranch;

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
                        variant={isPrimaryHostel ? "gold" : "teal"}
                      >
                        {isAdminActor
                          ? isPrimaryHostel
                            ? "Primary Hostel"
                            : "Additional Branch"
                          : hostel.isPrimaryBranch
                            ? "Primary Branch"
                            : "Additional Branch"}
                      </Badge>
                      <Badge variant="navyOutline">
                        {isAdminActor
                          ? "Direct Registration"
                          : (hostel.feePaid ?? 0) > 0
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
                  <div className="flex flex-wrap justify-end gap-2">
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
      ) : null}
      {view === "mine" && filteredOwnedHostels.length > 0 && (
        <PaginationControls
          page={mineCurrentPage}
          pageSize={minePageSize}
          total={filteredOwnedHostels.length}
          onPageChange={setMinePage}
          onPageSizeChange={(size) => {
            setMinePageSize(size);
            setMinePage(1);
          }}
        />
      )}

      {isAreaAdminActor && view === "mine" && linkedMember && (
        <MemberLicenseSection member={linkedMember} />
      )}

      {/* View Branch & Gallery Modal */}
      {(() => {
        const viewingHostel = viewingHostelId
          ? ownedHostels.find((h) => h.id === viewingHostelId) ?? null
          : null;
        if (view !== "mine" || !viewingHostel) return null;
        const canEditViewing = !viewingHostel.id.startsWith("primary-");

        const toHostelInput = (h: HostelRecord): HostelFormInput => ({
          name: h.name,
          category: h.category ?? linkedMember?.hostelCategory ?? "MENS",
          bedCapacity: h.bedCapacity,
          area: h.area,
          address: h.address,
          pinCode: h.pinCode,
          contactNumber: h.contactNumber,
          additionalInfo: h.additionalInfo,
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-3 sm:p-4">
            <div className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xl sm:p-8">
              <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                <div className="min-w-0">
                  <h3 className="break-words font-heading text-lg font-extrabold text-[#101E32]">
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
                <p className="break-words">
                  <strong className="text-[#101E32]">Address:</strong>{" "}
                  {viewingHostel.address} — PIN {viewingHostel.pinCode}
                </p>
                <p className="break-words">
                  <strong className="text-[#101E32]">Contact:</strong>{" "}
                  {viewingHostel.contactNumber}
                </p>
                {viewingHostel.additionalInfo && (
                  <p className="break-words">
                    <strong className="text-[#101E32]">Facilities:</strong>{" "}
                    {viewingHostel.additionalInfo}
                  </p>
                )}
                {viewingHostel.certificateNumber && (
                  <p className="break-words">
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
                    try {
                      await updateHostel(viewingHostel.id, toHostelInput(viewingHostel), {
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
                      await updateHostel(viewingHostel.id, toHostelInput(viewingHostel), {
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
                      try {
                        await updateHostel(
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
                      } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not save hostel photos.");
                      }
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
                    try {
                      await updateHostel(
                        viewingHostel.id,
                        toHostelInput(viewingHostel),
                        {
                          photos: current.map((p) =>
                            p.id === photoId ? { ...item, id: photoId } : p
                          ),
                        }
                      );
                      toast.success("Hostel photograph replaced.");
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : "Could not replace hostel photo.");
                    }
                  }}
                  onDeletePhoto={async (photoId) => {
                    const current = normalizeHostelPhotos(viewingHostel);
                    try {
                      await updateHostel(
                        viewingHostel.id,
                        toHostelInput(viewingHostel),
                        {
                          photos: current.filter((p) => p.id !== photoId),
                        }
                      );
                      toast.info("Hostel photograph deleted.");
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : "Could not delete hostel photo.");
                    }
                  }}
                />
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-2">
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

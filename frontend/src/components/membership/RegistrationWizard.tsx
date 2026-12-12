"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  ShieldAlert,
  Trash2,
  UploadCloud,
  User,
} from "lucide-react";
import {
  getRequiredLicenseTypes,
  LICENSE_LABELS,
} from "@/lib/licenseHelpers";
import { saveOriginalFileToIdb } from "@/lib/indexedDbFiles";
import {
  hostelStepSchema,
  ownerStepSchema,
  type HostelStepInput,
  type OwnerStepInput,
} from "@/schemas/membership";
import {
  ANNUAL_DEMO_MEMBERSHIP_FEE,
  ELITE_DEMO_MEMBERSHIP_FEE,
  tnHostelAreas,
} from "@/data/portalMockData";
import type {
  DocumentKind,
  HostelLicenseRecord,
  LicenseType,
  SubscriptionTier,
  UploadedDocumentMeta,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, title: "Owner Details", icon: User },
  { id: 2, title: "Hostel Details", icon: Building2 },
  { id: 3, title: "Document Uploads", icon: FileCheck2 },
  { id: 4, title: "Review & Submit", icon: CheckCircle2 },
] as const;

export function RegistrationWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { submitRegistrationApplication } = usePortal();

  const planParam = searchParams.get("plan")?.toLowerCase();
  const tierFromParam: SubscriptionTier =
    planParam === "lifetime" || planParam === "elite"
      ? "ELITE_LIFETIME"
      : "ORDINARY_ANNUAL";

  const [step, setStep] = useState<number>(1);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [declarationChecked, setDeclarationChecked] = useState(false);
  const [declarationError, setDeclarationError] = useState<string | null>(null);

  const [ownerData, setOwnerData] = useState<OwnerStepInput>({
    ownerName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [syncedPlanParam, setSyncedPlanParam] = useState(planParam);

  const [hostelData, setHostelData] = useState<HostelStepInput>(() => ({
    hostelName: "",
    hostelCategory: "MENS",
    subscriptionTier: tierFromParam,
    bedCapacity: 50,
    area: tnHostelAreas[0],
    address: "",
    pinCode: "",
  }));

  if (planParam !== syncedPlanParam) {
    setSyncedPlanParam(planParam);
    if (planParam) {
      setHostelData((prev) =>
        prev.subscriptionTier === tierFromParam
          ? prev
          : { ...prev, subscriptionTier: tierFromParam }
      );
    }
  }

  const handleSelectPlan = (tier: "ORDINARY_ANNUAL" | "ELITE_LIFETIME") => {
    setHostelData((prev) => ({ ...prev, subscriptionTier: tier }));
    hostelForm.setValue("subscriptionTier", tier);
  };

  const [documents, setDocuments] = useState<
    Partial<Record<DocumentKind, UploadedDocumentMeta>>
  >({});
  const [docErrors, setDocErrors] = useState<
    Partial<Record<DocumentKind, string>>
  >({});

  interface DraftStatutoryLicense {
    licenseNumber: string;
    issueDate: string;
    expiryDate: string;
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
    fileKey?: string;
    previewUrl?: string;
    uploadedAt?: string;
    error?: string;
  }

  const [statutoryDrafts, setStatutoryDrafts] = useState<
    Partial<Record<LicenseType, DraftStatutoryLicense>>
  >({});

  const updateStatutoryDraft = (
    type: LicenseType,
    patch: Partial<DraftStatutoryLicense>
  ) => {
    setStatutoryDrafts((prev) => ({
      ...prev,
      [type]: {
        licenseNumber: prev[type]?.licenseNumber ?? "",
        issueDate: prev[type]?.issueDate ?? "",
        expiryDate: prev[type]?.expiryDate ?? "",
        ...prev[type],
        ...patch,
      },
    }));
  };

  const handleStatutoryFilePick = async (
    type: LicenseType,
    file: File | undefined
  ) => {
    if (!file) return;
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];
    if (!allowed.includes(file.type)) {
      updateStatutoryDraft(type, {
        error: "Unsupported file format. Upload PDF, JPG, JPEG, PNG, or WEBP.",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      updateStatutoryDraft(type, {
        error: "File exceeds the 5 MB limit.",
      });
      return;
    }

    const fileKey = `lic-reg-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await saveOriginalFileToIdb(fileKey, file, file.name, file.type);

    let previewUrl: string | undefined;
    if (file.type.startsWith("image/")) {
      try {
        previewUrl = await new Promise<string>((resolve, reject) => {
          const obj = URL.createObjectURL(file);
          const img = new Image();
          img.onload = () => {
            const scale = Math.min(1, 480 / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              URL.revokeObjectURL(obj);
              reject(new Error("Canvas unavailable"));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const url = canvas.toDataURL("image/jpeg", 0.65);
            URL.revokeObjectURL(obj);
            resolve(url);
          };
          img.onerror = () => {
            URL.revokeObjectURL(obj);
            reject(new Error("Failed"));
          };
          img.src = obj;
        });
      } catch {
        previewUrl = undefined;
      }
    }

    updateStatutoryDraft(type, {
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      fileKey,
      previewUrl,
      uploadedAt: new Date().toISOString(),
      error: undefined,
    });
  };

  const ownerForm = useForm<OwnerStepInput>({
    resolver: zodResolver(ownerStepSchema),
    defaultValues: ownerData,
  });

  const hostelForm = useForm<HostelStepInput>({
    resolver: zodResolver(hostelStepSchema),
    defaultValues: hostelData,
  });

  useEffect(() => {
    if (!planParam) return;
    hostelForm.setValue("subscriptionTier", tierFromParam);
  }, [planParam, tierFromParam, hostelForm]);

  const handleStep1Submit = ownerForm.handleSubmit((values) => {
    setOwnerData(values);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const handleStep2Submit = hostelForm.handleSubmit((values) => {
    setHostelData(values);
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const handleStep3Continue = () => {
    const errors: Partial<Record<DocumentKind, string>> = {};
    if (!documents.passportPhoto) {
      errors.passportPhoto = "Owner passport photo is required.";
    }
    if (!documents.nameBoardPhoto) {
      errors.nameBoardPhoto =
        "Photograph with hostel building name board is required.";
    }
    if (!documents.aadhaarCard) {
      errors.aadhaarCard = "Aadhaar card upload is required for verification preview.";
    }

    setDocErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error("Please upload all 3 required documents to continue.");
      return;
    }

    setStep(4);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinalSubmit = () => {
    if (!declarationChecked) {
      setDeclarationError(
        "Please accept the declaration confirming your details and statutory compliance."
      );
      return;
    }
    setDeclarationError(null);

    const category = hostelData.hostelCategory ?? "MENS";
    const allowedLicenseTypes = getRequiredLicenseTypes(category);
    const initialLicenses: Partial<Record<LicenseType, HostelLicenseRecord>> =
      {};
    const nowIso = new Date().toISOString();

    for (const type of allowedLicenseTypes) {
      const d = statutoryDrafts[type];
      if (!d || !d.fileName) continue;
      const issueDate = d.issueDate || nowIso.slice(0, 10);
      const expiryDate = d.expiryDate || "";
      const licNo = d.licenseNumber.trim() || "Pending Ref";
      initialLicenses[type] = {
        type,
        label: LICENSE_LABELS[type],
        licenseNumber: licNo,
        issueDate,
        expiryDate: expiryDate || undefined,
        fileName: d.fileName,
        fileSize: d.fileSize,
        mimeType: d.mimeType,
        fileKey: d.fileKey,
        previewUrl: d.previewUrl,
        uploadedAt: d.uploadedAt ?? nowIso,
        approvalStatus: "PENDING_APPROVAL",
        isRenewalSubmission: false,
        history: [
          {
            id: `hist-reg-${type}-${Date.now()}`,
            action: "UPLOADED",
            licenseNumber: licNo,
            issueDate,
            expiryDate: expiryDate || "Not specified",
            fileName: d.fileName,
            mimeType: d.mimeType ?? "application/octet-stream",
            fileKey: d.fileKey,
            previewUrl: d.previewUrl,
            uploadedAt: d.uploadedAt ?? nowIso,
            actorName: ownerData.ownerName,
            actorRole: "MEMBER",
          },
        ],
      };
    }

    const selectedTier = hostelData.subscriptionTier ?? "ORDINARY_ANNUAL";
    const created = submitRegistrationApplication(
      {
        ownerName: ownerData.ownerName,
        phone: ownerData.phone,
        email: ownerData.email,
        hostelName: hostelData.hostelName,
        hostelCategory: category,
        bedCapacity: hostelData.bedCapacity,
        subscriptionTier: selectedTier,
        area: hostelData.area,
        address: hostelData.address,
        pinCode: hostelData.pinCode,
      },
      ownerData.password,
      documents,
      Object.keys(initialLicenses).length > 0 ? initialLicenses : undefined
    );

    toast.success(
      `Application ${created.applicationRef} prepared. Proceed to ${
        selectedTier === "ELITE_LIFETIME" ? "₹20,000 Lifetime" : "₹3,000 Annual"
      } demo fee.`
    );
    router.push("/membership/payment");
  };

  return (
    <div className="space-y-8">
      {/* Stepper Header */}
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-2xs sm:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            const isActive = step === item.id;
            const isComplete = step > item.id;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border p-3.5 transition-colors",
                  isActive
                    ? "border-[#101E32] bg-[#101E32] text-white"
                    : isComplete
                      ? "border-[#147D78]/35 bg-[#147D78]/10 text-[#101E32]"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#687586]"
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    isActive
                      ? "bg-[#D6A94F] text-[#101E32]"
                      : isComplete
                        ? "bg-[#147D78] text-white"
                        : "bg-white text-[#687586]"
                  )}
                >
                  {isComplete ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <span
                    className={cn(
                      "block text-[10px] font-bold uppercase tracking-wider",
                      isActive
                        ? "text-[#D6A94F]"
                        : isComplete
                          ? "text-[#147D78]"
                          : "text-[#687586]"
                    )}
                  >
                    Step 0{item.id}
                  </span>
                  <span className="block truncate font-heading text-xs font-bold sm:text-sm">
                    {item.title}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 1: Owner Details */}
      {step === 1 && (
        <form
          onSubmit={handleStep1Submit}
          noValidate
          className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm sm:p-10"
        >
          <div className="border-b border-[#E5E7EB] pb-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
              Step 1 of 4
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
              Owner Details &amp; Portal Credentials
            </h2>
            <p className="mt-1 text-sm text-[#687586]">
              Provide primary hostel owner contact information and create your
              demo portal password.
            </p>

            {/* Starting Subscription Plan Selection */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleSelectPlan("ORDINARY_ANNUAL")}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 text-left transition-all",
                  hostelData.subscriptionTier !== "ELITE_LIFETIME"
                    ? "border-[#147D78] bg-[#147D78]/8 ring-1 ring-[#147D78]/25"
                    : "border-[#E5E7EB] bg-[#F4F2ED]/50 hover:border-[#147D78]/40"
                )}
              >
                <div>
                  <p className="font-heading text-sm font-extrabold text-[#101E32]">
                    Ordinary Annual Plan
                  </p>
                  <p className="text-xs font-semibold text-[#147D78]">
                    ₹3,000 / year • Upgradeable anytime
                  </p>
                </div>
                <Badge
                  variant={
                    hostelData.subscriptionTier !== "ELITE_LIFETIME"
                      ? "teal"
                      : "muted"
                  }
                >
                  {hostelData.subscriptionTier !== "ELITE_LIFETIME"
                    ? "Selected"
                    : "Choose"}
                </Badge>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPlan("ELITE_LIFETIME")}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 text-left transition-all",
                  hostelData.subscriptionTier === "ELITE_LIFETIME"
                    ? "border-[#D6A94F] bg-[#101E32] text-white shadow-md"
                    : "border-[#E5E7EB] bg-[#F4F2ED]/50 text-[#101E32] hover:border-[#D6A94F]"
                )}
              >
                <div>
                  <p
                    className={cn(
                      "font-heading text-sm font-extrabold",
                      hostelData.subscriptionTier === "ELITE_LIFETIME"
                        ? "text-white"
                        : "text-[#101E32]"
                    )}
                  >
                    Elite Lifetime Plan
                  </p>
                  <p className="text-xs font-semibold text-[#D6A94F]">
                    ₹20,000 • Lifetime Membership
                  </p>
                </div>
                <Badge
                  variant={
                    hostelData.subscriptionTier === "ELITE_LIFETIME"
                      ? "goldSolid"
                      : "gold"
                  }
                >
                  {hostelData.subscriptionTier === "ELITE_LIFETIME"
                    ? "Selected"
                    : "Choose"}
                </Badge>
              </button>
            </div>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="reg-owner-name"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Owner Full Name <span className="text-red-600">*</span>
              </label>
              <Input
                id="reg-owner-name"
                placeholder="e.g., R. Suresh"
                {...ownerForm.register("ownerName")}
              />
              {ownerForm.formState.errors.ownerName && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {ownerForm.formState.errors.ownerName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Phone Number <span className="text-red-600">*</span>
              </label>
              <Input
                id="reg-phone"
                type="tel"
                placeholder="+91 98XXX XXXXX"
                {...ownerForm.register("phone")}
              />
              {ownerForm.formState.errors.phone && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {ownerForm.formState.errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Email Address <span className="text-red-600">*</span>
              </label>
              <Input
                id="reg-email"
                type="email"
                placeholder="owner@example.com"
                {...ownerForm.register("email")}
              />
              {ownerForm.formState.errors.email && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {ownerForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Create Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPass ? "text" : "password"}
                  placeholder="Min 8 chars, letters + number"
                  className="pr-11"
                  {...ownerForm.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-[#687586] cursor-pointer"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {ownerForm.formState.errors.password && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {ownerForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Confirm Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Input
                  id="reg-confirm-password"
                  type={showConfirmPass ? "text" : "password"}
                  placeholder="Re-enter password"
                  className="pr-11"
                  {...ownerForm.register("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass((p) => !p)}
                  aria-label={
                    showConfirmPass ? "Hide confirm password" : "Show confirm password"
                  }
                  className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-[#687586] cursor-pointer"
                >
                  {showConfirmPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {ownerForm.formState.errors.confirmPassword && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {ownerForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6">
            <Button asChild variant="outline" size="default">
              <Link href="/membership">
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Sign In</span>
              </Link>
            </Button>
            <Button type="submit" variant="gold" size="lg">
              <span>Continue to Hostel Details</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}

      {/* Step 2: Hostel Details */}
      {step === 2 && (
        <form
          onSubmit={handleStep2Submit}
          noValidate
          className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm sm:p-10"
        >
          <div className="border-b border-[#E5E7EB] pb-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
              Step 2 of 4
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
              Primary Hostel / PG Branch Details
            </h2>
            <p className="mt-1 text-sm text-[#687586]">
              Enter the hostel details to register under your TNHOA membership.
            </p>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="reg-hostel-name"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Hostel / PG Name <span className="text-red-600">*</span>
              </label>
              <Input
                id="reg-hostel-name"
                placeholder="e.g., Sri Balaji IT Men's Hostel"
                {...hostelForm.register("hostelName")}
              />
              {hostelForm.formState.errors.hostelName && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {hostelForm.formState.errors.hostelName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-hostel-category"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Hostel Category <span className="text-red-600">*</span>
              </label>
              <select
                id="reg-hostel-category"
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#172B43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]"
                {...hostelForm.register("hostelCategory")}
              >
                <option value="MENS">Men&apos;s Hostel (4 Licenses Required)</option>
                <option value="WOMENS">
                  Women&apos;s Hostel (5 Licenses incl. Single Window)
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="reg-bed-capacity"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Hostel Bed Capacity <span className="text-red-600">*</span>
              </label>
              <Input
                id="reg-bed-capacity"
                type="number"
                min={5}
                max={5000}
                {...hostelForm.register("bedCapacity", { valueAsNumber: true })}
              />
              {hostelForm.formState.errors.bedCapacity && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {hostelForm.formState.errors.bedCapacity.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-area"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Area / Zone <span className="text-red-600">*</span>
              </label>
              <select
                id="reg-area"
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#172B43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]"
                {...hostelForm.register("area")}
              >
                {tnHostelAreas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              {hostelForm.formState.errors.area && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {hostelForm.formState.errors.area.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="reg-address"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                Complete Address <span className="text-red-600">*</span>
              </label>
              <Textarea
                id="reg-address"
                placeholder="Door No, Street, Landmark, Locality, City"
                {...hostelForm.register("address")}
              />
              {hostelForm.formState.errors.address && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {hostelForm.formState.errors.address.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-pincode"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                PIN Code <span className="text-red-600">*</span>
              </label>
              <Input
                id="reg-pincode"
                placeholder="600097"
                maxLength={6}
                {...hostelForm.register("pinCode")}
              />
              {hostelForm.formState.errors.pinCode && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {hostelForm.formState.errors.pinCode.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                Select Subscription Plan <span className="text-red-600">*</span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 transition-colors has-[:checked]:border-[#147D78] has-[:checked]:bg-[#147D78]/8">
                  <input
                    type="radio"
                    value="ORDINARY_ANNUAL"
                    {...hostelForm.register("subscriptionTier")}
                    className="mt-1 h-4 w-4 accent-[#147D78]"
                  />
                  <div>
                    <p className="font-heading text-sm font-extrabold text-[#101E32]">
                      Ordinary Year Plan (Annual)
                    </p>
                    <p className="text-xs font-bold text-[#147D78]">
                      ₹3,000 / year (Demo Registration Fee)
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#687586]">
                      Annual renewable membership. You can upgrade to Lifetime
                      anytime from the Subscription menu.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 transition-colors has-[:checked]:border-[#D6A94F] has-[:checked]:bg-[#D6A94F]/10">
                  <input
                    type="radio"
                    value="ELITE_LIFETIME"
                    {...hostelForm.register("subscriptionTier")}
                    className="mt-1 h-4 w-4 accent-[#D6A94F]"
                  />
                  <div>
                    <p className="font-heading text-sm font-extrabold text-[#101E32]">
                      Elite Lifetime Plan
                    </p>
                    <p className="text-xs font-bold text-[#9B721D]">
                      ₹20,000 (Lifetime Validity)
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#687586]">
                      One-time lifetime membership without annual renewals, plus
                      priority association support.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => {
                const currentTier = hostelForm.getValues("subscriptionTier");
                if (currentTier) {
                  setHostelData((prev) => ({
                    ...prev,
                    subscriptionTier: currentTier,
                  }));
                }
                setStep(1);
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous Step</span>
            </Button>
            <Button type="submit" variant="gold" size="lg">
              <span>Continue to Document Uploads</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}

      {/* Step 3: Document Uploads */}
      {step === 3 && (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm sm:p-10">
          <div className="border-b border-[#E5E7EB] pb-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
              Step 3 of 4
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
              Document Uploads
            </h2>
            <p className="mt-1 text-sm text-[#687586]">
              Upload required owner and hostel verification documents for demo
              review.
            </p>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#147D78]/30 bg-[#147D78]/8 p-4 text-xs text-[#172B43]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p>
              <strong className="text-[#101E32]">Document Verification:</strong>{" "}
              Uploaded photos and PDFs are stored locally in this demo session
              so association reviewers can preview all submitted documents
              before approval.
            </p>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <DocumentDropzone
              kind="passportPhoto"
              label="Owner Passport Photo"
              helperText="Clear recent portrait photograph of the hostel owner"
              required
              value={documents.passportPhoto}
              error={docErrors.passportPhoto}
              onChange={(doc) => {
                setDocuments((prev) => ({ ...prev, passportPhoto: doc }));
                setDocErrors((prev) => ({ ...prev, passportPhoto: undefined }));
              }}
            />

            <DocumentDropzone
              kind="nameBoardPhoto"
              label="Hostel Building Name Board Photo"
              helperText="Front exterior showing hostel building and visible name board"
              required
              value={documents.nameBoardPhoto}
              error={docErrors.nameBoardPhoto}
              onChange={(doc) => {
                setDocuments((prev) => ({ ...prev, nameBoardPhoto: doc }));
                setDocErrors((prev) => ({
                  ...prev,
                  nameBoardPhoto: undefined,
                }));
              }}
            />

            <DocumentDropzone
              kind="aadhaarCard"
              label="Aadhaar Card"
              helperText="Owner identity verification (JPG, PNG, WEBP, or PDF)"
              required
              acceptPdf
              value={documents.aadhaarCard}
              error={docErrors.aadhaarCard}
              onChange={(doc) => {
                setDocuments((prev) => ({ ...prev, aadhaarCard: doc }));
                setDocErrors((prev) => ({ ...prev, aadhaarCard: undefined }));
              }}
            />
          </div>

          {/* Optional Statutory License Details */}
          <div className="mt-8 rounded-3xl border border-[#147D78]/30 bg-[#FAF8F4] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-extrabold text-[#101E32]">
                    Statutory License Details (Optional)
                  </h3>
                  <Badge
                    variant={
                      (hostelData.hostelCategory ?? "MENS") === "WOMENS"
                        ? "goldSolid"
                        : "teal"
                    }
                  >
                    {(hostelData.hostelCategory ?? "MENS") === "WOMENS"
                      ? "Women's Hostel — 5 Licenses"
                      : "Men's Hostel — 4 Licenses"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs font-medium text-[#147D78]">
                  You can upload your hostel licenses now or complete this step
                  later from your member dashboard.
                </p>
              </div>
              <Badge variant="muted">All Fields Optional</Badge>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {getRequiredLicenseTypes(hostelData.hostelCategory ?? "MENS").map(
                (type) => {
                  const d = statutoryDrafts[type];
                  return (
                    <div
                      key={type}
                      className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading text-sm font-extrabold text-[#101E32]">
                          {LICENSE_LABELS[type]}
                        </span>
                        <Badge variant={d?.fileName ? "teal" : "muted"}>
                          {d?.fileName ? "Attached" : "Optional"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2 min-w-0">
                          <label className="mb-1 block text-[11px] font-bold uppercase text-[#687586]">
                            License Number
                          </label>
                          <Input
                            value={d?.licenseNumber ?? ""}
                            onChange={(e) =>
                              updateStatutoryDraft(type, {
                                licenseNumber: e.target.value,
                              })
                            }
                            placeholder="Optional license number"
                          />
                        </div>
                        <div className="min-w-0">
                          <label className="mb-1 block text-[11px] font-bold uppercase text-[#687586]">
                            Issue Date
                          </label>
                          <Input
                            type="date"
                            className="px-2.5 sm:px-3 text-xs sm:text-sm"
                            value={d?.issueDate ?? ""}
                            onChange={(e) =>
                              updateStatutoryDraft(type, {
                                issueDate: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="min-w-0">
                          <label className="mb-1 block text-[11px] font-bold uppercase text-[#687586]">
                            Expiry Date
                          </label>
                          <Input
                            type="date"
                            className="px-2.5 sm:px-3 text-xs sm:text-sm"
                            value={d?.expiryDate ?? ""}
                            onChange={(e) =>
                              updateStatutoryDraft(type, {
                                expiryDate: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#147D78]/40 bg-[#F4F2ED]/50 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-[#F4F2ED]">
                          <span className="flex items-center gap-2 min-w-0 font-semibold text-[#101E32]">
                            <UploadCloud className="h-4 w-4 shrink-0 text-[#147D78]" />
                            <span className="truncate">
                              {d?.fileName
                                ? `${d.fileName} (${Math.max(1, Math.round((d.fileSize ?? 0) / 1024))} KB)`
                                : "Upload PDF, JPG, JPEG, or PNG"}
                            </span>
                          </span>
                          <span className="shrink-0 font-bold text-[#147D78] underline">
                            {d?.fileName ? "Replace" : "Browse"}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            className="sr-only"
                            onChange={(e) =>
                              handleStatutoryFilePick(type, e.target.files?.[0])
                            }
                          />
                        </label>

                        {d?.fileName && (
                          <div className="flex items-center justify-between text-[11px] text-[#687586]">
                            <span className="inline-flex items-center gap-1 text-[#147D78] font-medium">
                              <FileText className="h-3.5 w-3.5" />
                              Original {d.mimeType} preserved
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateStatutoryDraft(type, {
                                  fileName: undefined,
                                  fileSize: undefined,
                                  mimeType: undefined,
                                  fileKey: undefined,
                                  previewUrl: undefined,
                                })
                              }
                              className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Remove
                            </button>
                          </div>
                        )}

                        {d?.error && (
                          <p className="text-[11px] font-semibold text-red-600">
                            {d.error}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => setStep(2)}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous Step</span>
            </Button>
            <Button
              type="button"
              variant="gold"
              size="lg"
              onClick={handleStep3Continue}
            >
              <span>Review Application</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Submit */}
      {step === 4 && (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm sm:p-10 space-y-7">
          <div className="border-b border-[#E5E7EB] pb-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
              Step 4 of 4
            </span>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
              Application Review
            </h2>
            <p className="mt-1 text-sm text-[#687586]">
              Verify all details below before submitting and proceeding to the{" "}
              {hostelData.subscriptionTier === "ELITE_LIFETIME"
                ? `₹${ELITE_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")} Lifetime`
                : `₹${ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")} Annual`}{" "}
              demo membership fee.
            </p>
          </div>

          {/* Owner Summary */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                1. Owner Details
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(1)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[#687586]">Owner Name</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {ownerData.ownerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#687586]">Phone</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {ownerData.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#687586]">Email</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {ownerData.email}
                </dd>
              </div>
            </dl>
          </div>

          {/* Hostel Summary */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                2. Hostel Details
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(2)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[#687586]">Hostel Name</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.hostelName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#687586]">Bed Capacity</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.bedCapacity} beds
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#687586]">Area / Zone</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.area}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#687586]">Complete Address</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.address}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#687586]">PIN Code</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.pinCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#687586]">Subscription Plan</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.subscriptionTier === "ELITE_LIFETIME"
                    ? "Elite Lifetime Plan (₹20,000 Lifetime)"
                    : "Ordinary Year Plan (₹3,000 / year)"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Documents Summary */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                3. Uploaded Documents
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(3)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {(
                [
                  "passportPhoto",
                  "nameBoardPhoto",
                  "aadhaarCard",
                ] as DocumentKind[]
              ).map((kind) => {
                const doc = documents[kind];
                return (
                  <div
                    key={kind}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#101E32]">
                        {doc?.label ?? kind}
                      </p>
                      <p className="mt-0.5 truncate text-[#687586]">
                        {doc ? doc.fileName : "Not uploaded"}
                      </p>
                    </div>
                    <Badge variant="teal">Attached</Badge>
                  </div>
                );
              })}
            </div>

            {/* Optional Statutory Licenses Attached */}
            <div className="mt-4 border-t border-[#E5E7EB] pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101E32]">
                Statutory License Details (Optional)
              </p>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {getRequiredLicenseTypes(
                  hostelData.hostelCategory ?? "MENS"
                ).map((type) => {
                  const d = statutoryDrafts[type];
                  return (
                    <div
                      key={type}
                      className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#101E32]">
                          {LICENSE_LABELS[type]}
                        </p>
                        <p className="truncate text-[#687586]">
                          {d?.fileName
                            ? `${d.fileName}${d.licenseNumber ? ` • ${d.licenseNumber}` : ""}`
                            : "Can be uploaded later from dashboard"}
                        </p>
                      </div>
                      <Badge variant={d?.fileName ? "teal" : "muted"}>
                        {d?.fileName ? "Attached" : "Skipped"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Declaration */}
          <div className="rounded-2xl border border-[#D6A94F]/45 bg-[#D6A94F]/10 p-5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={declarationChecked}
                onChange={(e) => {
                  setDeclarationChecked(e.target.checked);
                  if (e.target.checked) setDeclarationError(null);
                }}
                className="mt-1 h-4 w-4 rounded border-[#101E32] accent-[#147D78]"
              />
              <span className="text-xs leading-relaxed text-[#172B43] sm:text-sm">
                I declare that the owner and hostel details provided above are
                accurate, and I agree to abide by the TNHOA Rules &amp;
                Regulations, statutory licensing requirements, and safety
                guidelines. I understand this portal runs in frontend demo mode.
              </span>
            </label>
            {declarationError && (
              <p className="mt-2 text-xs font-semibold text-red-600">
                {declarationError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => setStep(3)}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous Step</span>
            </Button>
            <Button
              type="button"
              variant="gold"
              size="lg"
              onClick={handleFinalSubmit}
            >
              <span>Submit Application &amp; Proceed to Payment</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

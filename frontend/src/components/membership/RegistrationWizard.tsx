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
  ShieldAlert,
  User,
} from "lucide-react";
import {
  hostelStepSchema,
  ownerStepSchema,
  type HostelStepInput,
  type OwnerStepInput,
} from "@/schemas/membership";
import type {
  AreaRecord,
  DistrictRecord,
  DocumentKind,
  SubscriptionTier,
  UploadedDocumentMeta,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { portalService } from "@/services/portal.service";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { authService, type AuthUser } from "@/services/auth.service";
import {
  paymentService,
  type MembershipPlanPricing,
} from "@/services/payment.service";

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
  const [otpSent, setOtpSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [verifiedUser, setVerifiedUser] = useState<AuthUser | null>(null);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [isSubmittingRegistration, setIsSubmittingRegistration] = useState(false);
  const [pricing, setPricing] = useState<MembershipPlanPricing | null>(null);
  const [registrationDistricts, setRegistrationDistricts] = useState<DistrictRecord[]>([]);
  const [registrationAreas, setRegistrationAreas] = useState<AreaRecord[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      portalService.listPublicDistricts(),
      portalService.listPublicAreas(),
    ]).then(([districts, areas]) => {
      if (!active) return;
      setRegistrationDistricts(districts);
      setRegistrationAreas(areas);
      setLocationsError(null);
    }).catch((error: unknown) => {
      if (!active) return;
      const message = error instanceof Error
        ? error.message
        : "Could not load district and area options.";
      setLocationsError(message);
      toast.error(message);
    }).finally(() => {
      if (active) setLocationsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void paymentService.getMembershipPlanPricing().then((result) => {
      if (active) setPricing(result);
    }).catch((error) => {
      toast.error(error instanceof Error ? error.message : "Could not load membership pricing.");
    });
    return () => {
      active = false;
    };
  }, []);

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
    district: "",
    area: "",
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

  const selectedDistrict = hostelForm.watch("district");
  const districtAreas = registrationAreas.filter(
    (area) => area.districtName.toLocaleLowerCase() === (selectedDistrict ?? "").toLocaleLowerCase()
  );
  const districtField = hostelForm.register("district");
  const areaField = hostelForm.register("area");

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

  const completeRegistration = async (user: AuthUser) => {
    setIsSubmittingRegistration(true);
    setRegistrationError(null);
    try {
      const selectedTier = hostelData.subscriptionTier ?? "ORDINARY_ANNUAL";
      const created = await submitRegistrationApplication(
        {
          ownerName: ownerData.ownerName,
          phone: ownerData.phone,
          email: ownerData.email,
          hostelName: hostelData.hostelName,
          hostelCategory: hostelData.hostelCategory ?? "MENS",
          bedCapacity: hostelData.bedCapacity,
          subscriptionTier: selectedTier,
          district: hostelData.district,
          area: hostelData.area,
          address: hostelData.address,
          pinCode: hostelData.pinCode,
        },
        user,
        documents
      );
      toast.success(`Application ${created.applicationRef} submitted.`);
      router.push("/membership/payment");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not submit your application.";
      setRegistrationError(message);
      toast.error(message);
    } finally {
      setIsSubmittingRegistration(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!declarationChecked) {
      setDeclarationError(
        "Please accept the declaration confirming your details and statutory compliance."
      );
      return;
    }
    setDeclarationError(null);

    if (verifiedUser) {
      await completeRegistration(verifiedUser);
      return;
    }

    setIsSubmittingRegistration(true);
    setRegistrationError(null);
    try {
      await authService.requestRegistrationOtp({
        email: ownerData.email,
        password: ownerData.password,
        ownerName: ownerData.ownerName,
        phone: ownerData.phone,
      });
      setOtpSent(true);
      toast.success("Verification code sent to your email.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not send verification code.";
      setRegistrationError(message);
      toast.error(message);
    } finally {
      setIsSubmittingRegistration(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(verificationCode)) {
      setRegistrationError("Enter the 6-digit verification code.");
      return;
    }
    setIsSubmittingRegistration(true);
    setRegistrationError(null);
    try {
      const user = await authService.verifyRegistrationOtp(
        ownerData.email,
        verificationCode
      );
      setVerifiedUser(user);
      await completeRegistration(user);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not verify the code.";
      setRegistrationError(message);
      toast.error(message);
    } finally {
      setIsSubmittingRegistration(false);
    }
  };

  const handleResendOtp = async () => {
    setIsSubmittingRegistration(true);
    setRegistrationError(null);
    try {
      await authService.resendRegistrationOtp(ownerData.email);
      toast.success("A new verification code was sent.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not resend the code.";
      setRegistrationError(message);
      toast.error(message);
    } finally {
      setIsSubmittingRegistration(false);
    }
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
              member portal password.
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
                    Annual Plan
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
              {hostelForm.formState.errors.hostelCategory && (
                <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                  {hostelForm.formState.errors.hostelCategory.message}
                </p>
              )}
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
                htmlFor="reg-district"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
              >
                District <span className="text-red-600">*</span>
              </label>
              <select
                id="reg-district"
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#172B43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] disabled:cursor-not-allowed disabled:bg-[#F4F2ED]"
                disabled={locationsLoading || registrationDistricts.length === 0}
                {...districtField}
                onChange={(event) => {
                  districtField.onChange(event);
                  hostelForm.setValue("area", "", { shouldDirty: true });
                  hostelForm.setValue("pinCode", "", { shouldDirty: true });
                }}
              >
                <option value="">
                  {locationsLoading
                    ? "Loading districts…"
                    : registrationDistricts.length === 0
                      ? "No active districts available"
                      : "Select a district"}
                </option>
                {registrationDistricts.map((district) => (
                  <option key={district.id} value={district.name}>
                    {district.name}
                  </option>
                ))}
              </select>
              {locationsError && (
                <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                  {locationsError}
                </p>
              )}
              {hostelForm.formState.errors.district && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {hostelForm.formState.errors.district.message}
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
                className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#172B43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] disabled:cursor-not-allowed disabled:bg-[#F4F2ED]"
                disabled={!selectedDistrict || locationsLoading || districtAreas.length === 0}
                {...areaField}
                onChange={(event) => {
                  areaField.onChange(event);
                  const selectedArea = districtAreas.find(
                    (area) => area.name === event.target.value,
                  );
                  hostelForm.setValue("pinCode", selectedArea?.pincode ?? "", {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
              >
                <option value="">
                  {!selectedDistrict
                    ? "Select a district first"
                    : districtAreas.length === 0
                      ? "No active areas in this district"
                      : "Select an area"}
                </option>
                {districtAreas.map((area) => (
                  <option key={area.id} value={area.name}>
                    {area.name}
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
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                {...hostelForm.register("pinCode")}
              />
              <p className="mt-1 text-xs text-[#687586]">
                Auto-filled from the selected area; you can edit it.
              </p>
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
                      ₹3,000 / year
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
              Upload required owner and hostel verification documents for review.
              review.
            </p>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#147D78]/30 bg-[#147D78]/8 p-4 text-xs text-[#172B43]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p>
              <strong className="text-[#101E32]">Document Verification:</strong>{" "}
              Required documents are securely uploaded to TNHOA for association
              review. Accepted formats are PDF, JPG, and PNG.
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

          <div className="mt-8 rounded-2xl border border-[#D6A94F]/35 bg-[#D6A94F]/8 p-4 text-sm text-[#172B43]">
            Statutory hostel licenses can be submitted after your membership is
            approved, when the backend has created your hostel record.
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
                ? pricing ? `₹${pricing.eliteLifetimeFee.toLocaleString("en-IN")} Lifetime` : "Loading lifetime fee"
                : pricing ? `₹${pricing.ordinaryAnnualFee.toLocaleString("en-IN")} Annual` : "Loading annual fee"}{" "}
              membership fee.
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
                <dt className="text-xs text-[#687586]">District</dt>
                <dd className="mt-0.5 font-semibold text-[#101E32]">
                  {hostelData.district}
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

            <div className="mt-4 border-t border-[#E5E7EB] pt-4">
              <p className="text-xs text-[#687586]">
                Statutory licenses are not part of this application. You can
                submit them after membership approval.
              </p>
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
                guidelines and that my application will be reviewed by TNHOA.
              </span>
            </label>
            {declarationError && (
              <p className="mt-2 text-xs font-semibold text-red-600">
                {declarationError}
              </p>
            )}
          </div>

          {otpSent && !verifiedUser && (
            <div className="rounded-2xl border border-[#147D78]/35 bg-[#147D78]/5 p-5">
              <h3 className="font-heading text-lg font-extrabold text-[#101E32]">
                Verify your email address
              </h3>
              <p className="mt-1 text-sm text-[#687586]">
                Enter the 6-digit code sent to {ownerData.email}.
              </p>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-[220px] flex-1">
                  <label
                    htmlFor="registration-otp"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                  >
                    Email verification code
                  </label>
                  <Input
                    id="registration-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(event) =>
                      setVerificationCode(event.target.value.replace(/\D/g, ""))
                    }
                    placeholder="6-digit code"
                  />
                </div>
                <Button
                  type="button"
                  variant="teal"
                  size="lg"
                  disabled={isSubmittingRegistration}
                  onClick={handleVerifyOtp}
                >
                  {isSubmittingRegistration ? "Verifying..." : "Verify and Submit"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmittingRegistration}
                  onClick={handleResendOtp}
                >
                  Resend code
                </Button>
              </div>
            </div>
          )}

          {registrationError && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {registrationError}
            </p>
          )}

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
            {(!otpSent || verifiedUser) && (
              <Button
                type="button"
                variant="gold"
                size="lg"
                disabled={isSubmittingRegistration}
                onClick={handleFinalSubmit}
              >
                <span>
                  {isSubmittingRegistration
                    ? "Submitting..."
                    : verifiedUser
                      ? "Retry application setup"
                      : "Send verification code"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { tnHostelAreas } from "@/data/portalMockData";
import type { DocumentKind, UploadedDocumentMeta } from "@/types/portal";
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
  const { submitRegistrationApplication } = usePortal();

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

  const [hostelData, setHostelData] = useState<HostelStepInput>({
    hostelName: "",
    bedCapacity: 50,
    area: tnHostelAreas[0],
    address: "",
    pinCode: "",
  });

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
    if (documents.hostelLicence && !documents.hostelLicence.expiryDate) {
      errors.hostelLicence =
        "Please select the hostel licence renewal / expiry date.";
    }

    setDocErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error(
        errors.hostelLicence ||
          "Please upload all 3 required documents to continue."
      );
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

    const created = submitRegistrationApplication(
      {
        ownerName: ownerData.ownerName,
        phone: ownerData.phone,
        email: ownerData.email,
        hostelName: hostelData.hostelName,
        bedCapacity: hostelData.bedCapacity,
        area: hostelData.area,
        address: hostelData.address,
        pinCode: hostelData.pinCode,
      },
      ownerData.password,
      documents
    );

    toast.success(
      `Application ${created.applicationRef} prepared. Proceed to ₹3,000 demo fee.`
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
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => setStep(1)}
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

            <div className="space-y-3">
              <DocumentDropzone
                kind="hostelLicence"
                label="Hostel Licence"
                helperText="Single Window / Municipal hostel licence if already issued (can also be added/edited later)"
                acceptPdf
                value={documents.hostelLicence}
                error={docErrors.hostelLicence}
                onChange={(doc) => {
                  setDocuments((prev) => ({ ...prev, hostelLicence: doc }));
                  setDocErrors((prev) => ({ ...prev, hostelLicence: undefined }));
                }}
              />
              {documents.hostelLicence && (
                <div className="rounded-2xl border border-[#147D78]/35 bg-[#F4F2ED]/70 p-4">
                  <label
                    htmlFor="reg-licence-expiry"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                  >
                    Hostel Licence Renewal / Expiry Date *
                  </label>
                  <Input
                    id="reg-licence-expiry"
                    type="date"
                    value={documents.hostelLicence.expiryDate ?? ""}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setDocuments((prev) => ({
                        ...prev,
                        hostelLicence: prev.hostelLicence
                          ? { ...prev.hostelLicence, expiryDate: nextDate }
                          : undefined,
                      }));
                      setDocErrors((prev) => ({
                        ...prev,
                        hostelLicence: undefined,
                      }));
                    }}
                  />
                  <p className="mt-1 text-[11px] text-[#687586]">
                    When this licence reaches its expiry date, notifications will
                    alert you, your Area Executive, and Super Admin.
                  </p>
                </div>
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
              Verify all details below before submitting and proceeding to the
              ₹3,000 demo membership fee.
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
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                [
                  "passportPhoto",
                  "nameBoardPhoto",
                  "aadhaarCard",
                  "hostelLicence",
                ] as DocumentKind[]
              ).map((kind) => {
                const doc = documents[kind];
                return (
                  <div
                    key={kind}
                    className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#101E32]">
                        {doc?.label ??
                          (kind === "hostelLicence"
                            ? "Hostel Licence (Optional)"
                            : kind)}
                      </p>
                      <p className="mt-0.5 text-[#687586]">
                        {doc ? doc.fileName : "Not uploaded"}
                        {doc?.expiryDate ? ` • Renew/Expiry: ${doc.expiryDate}` : ""}
                      </p>
                    </div>
                    <Badge variant={doc ? "teal" : "muted"}>
                      {doc ? "Attached" : "Optional"}
                    </Badge>
                  </div>
                );
              })}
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

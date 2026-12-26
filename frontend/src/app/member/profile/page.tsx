"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2, Save } from "lucide-react";
import {
  memberProfileSchema,
  type MemberProfileInput,
} from "@/schemas/membership";
import type { DocumentKind, UploadedDocumentMeta } from "@/types/portal";
import { inferHostelCategory } from "@/lib/licenseHelpers";
import { isMemberApproved } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { MemberLicenseSection } from "@/components/licenses/MemberLicenseSection";
import { ProfileImageEditor } from "@/components/portal/ProfileImageEditor";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { authService, type AuthUser } from "@/services/auth.service";
import { adminProfileService } from "@/services/admin-profile.service";
import { apiUrl } from "@/services/api-client";

export default function MemberProfilePage() {
  const {
    activeMember,
    areas,
    refreshCurrentSession,
    updateActiveMemberProfile,
    getDocumentMetaWithMemoryPreview,
  } = usePortal();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [profilePhotoBusy, setProfilePhotoBusy] = useState(false);

  const [passportDoc, setPassportDoc] = useState<
    UploadedDocumentMeta | undefined
  >(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<MemberProfileInput>({
    resolver: zodResolver(memberProfileSchema),
    defaultValues: {
      ownerName: activeMember?.ownerName ?? "",
      phone: activeMember?.phone ?? "",
      email: activeMember?.email ?? "",
      hostelName: activeMember?.hostelName ?? "",
      hostelCategory: activeMember
        ? inferHostelCategory(activeMember)
        : "MENS",
      bedCapacity: activeMember?.bedCapacity ?? 50,
      area: activeMember?.area ?? "",
      address: activeMember?.address ?? "",
      pinCode: activeMember?.pinCode ?? "",
    },
  });

  useEffect(() => {
    let active = true;
    authService.currentProfile()
      .then((currentProfile) => {
        if (active) setProfile(currentProfile);
      })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "Could not load your profile image.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeMember) return;
    reset({
      ownerName: activeMember.ownerName,
      phone: activeMember.phone,
      email: activeMember.email,
      hostelName: activeMember.hostelName,
      hostelCategory: inferHostelCategory(activeMember),
      bedCapacity: activeMember.bedCapacity,
      area: activeMember.area,
      address: activeMember.address,
      pinCode: activeMember.pinCode,
    });
    const docs = getDocumentMetaWithMemoryPreview(activeMember);
    Promise.resolve().then(() => setPassportDoc(docs.passportPhoto));
  }, [activeMember, reset, getDocumentMetaWithMemoryPreview]);

  const docsWithPreviews = activeMember
    ? getDocumentMetaWithMemoryPreview(activeMember)
    : {};

  const onSubmit = async (values: MemberProfileInput) => {
    try {
      await updateActiveMemberProfile(values, passportDoc);
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update profile."
      );
    }
  };

  const uploadProfilePhoto = async (file: File) => {
    setProfilePhotoBusy(true);
    try {
      const updatedProfile = await adminProfileService.uploadProfilePhoto(file);
      setProfile(updatedProfile);
      await refreshCurrentSession();
      toast.success("Profile image updated.");
    } finally {
      setProfilePhotoBusy(false);
    }
  };

  const removeProfilePhoto = async () => {
    setProfilePhotoBusy(true);
    try {
      const updatedProfile = await adminProfileService.removeProfilePhoto();
      setProfile(updatedProfile);
      await refreshCurrentSession();
      toast.success("Profile image removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove profile image.");
    } finally {
      setProfilePhotoBusy(false);
    }
  };

  return (
    <MemberShell
      title="My Profile & Primary Hostel Details"
      subtitle="Edit owner details, hostel information, or update your passport photo."
    >
      {activeMember && (
        <div className="min-w-0 space-y-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8 space-y-6"
          >
            <ProfileImageEditor
              name={activeMember.ownerName}
              photo={
                profile?.profilePhotoUrl
                  ? apiUrl(profile.profilePhotoUrl)
                  : activeMember.profilePhotoUrl
              }
              disabled={profilePhotoBusy}
              onUpload={uploadProfilePhoto}
              onRemove={profile?.profilePhotoUrl ? removeProfilePhoto : undefined}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Owner &amp; Hostel Profile
                </h2>
                <p className="text-xs text-[#687586]">
                  Changes are saved to your TNHOA account.
                </p>
              </div>
              {isDirty && <Badge variant="gold">Unsaved Edits</Badge>}
            </div>

            <div className="rounded-2xl bg-[#F4F2ED]/60 p-4">
              <p className="text-xs font-bold uppercase text-[#687586]">Registration Date</p>
              <p className="mt-1 text-sm font-semibold text-[#101E32]">
                {profile?.createdAt?.slice(0, 10) ?? "Unavailable"}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prof-owner-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Owner Name
                </label>
                <Input id="prof-owner-name" {...register("ownerName")} />
                {errors.ownerName && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.ownerName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prof-phone"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Phone Number
                </label>
                <Input id="prof-phone" {...register("phone")} />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prof-email"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Email Address
                </label>
                <Input id="prof-email" type="email" {...register("email")} />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prof-hostel-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Primary Hostel Name
                </label>
                <Input id="prof-hostel-name" {...register("hostelName")} />
                {errors.hostelName && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.hostelName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prof-hostel-category"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Hostel Category *
                </label>
                <select
                  id="prof-hostel-category"
                  className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#172B43]"
                  {...register("hostelCategory")}
                >
                  <option value="MENS">Men&apos;s Hostel (4 Licenses)</option>
                  <option value="WOMENS">
                    Women&apos;s Hostel (5 Licenses incl. Single Window)
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="prof-bed-capacity"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Bed Capacity
                </label>
                <Input
                  id="prof-bed-capacity"
                  type="number"
                  {...register("bedCapacity", { valueAsNumber: true })}
                />
                {errors.bedCapacity && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.bedCapacity.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prof-area"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Registered Area / Zone
                </label>
                {activeMember && isMemberApproved(activeMember) ? (
                  <>
                    <Input
                      id="prof-area"
                      value={activeMember.area}
                      readOnly
                      disabled
                      className="bg-[#F4F2ED] font-semibold text-[#101E32]"
                    />
                    <input type="hidden" {...register("area")} />
                    <p className="mt-1 text-[11px] text-[#687586]">
                      Registered area is locked once approved; branch hostels
                      must stay within this area.
                    </p>
                  </>
                ) : (
                  <select
                    id="prof-area"
                    className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm text-[#172B43]"
                    {...register("area")}
                  >
                    {areas.map((area) => (
                      <option key={area.id} value={area.name}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                )}
                {errors.area && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.area.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="prof-address"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  Complete Address
                </label>
                <Textarea id="prof-address" {...register("address")} />
                {errors.address && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.address.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prof-pin"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
                >
                  PIN Code
                </label>
                <Input id="prof-pin" maxLength={6} {...register("pinCode")} />
                {errors.pinCode && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.pinCode.message}
                  </p>
                )}
              </div>
            </div>

            <DocumentDropzone
              kind="passportPhoto"
              label="Owner Passport Photo"
              helperText="Replace or upload passport photo (held in temporary memory only)"
              required
              value={passportDoc}
              onChange={setPassportDoc}
            />

            <div className="flex justify-stretch border-t border-[#E5E7EB] pt-5 sm:justify-end">
              <Button type="submit" variant="gold" size="lg" className="w-full sm:w-auto">
                <Save className="h-4 w-4" />
                <span>Save Profile Changes</span>
              </Button>
            </div>
          </form>

          {/* Statutory License Details & Renewal Section */}
          <MemberLicenseSection member={activeMember} />

          {/* Uploaded Document Information */}
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Submitted Verification Documents
            </h2>
            <p className="mt-1 text-xs text-[#687586]">
              Sensitive document contents are never persisted to browser storage.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {(
                [
                  "passportPhoto",
                  "nameBoardPhoto",
                  "aadhaarCard",
                ] as DocumentKind[]
              ).map((kind) => {
                const doc = docsWithPreviews[kind];
                return (
                  <div
                    key={kind}
                    className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-[#101E32]">
                        {doc?.label ?? kind}
                      </p>
                      <p className="mt-0.5 truncate text-[#687586]">
                        {doc ? doc.fileName : "Not uploaded"}
                      </p>
                    </div>
                    {doc ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#147D78]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Recorded</span>
                      </span>
                    ) : (
                      <Badge variant="muted">Required</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </MemberShell>
  );
}

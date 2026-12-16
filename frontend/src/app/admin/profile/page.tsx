"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Camera, MapPin, MailCheck, Save, Shield, Trash2, UserRound } from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminProfileAvatar } from "@/components/admin/AdminProfileAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService, type AuthUser } from "@/services/auth.service";
import { adminProfileService } from "@/services/admin-profile.service";
import { apiUrl } from "@/services/api-client";

export default function SuperAdminProfilePage() {
  const { activeAdmin, updateAdminProfile, refreshCurrentSession } = usePortal();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [emailToChange, setEmailToChange] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpBusy, setEmailOtpBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>();
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  useEffect(() => {
    let active = true;
    authService.currentProfile()
      .then((currentProfile) => {
        if (!active) return;
        setProfile(currentProfile);
        setOwnerName(currentProfile.ownerName);
        setPhone(currentProfile.phone ?? "");
      })
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "Could not load your profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = ownerName.trim();
    const trimmedPhone = phone.trim();
    if (trimmedName.length < 2) {
      toast.error("Name must contain at least 2 characters.");
      return;
    }
    if (!/^[+\d\s()-]{10,16}$/.test(trimmedPhone)) {
      toast.error("Enter a valid phone number.");
      return;
    }

    setSaving(true);
    try {
      const updatedProfile = await updateAdminProfile({
        ownerName: trimmedName,
        phone: trimmedPhone,
      });
      setProfile(updatedProfile);
      setOwnerName(updatedProfile.ownerName);
      setPhone(updatedProfile.phone ?? "");
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const requestEmailOtp = async () => {
    const email = emailToChange.trim();
    if (!email || email.toLowerCase() === profile?.email.toLowerCase()) {
      toast.error("Enter a different email address.");
      return;
    }
    setEmailOtpBusy(true);
    try {
      const result = await authService.requestEmailChangeOtp(email);
      setEmailToChange(result.email);
      setEmailOtpSent(true);
      setEmailOtp("");
      toast.success("Verification code sent to your new email.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send verification code.");
    } finally {
      setEmailOtpBusy(false);
    }
  };

  const verifyEmailOtp = async () => {
    setEmailOtpBusy(true);
    try {
      const updatedProfile = await authService.verifyEmailChangeOtp(emailToChange, emailOtp);
      setProfile(updatedProfile);
      setEmailOtpSent(false);
      setEmailToChange("");
      setEmailOtp("");
      await refreshCurrentSession();
      toast.success("Email address verified and updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not verify the email address.");
    } finally {
      setEmailOtpBusy(false);
    }
  };

  const uploadPhoto = async (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Choose a JPEG or PNG image.");
      return;
    }
    setPhotoBusy(true);
    setPhotoPreview(URL.createObjectURL(file));
    try {
      const updatedProfile = await adminProfileService.uploadProfilePhoto(file);
      setProfile(updatedProfile);
      await refreshCurrentSession();
      setPhotoPreview(undefined);
      toast.success("Profile image updated.");
    } catch (error) {
      setPhotoPreview(undefined);
      toast.error(error instanceof Error ? error.message : "Could not upload profile image.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    try {
      const updatedProfile = await adminProfileService.removeProfilePhoto();
      setProfile(updatedProfile);
      await refreshCurrentSession();
      setPhotoPreview(undefined);
      toast.success("Profile image removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove profile image.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const scope = profile?.scope ?? activeAdmin?.scope;
  const scopeAreas = scope?.areas ?? [];
  const photoSrc = photoPreview ??
    (profile?.profilePhotoUrl ? apiUrl(profile.profilePhotoUrl) : activeAdmin?.photo);

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN", "AREA_ADMIN"]}
      title={activeAdmin?.role === "SUPER_ADMIN" ? "My Super Admin Profile" : "My Admin Profile"}
      subtitle="View and update your account details and assigned access scope."
    >
      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <form
          onSubmit={saveProfile}
          className="min-w-0 space-y-6 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8"
        >
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4">
            <AdminProfileAvatar
              name={profile?.ownerName ?? activeAdmin?.name ?? "Admin"}
              photo={photoSrc}
              className="h-20 w-20 border-2 border-white text-2xl shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-extrabold text-[#101E32]">
                Profile Image
              </h2>
              <p className="mt-1 text-xs text-[#687586]">JPEG or PNG, up to 10 MB.</p>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  void uploadPhoto(file);
                }}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={photoBusy || loading}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Camera className="h-3.5 w-3.5" />
                  {photoBusy ? "Saving..." : photoSrc ? "Change image" : "Upload image"}
                </Button>
                {profile?.profilePhotoUrl && !photoPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    disabled={photoBusy}
                    onClick={() => void removePhoto()}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-3 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
              <UserRound className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Account Details
              </h2>
              <p className="text-xs text-[#687586]">
                Update the name and phone number associated with your account.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="admin-profile-name" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Full Name
              </label>
              <Input
                id="admin-profile-name"
                required
                minLength={2}
                maxLength={120}
                value={ownerName}
                onChange={(event) => setOwnerName(event.target.value)}
                disabled={loading || saving}
              />
            </div>
            <div>
              <label htmlFor="admin-profile-email" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Email
              </label>
              <Input
                id="admin-profile-email"
                type="email"
                value={profile?.email ?? activeAdmin?.email ?? ""}
                readOnly
                disabled={loading}
              />
              <p className="mt-1 text-[11px] text-[#687586]">
                Your current email stays active until the new address is verified.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/45 p-4">
              <label htmlFor="admin-profile-new-email" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Change Email
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="admin-profile-new-email"
                  type="email"
                  value={emailToChange}
                  onChange={(event) => setEmailToChange(event.target.value)}
                  disabled={emailOtpBusy || loading}
                  placeholder="New email address"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={emailOtpBusy || loading || !emailToChange.trim()}
                  onClick={() => void requestEmailOtp()}
                >
                  <MailCheck className="h-4 w-4" />
                  {emailOtpBusy ? "Sending..." : emailOtpSent ? "Resend code" : "Send OTP"}
                </Button>
              </div>
              {emailOtpSent && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Input
                    aria-label="Email verification code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={emailOtp}
                    onChange={(event) => setEmailOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    disabled={emailOtpBusy}
                    placeholder="6-digit verification code"
                  />
                  <Button
                    type="button"
                    disabled={emailOtpBusy || emailOtp.length !== 6}
                    onClick={() => void verifyEmailOtp()}
                  >
                    {emailOtpBusy ? "Verifying..." : "Verify email"}
                  </Button>
                </div>
              )}
            </div>
            <div>
              <label htmlFor="admin-profile-phone" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Phone
              </label>
              <Input
                id="admin-profile-phone"
                type="tel"
                required
                minLength={10}
                maxLength={16}
                pattern="[+0-9 ()-]{10,16}"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                disabled={loading || saving}
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#E5E7EB] pt-4">
            <Button type="submit" disabled={loading || saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>

        <section className="min-w-0 space-y-5 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8">
          <div className="flex min-w-0 items-center gap-3 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#147D78]/10 text-[#147D78]">
              <Shield className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Access Scope
              </h2>
              <p className="text-xs text-[#687586]">
                Effective permissions for this account.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F4F2ED]/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#687586]">
              <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
              {activeAdmin?.role === "AREA_ADMIN" ? "Assigned Areas" : "Accessible Areas"}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="goldSolid">
                {scope?.type === "STATEWIDE" ? "STATEWIDE" : scope?.type ?? "LOADING"}
              </Badge>
              {scope?.type === "STATEWIDE" && (
                <span className="text-xs font-semibold text-[#172B43]">
                  {scopeAreas.length} {activeAdmin?.role === "AREA_ADMIN" ? "assigned" : "active"} areas
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-[#687586]">Loading active areas...</p>
          ) : scopeAreas.length ? (
            <div className="flex max-h-80 flex-wrap content-start gap-2 overflow-y-auto rounded-2xl border border-[#E5E7EB] p-4">
              {scopeAreas.map((area) => (
                <Badge key={area} variant="muted">{area}</Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#687586]">No active areas are configured.</p>
          )}
        </section>
      </div>
    </AdminShell>
  );
}

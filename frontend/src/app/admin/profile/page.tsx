"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { MapPin, Save, Shield, UserRound } from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService, type AuthUser } from "@/services/auth.service";

export default function SuperAdminProfilePage() {
  const { activeAdmin, updateAdminProfile } = usePortal();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  const scope = profile?.scope ?? activeAdmin?.scope;
  const scopeAreas = scope?.areas ?? [];

  return (
    <AdminShell
      requiredRole="SUPER_ADMIN"
      title="My Super Admin Profile"
      subtitle="View and update your account details and statewide access."
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <form
          onSubmit={saveProfile}
          className="space-y-6 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8"
        >
          <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
              <UserRound className="h-5 w-5" />
            </span>
            <div>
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
                Email changes require a separate verification flow.
              </p>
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

        <section className="space-y-5 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#147D78]/10 text-[#147D78]">
              <Shield className="h-5 w-5" />
            </span>
            <div>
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
              Statewide Areas
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="goldSolid">
                {scope?.type === "STATEWIDE" ? "STATEWIDE" : scope?.type ?? "LOADING"}
              </Badge>
              {scope?.type === "STATEWIDE" && (
                <span className="text-xs font-semibold text-[#172B43]">
                  {scopeAreas.length} active areas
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

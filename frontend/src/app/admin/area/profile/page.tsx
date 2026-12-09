"use client";

import { Mail, MapPin, Phone, Shield, UserCheck } from "lucide-react";
import { filterMembersByArea } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";

export default function AreaAdminProfilePage() {
  const { activeAdmin, members, meetings } = usePortal();

  const areaMemberCount = activeAdmin
    ? filterMembersByArea(members, activeAdmin.assignedArea).length
    : 0;
  const areaMeetingCount = activeAdmin
    ? meetings.filter((m) => m.area === activeAdmin.assignedArea).length
    : 0;

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title="Area Executive Admin Profile"
      subtitle="Your assigned area scope, contact information, and permitted operations."
    >
      {activeAdmin && (
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center gap-5 border-b border-[#E5E7EB] pb-6">
            <div className="relative h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#D6A94F] bg-[#F4F2ED]">
              <SafeImage
                src={activeAdmin.photo || "/images/img5.png"}
                alt={activeAdmin.name}
                fill
                sizes="80px"
                className="object-cover object-top"
              />
            </div>
            <div>
              <Badge variant="teal">AREA EXECUTIVE ADMIN</Badge>
              <h2 className="mt-2 font-heading text-2xl font-extrabold text-[#101E32]">
                {activeAdmin.name}
              </h2>
              <p className="text-sm font-medium text-[#687586]">
                {activeAdmin.title}
              </p>
            </div>
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-2xl bg-[#F4F2ED]/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase text-[#687586]">
                <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                <span>Assigned District &amp; Area</span>
              </dt>
              <dd className="mt-1 font-bold text-[#101E32]">
                {activeAdmin.assignedDistrict ?? "Tamil Nadu"} —{" "}
                {activeAdmin.assignedArea}
              </dd>
            </div>

            <div className="rounded-2xl bg-[#F4F2ED]/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase text-[#687586]">
                <Mail className="h-3.5 w-3.5 text-[#147D78]" />
                <span>Official Email</span>
              </dt>
              <dd className="mt-1 font-bold text-[#101E32]">
                {activeAdmin.email}
              </dd>
            </div>

            <div className="rounded-2xl bg-[#F4F2ED]/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase text-[#687586]">
                <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                <span>Phone Number</span>
              </dt>
              <dd className="mt-1 font-bold text-[#101E32]">
                {activeAdmin.phone ?? "+91 98405 11900"}
              </dd>
            </div>

            <div className="rounded-2xl bg-[#F4F2ED]/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase text-[#687586]">
                <UserCheck className="h-3.5 w-3.5 text-[#147D78]" />
                <span>Area Activity Summary</span>
              </dt>
              <dd className="mt-1 font-bold text-[#101E32]">
                {areaMemberCount} Area Members • {areaMeetingCount} Meetings
              </dd>
            </div>
          </dl>

          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/40 p-5 text-xs text-[#687586] space-y-1.5">
            <p className="flex items-center gap-2 font-bold text-[#101E32]">
              <Shield className="h-4 w-4 text-[#147D78]" />
              <span>Role Permissions</span>
            </p>
            <p>• Permitted: View area members (read-only), arrange/edit/cancel area meetings, view area notifications.</p>
            <p>• Restricted: Cannot view other areas&apos; members, approve/reject/suspend members, or access Super Admin configuration.</p>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

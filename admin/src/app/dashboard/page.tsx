"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  MapPin,
  User,
  UserCog,
  Users,
} from "lucide-react";
import { computeMemberLicenseStats } from "@/lib/licenseHelpers";
import {
  getScopedAdminNotifications,
  isMemberApproved,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminReadOnlyDashboard } from "@/components/admin/AdminReadOnlyDashboard";
import { DigitalIdCard } from "@/components/portal/DigitalIdCard";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { Button } from "@/components/ui/button";

export default function SuperAdminDashboardPage() {
  const {
    activeAdmin,
    members,
    districts,
    areas,
    areaAdmins,
    meetings,
    notifications,
  } = usePortal();

  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";
  const pendingMembers = members.filter(
    (m) => m.applicationStatus === "PENDING_APPROVAL"
  );
  const approvedMembers = members.filter(isMemberApproved);
  const upcomingMeetings = meetings.filter((m) => m.status === "Upcoming");
  const licenseStats = computeMemberLicenseStats(members);
  const recentActivity = getScopedAdminNotifications(notifications, activeAdmin)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 5);

  if (isReadOnlyAdmin) {
    return <AdminReadOnlyDashboard />;
  }

  return (
    <AdminShell
      requiredRole="SUPER_ADMIN"
      title="Super Admin (Treasurer) — Statewide Overview"
      subtitle="Monitor membership records, districts, areas, Area Executive Admins, digital ID cards, and statewide meetings."
    >
      <div className="space-y-6">
        {/* Live Statistics Grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Total Members</span>
              <Users className="h-4 w-4 text-[#147D78]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {members.length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">
              {approvedMembers.length} approved • {pendingMembers.length} pending
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Pending Approvals</span>
              <Clock className="h-4 w-4 text-[#D6A94F]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {pendingMembers.length}
            </p>
            <Link
              href="/approvals"
              className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline"
            >
              <span>Review queue</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Districts &amp; Areas</span>
              <MapPin className="h-4 w-4 text-[#147D78]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {districts.length} / {areas.length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">
              {areaAdmins.filter((a) => a.active).length} active Area Admins
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Upcoming Meetings</span>
              <Calendar className="h-4 w-4 text-[#147D78]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {upcomingMeetings.length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">
              {notifications.length} notifications sent
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Recent Association Activity
              </h2>
              <p className="text-xs text-[#687586]">
                Latest statewide notifications and management updates.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/notifications">View notifications</Link>
            </Button>
          </div>
          {recentActivity.length ? (
            <div className="mt-3 divide-y divide-[#E5E7EB]">
              {recentActivity.map((item) => (
                <article key={item.id} className="flex flex-wrap justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-bold text-[#101E32]">{item.title}</p>
                    <p className="mt-1 text-xs text-[#687586]">{item.message}</p>
                  </div>
                  <time className="text-[11px] text-[#687586]">{item.notificationDate}</time>
                </article>
              ))}
            </div>
          ) : (
            <p className="py-7 text-center text-sm text-[#687586]">No recent association activity.</p>
          )}
        </div>

        {/* Pending Approvals Quick Queue */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Pending Membership Applications ({pendingMembers.length})
              </h2>
              <p className="text-xs text-[#687586]">
                Review applications, generate TNHOA membership IDs, and unlock
                area certificates &amp; common Digital ID Cards.
              </p>
            </div>
            <Button asChild variant="gold" size="sm">
              <Link href="/approvals">
                <span>Open Approvals Console</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {pendingMembers.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#687586]">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-[#147D78]" />
              All applications have been reviewed.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {pendingMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                      <MemberProfilePhoto
                        member={member}
                        alt={member.ownerName}
                        fill
                        sizes="48px"
                        className="object-cover object-top"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-sm font-extrabold text-[#101E32]">
                          {member.ownerName}
                        </span>
                        <MembershipStatusBadge status={member.membershipStatus} />
                      </div>
                      <p className="mt-0.5 text-xs text-[#687586]">
                        {member.hostelName} • {member.district} ({member.area}) •
                        ID: {member.applicationRef}
                      </p>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/approvals">
                      {isReadOnlyAdmin ? "View Details" : "Review Application"}
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Module Shortcuts */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Statewide Statutory License Compliance
              </h2>
              <p className="text-xs text-[#687586]">
                Total Licenses: {licenseStats.totalLicenses} • First-time
                approvals by Super Admin • Renewals by Area Executive
              </p>
            </div>
            <Button asChild variant="teal" size="sm">
              <Link href="/licenses">
                <FileSpreadsheet className="h-4 w-4" />
                <span>Open License Management</span>
              </Link>
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                Approved
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#147D78]">
                {licenseStats.approvedLicenses}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                1st-Time Pending
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
                {licenseStats.pendingFirstTimeApprovals}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                Renewal Pending
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-indigo-800">
                {licenseStats.pendingRenewalApprovals}
              </p>
            </div>
            <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase text-orange-800">
                Expiring &le; 30d
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-orange-700">
                {licenseStats.expiringWithin30Days}
              </p>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase text-red-700">
                Expired
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-red-700">
                {licenseStats.expiredLicenses}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                Not Uploaded
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#687586]">
                {licenseStats.notUploadedLicenses}
              </p>
            </div>
          </div>

          {/* District Breakdown */}
          <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
            {licenseStats.byDistrict.map((d) => (
              <div
                key={d.district}
                className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-heading font-extrabold text-[#101E32]">
                    {d.district}
                  </p>
                  <p className="text-[11px] text-[#687586]">
                    {d.members} members • Pending: {d.pending}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  {d.expired > 0 && (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">
                      {d.expired} Exp
                    </span>
                  )}
                  {d.expiringSoon > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-2 py-0.5 text-orange-700">
                      <AlertTriangle className="h-3 w-3" />
                      {d.expiringSoon} Soon
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/hostels"
            className="group rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:border-[#147D78]/40 hover:shadow-md"
          >
            <Building2 className="h-6 w-6 text-[#147D78]" />
            <h3 className="mt-3 font-heading text-base font-extrabold text-[#101E32]">
              Hostels Directory
            </h3>
            <p className="mt-1 text-xs text-[#687586]">
              View registered hostel details, logos, and photo galleries statewide.
            </p>
          </Link>

          <Link
            href="/areas"
            className="group rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:border-[#147D78]/40 hover:shadow-md"
          >
            <MapPin className="h-6 w-6 text-[#147D78]" />
            <h3 className="mt-3 font-heading text-base font-extrabold text-[#101E32]">
              District &amp; Area Management
            </h3>
            <p className="mt-1 text-xs text-[#687586]">
              Add districts, manage areas, and inspect area-wise member counts.
            </p>
          </Link>

          <Link
            href="/executives"
            className="group rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:border-[#147D78]/40 hover:shadow-md"
          >
            <UserCog className="h-6 w-6 text-[#147D78]" />
            <h3 className="mt-3 font-heading text-base font-extrabold text-[#101E32]">
              Area Executive Admins
            </h3>
            <p className="mt-1 text-xs text-[#687586]">
              Assign, reassign, or remove area executives across Tamil Nadu.
            </p>
          </Link>

          <Link
            href="/certificates"
            className="group rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:border-[#147D78]/40 hover:shadow-md"
          >
            <Award className="h-6 w-6 text-[#D6A94F]" />
            <h3 className="mt-3 font-heading text-base font-extrabold text-[#101E32]">
              Certificates &amp; ID Cards
            </h3>
            <p className="mt-1 text-xs text-[#687586]">
              Preview and download Official Admin ID Cards plus area certificates
              &amp; common ID cards for {approvedMembers.length} approved members.
            </p>
          </Link>

          {activeAdmin?.role === "SUPER_ADMIN" && (
            <Link
              href="/profile"
              className="group rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:border-[#147D78]/40 hover:shadow-md"
            >
              <User className="h-6 w-6 text-[#147D78]" />
              <h3 className="mt-3 font-heading text-base font-extrabold text-[#101E32]">
                My Profile &amp; Scope
              </h3>
              <p className="mt-1 text-xs text-[#687586]">
                View or update your contact details and statewide access.
              </p>
            </Link>
          )}
        </div>

        {/* Active Administrator Personal ID Card */}
        {activeAdmin && (
          <div className="rounded-3xl border border-[#D6A94F]/35 bg-white p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Your Official TNHOA ID Card
                </h2>
                <p className="text-xs text-[#687586]">
                  Official designation card ({activeAdmin.designation || activeAdmin.title})
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/certificates">View All Official ID Cards</Link>
              </Button>
            </div>
            <DigitalIdCard admin={activeAdmin} />
          </div>
        )}

        {!isReadOnlyAdmin && (
          <div className="flex justify-end">
          </div>
        )}
      </div>
    </AdminShell>
  );
}

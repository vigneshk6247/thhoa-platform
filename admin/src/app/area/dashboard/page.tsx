"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  computeLicenseEffectiveStatus,
  computeMemberLicenseStats,
  getDaysRemaining,
  getRequiredLicenseTypes,
  inferHostelCategory,
  LICENSE_LABELS,
} from "@/lib/licenseHelpers";
import {
  filterMembersByAreas,
  formatAdminAssignedAreas,
  formatDisplayDate,
  getAdminAssignedAreas,
  getMemberAllHostels,
  getScopedAdminNotifications,
  isAreaCoveredByAdmin,
  isMemberApproved,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AreaAdminDashboardPage() {
  const { activeAdmin, areaAdmins, members, hostels, meetings, notifications } = usePortal();
  const assignedAreas = getAdminAssignedAreas(activeAdmin);
  const assignedArea = formatAdminAssignedAreas(activeAdmin) || "Unassigned";
  const linkedMember = resolveLinkedMemberForAdmin(
    activeAdmin,
    areaAdmins,
    members
  );
  const adminOwnedHostels = linkedMember
    ? getMemberAllHostels(linkedMember, hostels)
    : hostels.filter((h) => h.ownerId === activeAdmin?.id);

  const areaMembers = filterMembersByAreas(members, assignedAreas, hostels);
  const activeAreaMembers = areaMembers.filter(isMemberApproved);

  const areaMeetings = meetings.filter((m) =>
    isAreaCoveredByAdmin(m.area, activeAdmin)
  );
  const recentActivity = getScopedAdminNotifications(notifications, activeAdmin)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 5);
  const upcomingMeetings = areaMeetings.filter((m) => m.status === "Upcoming");
  const completedMeetings = areaMeetings.filter(
    (m) => m.status === "Completed"
  );
  const areaLicenseStats = computeMemberLicenseStats(areaMembers);
  const areaExpiryItems = areaMembers.flatMap((member) => {
    const req = getRequiredLicenseTypes(inferHostelCategory(member));
    return req
      .map((type) => {
        const lic = member.licenses?.[type];
        const eff = computeLicenseEffectiveStatus(lic);
        if (
          eff !== "EXPIRED" &&
          eff !== "EXPIRING_SOON" &&
          eff !== "PENDING_RENEWAL_APPROVAL"
        ) {
          return null;
        }
        return {
          key: `${member.id}-${type}`,
          memberName: member.ownerName,
          hostelName: member.hostelName,
          licenseLabel: LICENSE_LABELS[type],
          expiryDate: lic?.expiryDate ?? "-",
          remaining: getDaysRemaining(lic?.expiryDate),
          eff,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  });

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area Executive Dashboard — ${assignedArea}`}
      subtitle="View read-only members in your assigned area and arrange local association meetings."
    >
      <div className="space-y-6">
        {/* Multi-Area Scope Summary & Add Hostel Quick Action */}
        {assignedAreas.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#147D78]/25 bg-white p-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#687586]">
                Assigned Areas Under Your Charge ({assignedAreas.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {assignedAreas.map((areaName) => (
                  <Badge key={areaName} variant="teal">
                    {areaName}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl bg-[#F4F2ED] px-4 py-2 text-xs">
                <span className="text-[#687586]">My Hostels: </span>
                <strong className="text-[#101E32]">
                  {adminOwnedHostels.length}
                </strong>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/area/hostels">
                  <Building2 className="h-4 w-4" />
                  <span>Manage My Hostels</span>
                </Link>
              </Button>
              <Button asChild variant="teal" size="sm">
                <Link href="/area/hostels?add=1">
                  <Plus className="h-4 w-4" />
                  <span>Add New Hostel</span>
                </Link>
              </Button>
            </div>
          </div>
        )}

        {/* 4 Required Area Dashboard Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Total Area Members</span>
              <Users className="h-4 w-4 text-[#147D78]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {areaMembers.length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">{assignedArea}</p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Active Members</span>
              <ShieldCheck className="h-4 w-4 text-[#147D78]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#147D78]">
              {activeAreaMembers.length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">Approved in zone</p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Upcoming Meetings</span>
              <Clock className="h-4 w-4 text-[#D6A94F]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {upcomingMeetings.length}
            </p>
            <Link
              href="/area/meetings"
              className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline"
            >
              <span>Manage meetings</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
              <span>Completed Meetings</span>
              <CheckCircle2 className="h-4 w-4 text-[#147D78]" />
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">
              {completedMeetings.length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">Area archive</p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Recent Area Activity
              </h2>
              <p className="text-xs text-[#687586]">
                Updates and notices scoped to your assigned areas.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/area/notifications">View notifications</Link>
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
            <div className="py-7 text-center text-sm text-[#687586]">
              <Bell className="mx-auto mb-2 h-5 w-5 text-[#147D78]" />
              No recent area activity.
            </div>
          )}
        </div>

        {/* Upcoming Area Meetings */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Area Meetings ({areaMeetings.length})
              </h2>
              <p className="text-xs text-[#687586]">
                Creating, editing, or cancelling meetings notifies approved
                members in {assignedArea}.
              </p>
            </div>
            <Button asChild variant="gold" size="sm">
              <Link href="/area/meetings">
                <Calendar className="h-4 w-4" />
                <span>Arrange Meeting</span>
              </Link>
            </Button>
          </div>

          {areaMeetings.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#687586]">
              No meetings scheduled yet for {assignedArea}.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {areaMeetings.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          m.status === "Upcoming"
                            ? "goldSolid"
                            : m.status === "Completed"
                              ? "teal"
                              : "muted"
                        }
                      >
                        {m.status}
                      </Badge>
                      <span className="font-heading text-sm font-bold text-[#101E32]">
                        {m.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#687586]">
                      {m.date} • {m.time} • {m.venue}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/area/meetings">Manage</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Area Statutory License Compliance & Renewals */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Area License Compliance &amp; Expiry Alerts ({assignedArea})
              </h2>
              <p className="text-xs text-[#687586]">
                Total Licenses: {areaLicenseStats.totalLicenses} • Approve renewal
                applications &amp; export {assignedArea} Excel reports
              </p>
            </div>
            <Button asChild variant="teal" size="sm">
              <Link href="/area/licenses">
                <FileSpreadsheet className="h-4 w-4" />
                <span>Manage Area Licenses</span>
              </Link>
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                Approved
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#147D78]">
                {areaLicenseStats.approvedLicenses}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                1st-Time Pending
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">
                {areaLicenseStats.pendingFirstTimeApprovals}
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase text-indigo-800">
                Pending Renewals
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-indigo-800">
                {areaLicenseStats.pendingRenewalApprovals}
              </p>
            </div>
            <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase text-orange-800">
                Expiring &le; 30d
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-orange-700">
                {areaLicenseStats.expiringWithin30Days}
              </p>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase text-red-700">
                Expired
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-red-700">
                {areaLicenseStats.expiredLicenses}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#687586]">
                Not Uploaded
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-[#687586]">
                {areaLicenseStats.notUploadedLicenses}
              </p>
            </div>
          </div>

          {areaExpiryItems.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101E32]">
                Pending Renewals &amp; Expiry Alerts in {assignedArea}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {areaExpiryItems.slice(0, 6).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#101E32]">
                        {item.hostelName} • {item.licenseLabel}
                      </p>
                      <p className="text-[#687586]">
                        {item.memberName} • Exp: {formatDisplayDate(item.expiryDate) || item.expiryDate}
                      </p>
                    </div>
                    {item.eff === "PENDING_RENEWAL_APPROVAL" ? (
                      <Badge variant="goldSolid">
                        <RefreshCw className="h-3 w-3" />
                        <span>Renewal</span>
                      </Badge>
                    ) : item.eff === "EXPIRED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
                        Expired
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                        <AlertTriangle className="h-3 w-3" />
                        {item.remaining ?? 0}d left
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Read-Only Area Members Snapshot */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Members in {assignedArea} (Read-Only)
              </h2>
              <p className="text-xs text-[#687586]">
                Other areas&apos; members are hidden. Member approvals and edits
                are restricted to Super Admin.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/area/members">View All Area Members</Link>
            </Button>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {areaMembers.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/40 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB]">
                    <MemberProfilePhoto
                      member={m}
                      alt={m.ownerName}
                      fill
                      sizes="44px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-[#101E32]">
                      {m.ownerName}
                    </p>
                    <p className="truncate text-xs text-[#687586]">
                      {m.hostelName}
                    </p>
                  </div>
                </div>
                <MembershipStatusBadge status={m.membershipStatus} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

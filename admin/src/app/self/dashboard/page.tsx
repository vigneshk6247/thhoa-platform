"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  Building2,
  CalendarDays,
  MapPin,
  UserRound,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { usePortal } from "@/components/providers/PortalProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  getMemberAllHostels,
  getScopedAdminNotifications,
  isAreaCoveredByAdmin,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";

export default function SelfDashboardPage() {
  const {
    activeAdmin,
    areaAdmins,
    hostels,
    members,
    meetings,
    notifications,
  } = usePortal();
  const linkedMember = resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members);
  const ownedHostels = linkedMember
    ? getMemberAllHostels(linkedMember, hostels)
    : hostels.filter((hostel) => hostel.ownerId === activeAdmin?.id);
  const assignedAreas = getAdminAssignedAreas(activeAdmin);
  const scopedNotifications = getScopedAdminNotifications(notifications, activeAdmin);
  const personalMeetings = meetings.filter(
    (meeting) =>
      activeAdmin?.role !== "AREA_ADMIN" ||
      isAreaCoveredByAdmin(meeting.area, activeAdmin),
  );
  const recentActivity = [...scopedNotifications]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 5);
  const roleLabel =
    activeAdmin?.role === "SUPER_ADMIN"
      ? "Super Admin"
      : activeAdmin?.role === "ADMIN"
        ? "Admin"
        : "Area Admin";
  const profileHref = activeAdmin?.role === "AREA_ADMIN" ? "/area/profile" : "/profile";
  const hostelsHref = activeAdmin?.role === "AREA_ADMIN" ? "/area/hostels" : "/my-hostels";

  return (
    <AdminShell
      requiredRole={["AREA_ADMIN", "ADMIN", "SUPER_ADMIN"]}
      title="Self Dashboard"
      subtitle="Your TNHOA profile, assigned scope, personal activity, and individual statistics."
    >
      <div className="space-y-5 sm:space-y-6">
        <section className="overflow-hidden rounded-3xl border border-[#D6A94F]/35 bg-[#101E32] p-5 text-white sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#D6A94F]">
                <UserRound className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <Badge variant={activeAdmin?.role === "SUPER_ADMIN" ? "goldSolid" : "lightOutline"}>
                  {roleLabel}
                </Badge>
                <h2 className="mt-2 truncate font-heading text-xl font-extrabold sm:text-2xl">
                  {activeAdmin?.name}
                </h2>
                <p className="truncate text-sm text-slate-300">{activeAdmin?.email}</p>
              </div>
            </div>
            <Button asChild variant="gold" size="sm">
              <Link href={profileHref}>Manage profile <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Official designation</p>
              <p className="mt-1 text-sm font-semibold">{activeAdmin?.designation || activeAdmin?.title || roleLabel}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assigned scope</p>
              <p className="mt-1 text-sm font-semibold">
                {activeAdmin?.role === "AREA_ADMIN"
                  ? formatAdminAssignedAreas(activeAdmin)
                  : "Tamil Nadu statewide"}
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <Building2 className="h-5 w-5 text-[#147D78]" />
            <p className="mt-3 text-xs font-bold uppercase text-[#687586]">My Hostels</p>
            <p className="mt-1 font-heading text-3xl font-extrabold text-[#101E32]">{ownedHostels.length}</p>
            <Link href={hostelsHref} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline">
              Open hostels <ArrowRight className="h-3 w-3" />
            </Link>
          </article>
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <MapPin className="h-5 w-5 text-[#147D78]" />
            <p className="mt-3 text-xs font-bold uppercase text-[#687586]">Assigned Areas</p>
            <p className="mt-1 font-heading text-3xl font-extrabold text-[#101E32]">
              {activeAdmin?.role === "AREA_ADMIN" ? assignedAreas.length : "State"}
            </p>
            <p className="mt-1 text-xs text-[#687586]">
              {activeAdmin?.role === "AREA_ADMIN" ? assignedAreas.join(", ") || "No area assigned" : "Tamil Nadu"}
            </p>
          </article>
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <Bell className="h-5 w-5 text-[#147D78]" />
            <p className="mt-3 text-xs font-bold uppercase text-[#687586]">Unread Notifications</p>
            <p className="mt-1 font-heading text-3xl font-extrabold text-[#101E32]">
              {scopedNotifications.filter((item) => !item.read).length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">Personal updates and alerts</p>
          </article>
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <CalendarDays className="h-5 w-5 text-[#147D78]" />
            <p className="mt-3 text-xs font-bold uppercase text-[#687586]">Upcoming Meetings</p>
            <p className="mt-1 font-heading text-3xl font-extrabold text-[#101E32]">
              {personalMeetings.filter((meeting) => meeting.status === "Upcoming").length}
            </p>
            <p className="mt-1 text-xs text-[#687586]">Association schedule</p>
          </article>
        </section>

        {linkedMember && (
          <section className="grid gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:grid-cols-3 sm:p-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#687586]">Membership</p>
              <p className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">{linkedMember.membershipStatus}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#687586]">Member number</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#147D78]">
                {linkedMember.membershipNumber ?? linkedMember.applicationRef}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#687586]">Primary hostel</p>
              <p className="mt-1 font-semibold text-[#101E32]">{linkedMember.hostelName}</p>
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">Recent Personal Activity</h2>
              <p className="text-xs text-[#687586]">Notifications and updates addressed to your account.</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={activeAdmin?.role === "AREA_ADMIN" ? "/area/notifications" : "/notifications"}>
                View activity
              </Link>
            </Button>
          </div>
          {recentActivity.length ? (
            <div className="mt-4 divide-y divide-[#E5E7EB]">
              {recentActivity.map((item) => (
                <article key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-bold text-[#101E32]">{item.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#687586]">{item.message}</p>
                  </div>
                  <time className="text-[11px] text-[#687586]">{item.notificationDate}</time>
                </article>
              ))}
            </div>
          ) : (
            <p className="py-7 text-center text-sm text-[#687586]">No personal activity to show yet.</p>
          )}
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link href={activeAdmin?.role === "AREA_ADMIN" ? "/area/dashboard" : "/dashboard"} className="flex items-center justify-between rounded-2xl border border-[#147D78]/20 bg-white p-5 text-sm font-bold text-[#101E32] transition hover:border-[#147D78]/50 hover:shadow-sm">
            <span className="inline-flex items-center gap-3"><MapPin className="h-5 w-5 text-[#147D78]" /> Open Management Dashboard</span>
            <ArrowRight className="h-4 w-4 text-[#147D78]" />
          </Link>
          <Link href="/certificates" className="flex items-center justify-between rounded-2xl border border-[#D6A94F]/30 bg-white p-5 text-sm font-bold text-[#101E32] transition hover:border-[#D6A94F] hover:shadow-sm">
            <span className="inline-flex items-center gap-3"><Award className="h-5 w-5 text-[#D6A94F]" /> Certificates &amp; ID Cards</span>
            <ArrowRight className="h-4 w-4 text-[#147D78]" />
          </Link>
        </div>
      </div>
    </AdminShell>
  );
}

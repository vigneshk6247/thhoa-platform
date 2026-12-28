"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  FileSpreadsheet,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { usePortal } from "@/components/providers/PortalProvider";
import { computeMemberLicenseStats } from "@/lib/licenseHelpers";
import { getScopedAdminNotifications, isMemberApproved } from "@/lib/portalHelpers";
import { Button } from "@/components/ui/button";

export function AdminReadOnlyDashboard() {
  const { activeAdmin, hostels, members, meetings, notifications } = usePortal();
  const approvedMembers = members.filter(isMemberApproved);
  const pendingMembers = members.filter(
    (member) => member.applicationStatus === "PENDING_APPROVAL",
  );
  const licenseStats = computeMemberLicenseStats(members);
  const scopedNotifications = getScopedAdminNotifications(notifications, activeAdmin);
  const recentActivity = [...scopedNotifications]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 4);
  const upcomingMeetings = meetings.filter((meeting) => meeting.status === "Upcoming");

  const metrics = [
    { label: "Members", value: members.length, detail: `${approvedMembers.length} approved • ${pendingMembers.length} pending`, icon: Users },
    { label: "Hostels", value: hostels.length, detail: "Registered statewide", icon: Building2 },
    { label: "Upcoming meetings", value: upcomingMeetings.length, detail: "Association schedule", icon: CalendarDays },
    { label: "License attention", value: licenseStats.pendingFirstTimeApprovals + licenseStats.pendingRenewalApprovals + licenseStats.expiringWithin30Days + licenseStats.expiredLicenses, detail: "Pending, expiring, or expired", icon: FileSpreadsheet },
  ];

  return (
    <AdminShell
      requiredRole="ADMIN"
      title="Admin Management Dashboard"
      subtitle="Read-only statewide performance, recent association activity, and the tools available to your administrator role."
    >
      <div className="space-y-5 sm:space-y-6">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <article key={metric.label} className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#687586]">{metric.label}</p>
                  <Icon className="h-5 w-5 text-[#147D78]" />
                </div>
                <p className="mt-3 font-heading text-3xl font-extrabold text-[#101E32]">{metric.value}</p>
                <p className="mt-1 text-xs text-[#687586]">{metric.detail}</p>
              </article>
            );
          })}
        </section>

        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">Statewide activity</h2>
              <p className="text-xs text-[#687586]">Recent notices and updates for your Admin account.</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/notifications">Open notifications <ArrowRight className="h-3.5 w-3.5" /></Link>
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
            <div className="py-8 text-center">
              <Bell className="mx-auto h-6 w-6 text-[#147D78]" />
              <p className="mt-2 text-sm text-[#687586]">No recent activity to display.</p>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">Management tools</h2>
            <p className="text-xs text-[#687586]">View statewide records and operational information available to your role.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Members", href: "/members", detail: "Membership records" },
              { label: "Hostels", href: "/hostels", detail: "Statewide directory" },
              { label: "Licenses", href: "/licenses", detail: "Compliance overview" },
              { label: "Meetings", href: "/meetings", detail: "Association schedule" },
            ].map((tool) => (
              <Link key={tool.href} href={tool.href} className="rounded-2xl border border-[#E5E7EB] p-4 transition hover:border-[#147D78]/50 hover:bg-[#F4F2ED]/50">
                <p className="font-heading text-sm font-extrabold text-[#101E32]">{tool.label}</p>
                <p className="mt-1 text-xs text-[#687586]">{tool.detail}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}

"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { filterMembersByArea, isMemberApproved } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AreaAdminDashboardPage() {
  const { activeAdmin, members, meetings } = usePortal();
  const assignedArea = activeAdmin?.assignedArea ?? "";

  const areaMembers = filterMembersByArea(members, assignedArea);
  const activeAreaMembers = areaMembers.filter(isMemberApproved);

  const areaMeetings = meetings.filter((m) => m.area === assignedArea);
  const upcomingMeetings = areaMeetings.filter((m) => m.status === "Upcoming");
  const completedMeetings = areaMeetings.filter(
    (m) => m.status === "Completed"
  );

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area Executive Dashboard — ${assignedArea}`}
      subtitle="View read-only members in your assigned area and arrange local association meetings."
    >
      <div className="space-y-6">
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
              href="/admin/area/meetings"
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
              <Link href="/admin/area/meetings">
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
                    <Link href="/admin/area/meetings">Manage</Link>
                  </Button>
                </div>
              ))}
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
              <Link href="/admin/area/members">View All Area Members</Link>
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
                    <SafeImage
                      src={m.ownerPhoto || "/images/user-icon.webp"}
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

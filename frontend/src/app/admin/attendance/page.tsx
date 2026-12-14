"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, ClipboardCheck, Clock, XCircle } from "lucide-react";
import {
  filterMembersByAreas,
  getAdminAssignedAreas,
  isAreaCoveredByAdmin,
} from "@/lib/portalHelpers";
import type { AttendanceStatus } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function AdminAttendancePage() {
  const {
    activeAdmin,
    meetings,
    members,
    attendance,
    updateAttendanceStatus,
  } = usePortal();

  const isSuper = activeAdmin?.role === "SUPER_ADMIN";
  const isStatewide = isSuper || activeAdmin?.role === "ADMIN";
  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";

  const scopedMeetings = isStatewide
    ? meetings
    : meetings.filter(
        (m) =>
          isAreaCoveredByAdmin(m.area, activeAdmin) || m.area === "All Tamil Nadu"
      );

  const [selectedMeetingId, setSelectedMeetingId] = useState<string>(
    scopedMeetings[0]?.id ?? meetings[0]?.id ?? ""
  );

  const activeMeeting =
    scopedMeetings.find((m) => m.id === selectedMeetingId) ?? scopedMeetings[0];

  const scopedMembers = isStatewide
    ? members
    : filterMembersByAreas(members, getAdminAssignedAreas(activeAdmin));

  const meetingRecords = activeMeeting
    ? attendance.filter((a) => a.meetingId === activeMeeting.id)
    : [];

  // Merge scoped members so newly registered members can also have attendance toggled
  const rows = scopedMembers.map((member) => {
    const existing = meetingRecords.find((r) => r.memberId === member.id);
    return {
      memberId: member.id,
      memberName: member.ownerName,
      hostelName: member.hostelName,
      area: member.area,
      status: existing?.status ?? ("EXPECTED" as AttendanceStatus),
    };
  });

  // Also include seeded extra attendees for that meeting
  for (const rec of meetingRecords) {
    if (!rows.some((r) => r.memberId === rec.memberId)) {
      rows.push({
        memberId: rec.memberId,
        memberName: rec.memberName,
        hostelName: rec.hostelName,
        area: rec.area,
        status: rec.status,
      });
    }
  }

  const presentCount = rows.filter((r) => r.status === "PRESENT").length;
  const absentCount = rows.filter((r) => r.status === "ABSENT").length;

  return (
    <AdminShell
      title="Meeting Attendance Management"
      subtitle={
        isSuper
          ? "View and manage member attendance across Tamil Nadu."
          : `Manage meeting attendance in ${activeAdmin?.assignedArea ?? "your zone"}.`
      }
    >
      <div className="space-y-6">
        {/* Meeting Selector & Summary */}
        <div className="grid gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-7">
            <label
              htmlFor="att-meeting-select"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]"
            >
              Select Meeting Session
            </label>
            <select
              id="att-meeting-select"
              value={activeMeeting?.id ?? ""}
              onChange={(e) => setSelectedMeetingId(e.target.value)}
              className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#101E32]"
            >
              {scopedMeetings.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.area})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-3 sm:col-span-5 sm:justify-end">
            <div className="rounded-xl bg-[#147D78]/10 px-4 py-2 text-xs font-bold text-[#147D78]">
              Present: {presentCount}
            </div>
            <div className="rounded-xl bg-red-50 px-4 py-2 text-xs font-bold text-red-700">
              Absent: {absentCount}
            </div>
            <div className="rounded-xl bg-[#F4F2ED] px-4 py-2 text-xs font-bold text-[#101E32]">
              Total: {rows.length}
            </div>
          </div>
        </div>

        {/* Attendance Roster */}
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
            <ClipboardCheck className="h-5 w-5 text-[#147D78]" />
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                {activeMeeting?.title ?? "Attendance Roster"}
              </h2>
              <p className="text-xs text-[#687586]">
                Click a status pill to save Present, Absent, or Expected for
                this meeting.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {rows.map((row) => (
              <div
                key={row.memberId}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-sm font-bold text-[#101E32]">
                      {row.memberName}
                    </span>
                    <Badge variant="navyOutline">{row.area}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#687586]">
                    {row.hostelName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      {
                        value: "PRESENT",
                        label: "Present",
                        icon: CheckCircle2,
                        activeClass: "bg-[#147D78] text-white border-[#147D78]",
                      },
                      {
                        value: "EXPECTED",
                        label: "Expected",
                        icon: Clock,
                        activeClass: "bg-[#D6A94F] text-[#101E32] border-[#D6A94F]",
                      },
                      {
                        value: "ABSENT",
                        label: "Absent",
                        icon: XCircle,
                        activeClass: "bg-red-600 text-white border-red-600",
                      },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = row.status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isReadOnlyAdmin}
                        onClick={async () => {
                          if (isReadOnlyAdmin || !activeMeeting) return;
                          try {
                            await updateAttendanceStatus(
                              activeMeeting.id,
                              row.memberId,
                              opt.value
                            );
                            toast.success(
                              `${row.memberName} marked as ${opt.label}`
                            );
                          } catch (error) {
                            toast.error(
                              error instanceof Error ? error.message : "Could not update attendance."
                            );
                          }
                        }}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors",
                          isReadOnlyAdmin
                            ? "cursor-default opacity-80"
                            : "cursor-pointer",
                          active
                            ? opt.activeClass
                            : "border-[#E5E7EB] bg-white text-[#687586] hover:text-[#101E32]"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

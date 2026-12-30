"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Printer,
  Search,
  StopCircle,
  UserRound,
  X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { AdminShell } from "@/components/admin/AdminShell";
import { AttendanceQrScanner } from "@/components/meetings/AttendanceQrScanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { canManageMeetingAttendance } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { apiUrl } from "@/services/api-client";
import {
  attendanceService,
  parseMemberIdFromQr,
  type AttendanceMemberSummary,
  type AttendanceReport,
  type AttendanceReportItem,
} from "@/services/attendance.service";
import type { AttendanceStatus } from "@/types/portal";

const statusLabels: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  EXPECTED: "Expected",
};

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function AttendanceManagementWorkspace() {
  const { activeAdmin, meetings, refreshMeetings } = usePortal();
  const manageableMeetings = useMemo(
    () => meetings.filter((meeting) => canManageMeetingAttendance(meeting, activeAdmin)),
    [activeAdmin, meetings]
  );
  const requestedMeetingId = typeof window === "undefined"
    ? ""
    : new URLSearchParams(window.location.search).get("meetingId") ?? "";
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedMember, setScannedMember] = useState<AttendanceMemberSummary | null>(null);
  const [confirmIdentity, setConfirmIdentity] = useState(false);
  const [manualIdentifier, setManualIdentifier] = useState("");
  const [manualReason, setManualReason] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [correctionTarget, setCorrectionTarget] = useState<AttendanceReportItem | null>(null);
  const [correctionStatus, setCorrectionStatus] = useState<AttendanceStatus>("EXPECTED");
  const [correctionReason, setCorrectionReason] = useState("");

  const activeMeeting =
    manageableMeetings.find((meeting) => meeting.id === selectedMeetingId) ??
    manageableMeetings.find((meeting) => meeting.id === requestedMeetingId) ??
    manageableMeetings[0];
  const activeMeetingId = activeMeeting?.id ?? "";
  const activeMeetingScopeKey = [
    activeMeeting?.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES",
    ...(activeMeeting?.areas ?? (activeMeeting?.area ? [activeMeeting.area] : [])),
  ].join("|");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  const refreshReport = useCallback(async () => {
    if (!activeMeetingId) return;
    try {
      const current = await attendanceService.getReport(activeMeetingId, {
        page,
        pageSize,
        query: debouncedSearch,
        area: areaFilter,
      });
      setReport(current);
      setReportError(null);
    } catch (error) {
      setReportError(messageOf(error, "Could not load this meeting's attendance."));
    }
  }, [activeMeetingId, page, pageSize, debouncedSearch, areaFilter]);

  const refreshMeetingSummary = async (): Promise<boolean> => {
    try {
      await refreshMeetings(activeMeetingId);
      return true;
    } catch (error) {
      toast.error(
        `Attendance was saved, but meeting totals could not refresh: ${messageOf(
          error,
          "please reload the Meetings Overview."
        )}`
      );
      return false;
    }
  };

  useEffect(() => {
    if (!activeMeetingId) return;
    let active = true;
    void attendanceService.getReport(activeMeetingId, {
      page,
      pageSize,
      query: debouncedSearch,
      area: areaFilter,
    }).then((current) => {
      if (!active) return;
      setReport(current);
      setReportError(null);
      if (current.items.length === 0 && (current.total ?? 0) > 0 && page > 1) {
        setPage(Math.max(1, Math.ceil((current.total ?? 0) / pageSize)));
      }
    }).catch((error: unknown) => {
      if (active) setReportError(messageOf(error, "Could not load this meeting's attendance."));
    }).finally(() => {
      if (active) setReportLoading(false);
    });
    return () => {
      active = false;
    };
  }, [
    activeMeetingId,
    activeMeetingScopeKey,
    page,
    pageSize,
    debouncedSearch,
    areaFilter,
  ]);

  useEffect(() => {
    if (!activeMeetingId || report?.session.status !== "OPEN") return;
    const intervalId = window.setInterval(() => {
      void refreshReport();
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [activeMeetingId, refreshReport, report?.session.status]);

  const areas = report?.areas ?? [];
  const visibleItems = report?.items ?? [];
  const totalVisibleItems = report?.total ?? visibleItems.length;
  const currentPage = report?.page ?? page;

  const handleScan = useCallback(async (rawValue: string) => {
    setScannerOpen(false);
    setScannedMember(null);
    setConfirmIdentity(false);
    try {
      if (!activeMeetingId) throw new Error("Select a meeting first.");
      const identifier = parseMemberIdFromQr(rawValue);
      const result = await attendanceService.validateMember(activeMeetingId, identifier);
      setScannedMember(result.member);
      toast.success("Active member verified. Compare the photo before confirming.");
    } catch (error) {
      toast.error(messageOf(error, "Invalid QR code or member is not eligible."));
    }
  }, [activeMeetingId]);

  const startAttendance = async () => {
    if (!activeMeeting) return;
    try {
      await attendanceService.start(activeMeeting.id);
      await refreshReport();
      toast.success("Attendance started.");
    } catch (error) {
      toast.error(messageOf(error, "Could not start attendance."));
    }
  };

  const stopAttendance = async () => {
    if (!activeMeeting) return;
    try {
      await attendanceService.stop(activeMeeting.id);
      setScannerOpen(false);
      setScannedMember(null);
      await refreshReport();
      toast.success("Attendance stopped.");
    } catch (error) {
      toast.error(messageOf(error, "Could not stop attendance."));
    }
  };

  const confirmScannedMember = async () => {
    if (!activeMeeting || !scannedMember?.memberIdNumber || !confirmIdentity) return;
    try {
      await attendanceService.checkIn(activeMeeting.id, scannedMember.memberIdNumber);
      setScannedMember(null);
      setConfirmIdentity(false);
      await refreshReport();
      if (await refreshMeetingSummary()) toast.success("Attendance recorded.");
    } catch (error) {
      toast.error(messageOf(error, "Could not record attendance."));
    }
  };

  const submitManualAttendance = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeMeeting) return;
    try {
      const identifier = parseMemberIdFromQr(manualIdentifier);
      await attendanceService.manualCheckIn(activeMeeting.id, identifier, manualReason);
      setManualIdentifier("");
      setManualReason("");
      await refreshReport();
      if (await refreshMeetingSummary()) toast.success("Manual attendance recorded.");
    } catch (error) {
      toast.error(messageOf(error, "Could not record manual attendance."));
    }
  };

  const submitCorrection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeMeeting || !correctionTarget) return;
    try {
      await attendanceService.correctStatus(
        activeMeeting.id,
        correctionTarget.member.id,
        correctionStatus,
        correctionReason
      );
      setCorrectionTarget(null);
      setCorrectionReason("");
      await refreshReport();
      if (await refreshMeetingSummary()) toast.success("Attendance correction saved.");
    } catch (error) {
      toast.error(messageOf(error, "Could not correct attendance."));
    }
  };

  const exportExcel = async () => {
    if (!activeMeeting || !report) return;
    try {
      const exportReport = await attendanceService.getReport(activeMeeting.id, {
        query: debouncedSearch,
        area: areaFilter,
        all: true,
      });
      const rows = exportReport.items.map(({ member, status, checkedInAt, verificationMethod, recordedBy, manualReason }) => ({
        "Member ID": member.memberIdNumber ?? "",
        "Member name": member.ownerName,
        Role: member.role === "AREA_ADMIN" ? "Area Executive" : "Member",
        Area: member.areas.join(", "),
        Hostel: member.hostelName,
        "Membership status": member.role === "AREA_ADMIN" ? "Area Executive" : member.membershipStatus,
        Attendance: statusLabels[status],
        "Checked in at": checkedInAt ? new Date(checkedInAt).toLocaleString() : "",
        "Verification method": verificationMethod ?? "",
        Organizer: recordedBy?.name ?? "",
        "Manual reason": manualReason ?? "",
      }));
      const sheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Attendance");
      XLSX.writeFile(workbook, `${activeMeeting.title.replace(/[^\w-]+/g, "-")}-attendance.xlsx`);
    } catch (error) {
      toast.error(messageOf(error, "Could not export the attendance report."));
    }
  };

  const attendanceStatus = report?.session.status ?? "NOT_STARTED";

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN", "AREA_ADMIN"]}
      title="Meeting Attendance"
      subtitle="Scan eligible attendee ID cards, verify identity, and manage the meeting attendance report."
    >
      <div className="min-w-0 space-y-6 print:space-y-3">
        {!manageableMeetings.length ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
            <ClipboardCheck className="mx-auto h-8 w-8 text-[#147D78]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#101E32]">
              No meetings assigned for attendance
            </h2>
            <p className="mt-1 text-sm text-[#687586]">
              Attendance access follows the meeting creator&apos;s role and permissions.
            </p>
            <Button asChild className="mt-4" variant="outline">
              <Link href="/meetings">View meetings</Link>
            </Button>
          </div>
        ) : (
          <>
            <section className="grid gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-7">
                <label htmlFor="attendance-meeting" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting
                </label>
                <select
                  id="attendance-meeting"
                  value={activeMeeting?.id ?? ""}
                  onChange={(event) => {
                    setSelectedMeetingId(event.target.value);
                    setReport(null);
                    setReportLoading(true);
                    setPage(1);
                    setScannedMember(null);
                    setScannerOpen(false);
                    setCorrectionTarget(null);
                  }}
                  className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-semibold text-[#101E32]"
                >
                  {manageableMeetings.map((meeting) => (
                    <option key={meeting.id} value={meeting.id}>
                      {meeting.title} — {meeting.area}
                    </option>
                  ))}
                </select>
                {activeMeeting && (
                  <p className="mt-2 text-xs text-[#687586]">
                    {activeMeeting.date} · {activeMeeting.time} · {activeMeeting.venue}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-5 sm:justify-end print:hidden">
                {attendanceStatus === "NOT_STARTED" && (
                  <Button type="button" variant="gold" onClick={() => void startAttendance()}>
                    <CheckCircle2 className="h-4 w-4" />
                    Start Attendance
                  </Button>
                )}
                {attendanceStatus === "OPEN" && (
                  <>
                    <Button
                      type="button"
                      variant="teal"
                      onClick={() => {
                        setScannedMember(null);
                        setScannerOpen((open) => !open);
                      }}
                    >
                      <Camera className="h-4 w-4" />
                      {scannerOpen ? "Close Scanner" : "Scan Member QR"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => void stopAttendance()}>
                      <StopCircle className="h-4 w-4" />
                      Stop Attendance
                    </Button>
                  </>
                )}
                {attendanceStatus === "CLOSED" && (
                  <Badge variant="muted">Attendance stopped</Badge>
                )}
                <Button type="button" variant="outline" onClick={exportExcel}>
                  <FileSpreadsheet className="h-4 w-4" />
                  Export Excel
                </Button>
                <Button type="button" variant="outline" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Save PDF / Print
                </Button>
              </div>
            </section>

            {reportError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {reportError}
              </div>
            )}

            <section aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#147D78]/10 p-4">
                <p className="text-xs font-bold uppercase text-[#147D78]">Present / Total</p>
                <p className="mt-1 text-2xl font-extrabold text-[#101E32]">
                  {report?.counts.present ?? 0}/{report?.counts.totalEligible ?? 0}
                </p>
              </div>
              <div className="rounded-2xl bg-red-50 p-4">
                <p className="text-xs font-bold uppercase text-red-700">Absent</p>
                <p className="mt-1 text-2xl font-extrabold text-[#101E32]">{report?.counts.absent ?? 0}</p>
              </div>
              <div className="rounded-2xl bg-[#F4F2ED] p-4">
                <p className="text-xs font-bold uppercase text-[#687586]">Total eligible</p>
                <p className="mt-1 text-2xl font-extrabold text-[#101E32]">{report?.counts.totalEligible ?? 0}</p>
              </div>
            </section>

            {scannerOpen && attendanceStatus === "OPEN" && (
              <AttendanceQrScanner enabled={scannerOpen} onScan={handleScan} />
            )}

            {scannedMember && (
              <section className="grid gap-5 rounded-3xl border border-[#D6A94F]/50 bg-white p-5 sm:grid-cols-[160px_1fr]">
                <div className="relative mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl bg-[#F4F2ED]">
                  {scannedMember.photoUrl ? (
                    <Image
                      src={apiUrl(scannedMember.photoUrl)}
                      alt={`${scannedMember.ownerName} profile`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <UserRound className="m-auto h-16 w-16 text-[#687586]" />
                  )}
                </div>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant="teal">
                        {scannedMember.role === "AREA_ADMIN" ? "ACTIVE · AREA EXECUTIVE" : "ACTIVE · APPROVED"}
                      </Badge>
                      <h2 className="mt-2 font-heading text-xl font-extrabold text-[#101E32]">
                        {scannedMember.ownerName}
                      </h2>
                      <p className="text-sm font-semibold text-[#147D78]">
                        TNHOA ID: {scannedMember.memberIdNumber ?? scannedMember.membershipNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss scanned member"
                      className="rounded-lg p-2 text-[#687586] hover:bg-[#F4F2ED] print:hidden"
                      onClick={() => setScannedMember(null)}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-[#687586]">
                    Area: {scannedMember.areas.join(", ")}
                    {scannedMember.hostelName ? ` · Hostel: ${scannedMember.hostelName}` : ""}
                  </p>
                  <p className="rounded-xl bg-[#F4F2ED] p-3 text-sm text-[#101E32]">
                    Compare the registered photo with the attendee in person before confirming.
                  </p>
                  {scannedMember.photoUrl ? (
                    <label className="flex items-start gap-2 text-sm font-medium text-[#101E32]">
                      <input
                        type="checkbox"
                        checked={confirmIdentity}
                        onChange={(event) => setConfirmIdentity(event.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#147D78]"
                      />
                      I visually confirmed this attendee&apos;s identity.
                    </label>
                  ) : (
                    <p className="text-sm font-semibold text-red-700">
                      No photo is on file. Use manual attendance and provide a reason.
                    </p>
                  )}
                  <Button
                    type="button"
                    variant="gold"
                    disabled={!confirmIdentity || !scannedMember.photoUrl}
                    onClick={() => void confirmScannedMember()}
                  >
                    Confirm identity and mark present
                  </Button>
                </div>
              </section>
            )}

            {attendanceStatus === "OPEN" && (
              <form
                onSubmit={submitManualAttendance}
                className="grid gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:grid-cols-12 sm:items-end print:hidden"
              >
                <div className="sm:col-span-4">
                  <label htmlFor="manual-member-id" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                    Manual TNHOA ID or membership number
                  </label>
                  <Input
                    id="manual-member-id"
                    value={manualIdentifier}
                    onChange={(event) => setManualIdentifier(event.target.value)}
                    placeholder="TNHOA-001 or membership number"
                    required
                  />
                </div>
                <div className="sm:col-span-6">
                  <label htmlFor="manual-attendance-reason" className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                    Reason (required)
                  </label>
                  <Input
                    id="manual-attendance-reason"
                    value={manualReason}
                    onChange={(event) => setManualReason(event.target.value)}
                    minLength={5}
                    maxLength={500}
                    placeholder="Explain why QR verification was unavailable"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" className="w-full" variant="outline" disabled={!manualIdentifier.trim() || manualReason.trim().length < 5}>
                    Manual check-in
                  </Button>
                </div>
              </form>
            )}

            <section className="min-w-0 overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E7EB] p-5">
                <div>
                  <h2 className="font-heading text-lg font-extrabold text-[#101E32]">Eligible attendee roster</h2>
                  <p className="mt-1 text-xs text-[#687586]">
                    {!report ? "Loading attendance…" : `Showing ${visibleItems.length} of ${totalVisibleItems} matching eligible members · status updates refresh every 5 seconds while attendance is open`}
                  </p>
                </div>
                <div className="flex w-full flex-wrap gap-2 print:hidden sm:w-auto">
                  <label className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#687586]" />
                    <Input
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setReportLoading(true);
                      }}
                      placeholder="Search name or ID"
                      className="pl-9"
                    />
                  </label>
                  <select
                    aria-label="Filter by area"
                    value={areaFilter}
                    onChange={(event) => {
                      setAreaFilter(event.target.value);
                      setPage(1);
                      setReportLoading(true);
                    }}
                    className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm sm:w-auto"
                  >
                    <option value="ALL">All areas</option>
                    {areas.map((area) => <option key={area} value={area}>{area}</option>)}
                  </select>
                </div>
              </div>

              {correctionTarget && (
                <form onSubmit={submitCorrection} className="grid gap-3 border-b border-[#E5E7EB] bg-[#F4F2ED] p-5 sm:grid-cols-12 sm:items-end print:hidden">
                  <div className="sm:col-span-4">
                    <p className="text-sm font-bold text-[#101E32]">
                      Correct {correctionTarget.member.ownerName}
                    </p>
                    <p className="text-xs text-[#687586]">
                      Current: {statusLabels[correctionTarget.status]}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="correction-status" className="mb-1 block text-xs font-bold uppercase text-[#101E32]">New status</label>
                    <select
                      id="correction-status"
                      value={correctionStatus}
                      onChange={(event) => setCorrectionStatus(event.target.value as AttendanceStatus)}
                      className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                    >
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                      <option value="EXPECTED">Expected</option>
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="correction-reason" className="mb-1 block text-xs font-bold uppercase text-[#101E32]">Reason (required)</label>
                    <Input
                      id="correction-reason"
                      value={correctionReason}
                      onChange={(event) => setCorrectionReason(event.target.value)}
                      minLength={5}
                      maxLength={500}
                      required
                    />
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <Button type="submit" variant="gold" disabled={correctionReason.trim().length < 5}>Save</Button>
                    <Button type="button" variant="outline" onClick={() => setCorrectionTarget(null)}>Cancel</Button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto overscroll-x-contain">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#F4F2ED] text-xs uppercase text-[#687586]">
                    <tr>
                      <th className="px-4 py-3">Eligible attendee</th>
                      <th className="px-4 py-3">Area</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Verified / Check-in</th>
                      <th className="px-4 py-3 print:hidden">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {visibleItems.map((item) => (
                      <tr key={item.member.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#101E32]">{item.member.ownerName}</p>
                          <p className="text-xs text-[#687586]">
                            {item.member.memberIdNumber ?? item.member.membershipNumber}
                            {item.member.hostelName ? ` · ${item.member.hostelName}` : ""}
                          </p>
                          {item.member.role === "AREA_ADMIN" && (
                            <Badge className="mt-1" variant="goldSolid">Area Executive</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#687586]">{item.member.areas.join(", ")}</td>
                        <td className="px-4 py-3">
                          <Badge variant={item.status === "PRESENT" ? "teal" : item.status === "ABSENT" ? "muted" : "navyOutline"}>
                            {statusLabels[item.status]}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#687586]">
                          <p>{item.verificationMethod ?? "—"}{item.recordedBy?.name ? ` · ${item.recordedBy.name}` : ""}</p>
                          <p>{item.checkedInAt ? new Date(item.checkedInAt).toLocaleString() : item.manualReason ?? ""}</p>
                        </td>
                        <td className="px-4 py-3 print:hidden">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCorrectionTarget(item);
                              setCorrectionStatus(item.status);
                              setCorrectionReason("");
                            }}
                          >
                            Correct
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {!visibleItems.length && (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#687586]">
                          {!report || reportLoading
                            ? "Loading eligible members…"
                            : "No eligible members match this filter."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {totalVisibleItems > 0 && (
                <div className="border-t border-[#E5E7EB] p-4">
                  <PaginationControls
                    page={currentPage}
                    pageSize={pageSize}
                    total={totalVisibleItems}
                    onPageChange={(nextPage) => {
                      setPage(nextPage);
                      setReportLoading(true);
                    }}
                    onPageSizeChange={(size) => {
                      setPageSize(size);
                      setPage(1);
                      setReportLoading(true);
                    }}
                  />
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminShell>
  );
}

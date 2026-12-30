"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Info,
  MapPin,
  Plus,
  Shield,
  Users,
  XCircle,
} from "lucide-react";
import {
  DEFAULT_MEETING_LIST_FILTERS,
  filterMeetingsByFilters,
  filterMembersByArea,
  isMemberApproved,
  meetingMatchesMemberAreas,
  type MeetingListFilters,
} from "@/lib/portalHelpers";
import type { MeetingRecord, UploadedDocumentMeta } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { MeetingPosterCanvas } from "@/components/meetings/MeetingPosterCanvas";
import { MeetingFilters } from "@/components/meetings/MeetingFilters";
import {
  meetingService,
  meetingTimeForInput,
  meetingTimeLabel,
} from "@/services/meeting.service";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export default function MemberMeetingsPage() {
  const router = useRouter();
  const {
    meetings,
    members,
    attendance,
    activeMember,
    activeAdmin,
    areaAdmins,
    createMeeting,
    updateMeeting,
    cancelMeeting,
  } = usePortal();

  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(
    null
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<MeetingRecord | null>(
    null
  );
  const [cancelTarget, setCancelTarget] = useState<MeetingRecord | null>(null);
  const [meetingFilters, setMeetingFilters] = useState<MeetingListFilters>(
    DEFAULT_MEETING_LIST_FILTERS
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [agendaText, setAgendaText] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:30");
  const [endTime, setEndTime] = useState("13:00");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [imageDoc, setImageDoc] = useState<UploadedDocumentMeta | undefined>();
  const [fieldErrors, setFieldErrors] = useState<
    Partial<
      Record<
        | "title"
        | "date"
        | "startTime"
        | "endTime"
        | "venue"
        | "address"
        | "description"
        | "agenda",
        string
      >
    >
  >({});

  const assignedAreaExec = activeMember
    ? activeAdmin?.role === "AREA_ADMIN"
      ? {
          id: activeAdmin.id,
          memberId: activeMember.backendUserId ?? activeMember.id,
          name: activeAdmin.name,
          email: activeAdmin.email,
          phone: activeAdmin.phone ?? "",
          photo: activeAdmin.photo ?? "",
          assignedDistrict: activeAdmin.assignedDistrict ?? "",
          assignedDistricts: activeAdmin.assignedDistricts,
          assignedArea: activeAdmin.assignedArea,
          assignedAreas: activeAdmin.assignedAreas,
          active: true,
        }
      : areaAdmins.find(
          (e) =>
            e.active &&
            e.email.trim().toLowerCase() === activeMember.email.trim().toLowerCase()
        )
    : undefined;

  const execArea = assignedAreaExec?.assignedArea ?? "";
  const approvedAreaCount = execArea
    ? filterMembersByArea(members, execArea).filter(isMemberApproved).length
    : 0;

  // Members view meetings for their registered or executive-assigned areas.
  // Meetings flagged "ONLY_AREA_EXECUTIVES" are hidden from non-executive hostel owner members
  const visibleMeetings = activeMember
    ? meetings.filter((m) => {
        if (m.targetAudience === "ONLY_AREA_EXECUTIVES" && !assignedAreaExec) {
          return false;
        }
        return meetingMatchesMemberAreas(m, [
          activeMember.area,
          ...(assignedAreaExec?.assignedAreas ?? []),
          execArea,
        ]);
      })
    : [];
  const filteredMeetings = filterMeetingsByFilters(visibleMeetings, meetingFilters);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredMeetings.length / pageSize))
  );
  const pageMeetings = filteredMeetings.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const posterMeeting =
    visibleMeetings.find((m) => m.id === selectedMeetingId) ?? null;

  const resetForm = () => {
    setEditingMeeting(null);
    setTitle("");
    setDescription("");
    setAgendaText("");
    setDate("");
    setStartTime("10:30");
    setEndTime("13:00");
    setVenue("");
    setAddress("");
    setImageDoc(undefined);
    setFieldErrors({});
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (m: MeetingRecord) => {
    setEditingMeeting(m);
    setTitle(m.title);
    setDescription(m.description);
    setAgendaText(m.agenda.join("\n"));
    setDate(m.date);
    setStartTime(meetingTimeForInput(m.startTime));
    setEndTime(meetingTimeForInput(m.endTime));
    setVenue(m.venue);
    setAddress(m.address);
    setImageDoc(undefined);
    setFieldErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignedAreaExec) return;

    const errors: typeof fieldErrors = {};
    if (title.trim().length < 2) {
      errors.title = "Enter a meeting title (at least 2 characters).";
    }
    if (!date.trim()) {
      errors.date = "Select a meeting date.";
    }
    if (!startTime.trim()) {
      errors.startTime = "Enter a start time.";
    }
    if (!endTime.trim()) {
      errors.endTime = "Enter an end time.";
    }
    if (venue.trim().length < 2) {
      errors.venue = "Enter a venue name (at least 2 characters).";
    }
    if (address.trim().length < 3) {
      errors.address = "Enter the full address (at least 3 characters).";
    }
    if (description.trim().length < 3) {
      errors.description = "Enter a meeting description (at least 3 characters).";
    }
    if (!agendaText.trim()) {
      errors.agenda = "Add at least one agenda item.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstError = Object.values(errors)[0];
      toast.error(firstError || "Please fill all required meeting details.");
      return;
    }

    setFieldErrors({});
    const meetingStartTime = meetingTimeLabel(startTime);
    const meetingEndTime = meetingTimeLabel(endTime);
    const timeRange = `${meetingStartTime} – ${meetingEndTime}`;
    let posterDocumentId: string | undefined;
    const payload = {
      title: title.trim(),
      date: date.trim(),
      time: timeRange,
      venue: venue.trim(),
      address: address.trim(),
      area: execArea,
      description: description.trim(),
      agendaText,
      additionalDetails: `Arranged by Area Executive Admin (${execArea})`,
    };

    try {
      if (imageDoc?.fileKey) {
        posterDocumentId = await meetingService.uploadPoster(imageDoc.fileKey);
      }
      if (editingMeeting) {
        await updateMeeting(
          editingMeeting.id,
          payload,
          editingMeeting.posterTemplate,
          editingMeeting.customLogoUrl,
          {
            startTime: meetingStartTime,
            endTime: meetingEndTime,
            ...(posterDocumentId ? { imageDocumentId: posterDocumentId } : {}),
          }
        );
        toast.success(`Meeting updated for ${execArea}.`);
      } else {
        await createMeeting(payload, "teal-community", undefined, {
          startTime: meetingStartTime,
          endTime: meetingEndTime,
          ...(posterDocumentId ? { imageDocumentId: posterDocumentId } : {}),
        });
        toast.success(`Meeting created for ${execArea}.`);
      }
    } catch (error) {
      if (posterDocumentId) {
        try {
          await meetingService.deletePoster(posterDocumentId);
        } catch (cleanupError) {
          console.error("Could not clean up an unattached meeting poster image.", cleanupError);
        }
      }
      toast.error(error instanceof Error ? error.message : "Could not save meeting.");
      return;
    }

    resetForm();
    setFormOpen(false);
  };

  const handleOpenAreaAdmin = () => {
    if (activeAdmin?.role !== "AREA_ADMIN") return;
    router.push("/admin/area/meetings");
  };

  return (
    <MemberShell
      title="Area & Association Meetings"
      subtitle={
        assignedAreaExec
          ? `Schedule, manage, and download posters for ${assignedAreaExec.assignedArea} as Area Executive Admin.`
          : "View meeting schedules, agendas, and official posters arranged for your registered area."
      }
    >
      <div className="min-w-0 space-y-6">
        {assignedAreaExec ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#147D78]/40 bg-white p-5 shadow-2xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="goldSolid">
                  Area Executive • {assignedAreaExec.assignedArea}
                </Badge>
                <span className="text-xs font-medium text-[#687586]">
                  {approvedAreaCount} approved members receive instant meeting alerts
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#172B43]">
                You are assigned as the Area Executive Admin for{" "}
                <strong>{assignedAreaExec.assignedArea}</strong>. You can
                arrange, edit, or cancel meetings directly here or in the Area
                Admin Panel.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenAreaAdmin}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Area Admin Panel</span>
              </Button>
              <Button
                type="button"
                variant="gold"
                size="sm"
                onClick={openCreate}
              >
                <Plus className="h-4 w-4" />
                <span>Arrange Meeting</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-[#147D78]/35 bg-white p-4 text-xs text-[#172B43]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p className="leading-relaxed">
              <strong className="text-[#101E32]">Area Executive Scheduling:</strong>{" "}
              Meetings are arranged and managed strictly by your assigned{" "}
              <strong>Area Executive Admin</strong> (or State Administration).
              Normal hostel owner members can view schedules, track status, and
              download official posters for{" "}
              <strong>{activeMember?.area ?? "your area"}</strong>.
            </p>
          </div>
        )}

        <MeetingFilters
          meetings={visibleMeetings}
          filters={meetingFilters}
          onChange={(filters) => {
            setMeetingFilters(filters);
            setPage(1);
          }}
        />

        {/* Create / Edit Meeting Form (Area Executive Only) */}
        {assignedAreaExec && formOpen && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-3xl border border-[#147D78]/40 bg-white p-4 shadow-lg space-y-5 sm:p-8"
          >
            <div className="border-b border-[#E5E7EB] pb-4">
              <h3 className="break-words font-heading text-xl font-extrabold text-[#101E32]">
                {editingMeeting
                  ? `Edit Meeting: ${editingMeeting.title}`
                  : `Arrange Meeting for ${execArea}`}
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting Title *
                </label>
                <Input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (fieldErrors.title) {
                      setFieldErrors((prev) => ({ ...prev, title: undefined }));
                    }
                  }}
                  placeholder="e.g., Monthly Zonal Compliance & Safety Sync"
                  aria-invalid={Boolean(fieldErrors.title)}
                  required
                />
                {fieldErrors.title && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting Date *
                </label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (fieldErrors.date) {
                      setFieldErrors((prev) => ({ ...prev, date: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.date)}
                  required
                />
                {fieldErrors.date && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.date}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                    Start Time *
                  </label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      if (fieldErrors.startTime) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          startTime: undefined,
                        }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.startTime)}
                    required
                  />
                  {fieldErrors.startTime && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {fieldErrors.startTime}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                    End Time *
                  </label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      if (fieldErrors.endTime) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          endTime: undefined,
                        }));
                      }
                    }}
                    aria-invalid={Boolean(fieldErrors.endTime)}
                    required
                  />
                  {fieldErrors.endTime && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {fieldErrors.endTime}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Venue *
                </label>
                <Input
                  value={venue}
                  onChange={(e) => {
                    setVenue(e.target.value);
                    if (fieldErrors.venue) {
                      setFieldErrors((prev) => ({ ...prev, venue: undefined }));
                    }
                  }}
                  placeholder="Community Hall / Association Office"
                  aria-invalid={Boolean(fieldErrors.venue)}
                  required
                />
                {fieldErrors.venue && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.venue}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Full Address *
                </label>
                <Input
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (fieldErrors.address) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        address: undefined,
                      }));
                    }
                  }}
                  placeholder="Street, Landmark, PIN Code"
                  aria-invalid={Boolean(fieldErrors.address)}
                  required
                />
                {fieldErrors.address && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.address}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting Description *
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (fieldErrors.description) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        description: undefined,
                      }));
                    }
                  }}
                  placeholder="Purpose, key regulatory discussions, and participant expectations..."
                  aria-invalid={Boolean(fieldErrors.description)}
                  required
                />
                {fieldErrors.description && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting Agenda (one item per line) *
                </label>
                <Textarea
                  value={agendaText}
                  onChange={(e) => {
                    setAgendaText(e.target.value);
                    if (fieldErrors.agenda) {
                      setFieldErrors((prev) => ({ ...prev, agenda: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.agenda)}
                  required
                />
                {fieldErrors.agenda && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {fieldErrors.agenda}
                  </p>
                )}
              </div>
            </div>

            <DocumentDropzone
              kind="nameBoardPhoto"
              label="Optional Meeting Image / Banner"
              helperText="Attach an optional visual for this area meeting"
              value={imageDoc}
              onChange={setImageDoc}
            />

            <div className="flex flex-col-reverse gap-3 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="gold" className="w-full sm:w-auto">
                {editingMeeting
                  ? "Save & Update Notifications"
                  : "Create Meeting & Notify Area"}
              </Button>
            </div>
          </form>
        )}

        <p className="text-xs text-[#687586]">
          Showing {pageMeetings.length} of {filteredMeetings.length} filtered meetings
          ({visibleMeetings.length} total in your area).
        </p>

        {filteredMeetings.length === 0 ? (
          <EmptyState
            title={visibleMeetings.length ? "No meetings match these filters" : "No meetings scheduled in your area yet"}
            description={visibleMeetings.length
              ? "Adjust or clear the filters to see more meetings."
              : `When your Area Executive Admin schedules a meeting for ${activeMember?.area ?? "your area"}, it will appear here automatically.`}
          />
        ) : (
          <div className="space-y-6">
            {pageMeetings.map((meeting) => {
              const memberAttendance = activeMember
                ? attendance.find(
                    (a) =>
                      a.meetingId === meeting.id &&
                      a.memberId === activeMember.id
                  )
                : undefined;

              const showPoster = posterMeeting?.id === meeting.id;
              const canManageMeeting =
                Boolean(assignedAreaExec) &&
                meeting.area === execArea &&
                meeting.status === "Upcoming";

              return (
                <article
                  key={meeting.id}
                  className="rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            meeting.status === "Upcoming"
                              ? "goldSolid"
                              : meeting.status === "Completed"
                                ? "teal"
                                : "muted"
                          }
                        >
                          {meeting.status}
                        </Badge>
                        <Badge variant="teal">{meeting.area}</Badge>
                        {memberAttendance && (
                          <Badge variant="navyOutline">
                            Attendance: {memberAttendance.status}
                          </Badge>
                        )}
                      </div>
                      <h2 className="mt-3 break-words font-heading text-xl font-extrabold text-[#101E32] sm:text-2xl">
                        {meeting.title}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-[#687586]">
                        Arranged by: {meeting.createdByName}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canManageMeeting && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(meeting)}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setCancelTarget(meeting)}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </Button>
                        </>
                      )}
                      <Button
                        type="button"
                        variant={showPoster ? "default" : "outline"}
                        size="sm"
                        onClick={() =>
                          setSelectedMeetingId(showPoster ? null : meeting.id)
                        }
                      >
                        {showPoster
                          ? "Hide Meeting Poster"
                          : "View & Download Poster"}
                      </Button>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[#687586]">
                    {meeting.description}
                  </p>

                  <div className="mt-5 grid gap-4 rounded-2xl bg-[#F4F2ED]/70 p-4 text-xs sm:grid-cols-3">
                    <div className="flex items-start gap-2.5">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                      <div>
                        <p className="font-bold text-[#101E32]">
                          {meeting.date}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[#687586]">
                          <Clock className="h-3 w-3" />
                          {meeting.time}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                      <div>
                        <p className="font-bold text-[#101E32]">
                          {meeting.venue}
                        </p>
                        <p className="mt-0.5 text-[#687586]">
                          {meeting.address}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                      <div>
                        <p className="font-bold text-[#101E32]">
                          Present / Total
                        </p>
                        <p className="mt-0.5 text-[#687586]">
                          {meeting.attendedCount}/{meeting.expectedCount}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
                      Agenda
                    </p>
                    <ul className="mt-2.5 grid gap-2 text-sm text-[#172B43] sm:grid-cols-2">
                      {meeting.agenda.map((point, index) => (
                        <li key={`${index}-${point}`} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {showPoster && (
                    <div className="mt-6 border-t border-[#E5E7EB] pt-6">
                      <MeetingPosterCanvas
                        showExportActions
                        config={{
                          template: meeting.posterTemplate,
                          customLogoUrl: meeting.customLogoUrl,
                          meetingTitle: meeting.title,
                          description: meeting.description,
                          date: meeting.date,
                          time: meeting.time,
                          venue: meeting.venue,
                          address: meeting.address,
                          area: meeting.area,
                          agenda: meeting.agenda,
                          additionalDetails: meeting.additionalDetails,
                        }}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {filteredMeetings.length > 0 && (
          <PaginationControls
            page={currentPage}
            pageSize={pageSize}
            total={filteredMeetings.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </div>

      <ConfirmActionDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel Scheduled Meeting"
        description={
          cancelTarget
            ? `Cancel "${cancelTarget.title}" in ${execArea}? Approved members will receive a cancellation notification.`
            : ""
        }
        confirmLabel="Cancel Meeting"
        confirmVariant="default"
        onConfirm={async () => {
          if (!cancelTarget) return;
          try {
            await cancelMeeting(cancelTarget.id);
            toast.info(`Cancelled "${cancelTarget.title}" and updated alerts.`);
            setCancelTarget(null);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not cancel meeting.");
          }
        }}
      />
    </MemberShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  MapPin,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  DEFAULT_MEETING_LIST_FILTERS,
  filterMembersByAreas,
  filterMeetingsByFilters,
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  canManageMeetingAttendance,
  isAreaCoveredByAdmin,
  isMeetingLockedFromEdits,
  isMemberApproved,
  type MeetingListFilters,
} from "@/lib/portalHelpers";
import type { MeetingRecord, UploadedDocumentMeta } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { MeetingPosterCanvas } from "@/components/meetings/MeetingPosterCanvas";
import { MeetingFilters } from "@/components/meetings/MeetingFilters";
import {
  meetingService,
  meetingTimeForInput,
  meetingTimeLabel,
} from "@/services/meeting.service";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AreaAdminMeetingsPage() {
  const {
    activeAdmin,
    meetings,
    members,
    createMeeting,
    updateMeeting,
    cancelMeeting,
    refreshMeetings,
  } = usePortal();

  const [meetingFilters, setMeetingFilters] = useState<MeetingListFilters>(
    DEFAULT_MEETING_LIST_FILTERS
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const assignedAreas = getAdminAssignedAreas(activeAdmin);
  const assignedArea = formatAdminAssignedAreas(activeAdmin) || "Unassigned";
  const areaMeetings = meetings.filter(
    (meeting) =>
      (meeting.areas?.length ? meeting.areas : [meeting.area]).some((area) =>
        isAreaCoveredByAdmin(area, activeAdmin)
      )
  );
  const filteredAreaMeetings = filterMeetingsByFilters(areaMeetings, meetingFilters);
  const pageMeetings = filteredAreaMeetings.slice((page - 1) * pageSize, page * pageSize);
  const approvedAreaCount = filterMembersByAreas(members, assignedAreas).filter(
    isMemberApproved
  ).length;

  const [formOpen, setFormOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<MeetingRecord | null>(
    null
  );
  const [cancelTarget, setCancelTarget] = useState<MeetingRecord | null>(null);
  const [posterId, setPosterId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [targetArea, setTargetArea] = useState("");
  const [description, setDescription] = useState("");
  const [agendaText, setAgendaText] = useState(
    "Compliance & safety review\nLocal civic coordination\nMember Q&A"
  );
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

  useEffect(() => {
    let active = true;
    void refreshMeetings().catch((error: unknown) => {
      if (active) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not refresh meeting attendance totals."
        );
      }
    });
    return () => {
      active = false;
    };
  }, [refreshMeetings]);

  const resolvedTargetArea =
    targetArea && assignedAreas.includes(targetArea)
      ? targetArea
      : assignedAreas[0] ?? activeAdmin?.assignedArea ?? "";

  const resetForm = () => {
    setEditingMeeting(null);
    setTitle("");
    setTargetArea(assignedAreas[0] ?? "");
    setDescription("");
    setAgendaText(
      "Compliance & safety review\nLocal civic coordination\nMember Q&A"
    );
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
    if (isMeetingLockedFromEdits(m, activeAdmin?.id)) return;
    setEditingMeeting(m);
    setTitle(m.title);
    setTargetArea(m.area);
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
    const payload = {
      title: title.trim(),
      date: date.trim(),
      time: timeRange,
      venue: venue.trim(),
      address: address.trim(),
      area: resolvedTargetArea,
      description: description.trim(),
      agendaText,
      additionalDetails: `Arranged by Area Executive Admin (${resolvedTargetArea})`,
    };

    let posterDocumentId: string | undefined;
    try {
      if (imageDoc?.fileKey) {
        posterDocumentId = await meetingService.uploadPoster(imageDoc.fileKey);
      }
      if (editingMeeting) {
        await updateMeeting(
          editingMeeting.id,
          payload,
          editingMeeting.posterTemplate,
          undefined,
          {
            startTime: meetingStartTime,
            endTime: meetingEndTime,
            ...(posterDocumentId ? { imageDocumentId: posterDocumentId } : {}),
          }
        );
        toast.success(`Meeting updated for ${resolvedTargetArea}.`);
      } else {
        await createMeeting(payload, "teal-community", undefined, {
          startTime: meetingStartTime,
          endTime: meetingEndTime,
          ...(posterDocumentId ? { imageDocumentId: posterDocumentId } : {}),
        });
        toast.success(`Meeting created for ${resolvedTargetArea}.`);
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

    setFormOpen(false);
    resetForm();
  };

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area Meetings — ${assignedArea}`}
      subtitle="Arrange, edit, or cancel meetings for your assigned area. Notifications are sent strictly to approved members in this area."
    >
      <div className="space-y-6">
        <div className="flex min-w-0 flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Scheduled Area Meetings ({filteredAreaMeetings.length} of {areaMeetings.length})
            </h2>
            <p className="text-xs text-[#687586]">
              {approvedAreaCount} approved member(s) in {assignedArea} receive
              automatic meeting notifications.
            </p>
          </div>
          <Button
            type="button"
            variant={formOpen ? "outline" : "gold"}
            onClick={() => (formOpen ? setFormOpen(false) : openCreate())}
          >
            {formOpen ? (
              <>
                <X className="h-4 w-4" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <CalendarPlus className="h-4 w-4" />
                <span>Create Meeting</span>
              </>
            )}
          </Button>
        </div>

        <MeetingFilters
          meetings={areaMeetings}
          filters={meetingFilters}
          onChange={(filters) => {
            setMeetingFilters(filters);
            setPage(1);
          }}
        />

        {/* Create / Edit Meeting Form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="min-w-0 rounded-3xl border border-[#147D78]/40 bg-white p-4 shadow-lg space-y-5 sm:p-8"
          >
            <div className="border-b border-[#E5E7EB] pb-4">
              <h3 className="font-heading text-xl font-extrabold text-[#101E32]">
                {editingMeeting
                  ? `Edit Meeting: ${editingMeeting.title}`
                  : `Arrange Meeting for ${assignedArea}`}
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

              {assignedAreas.length > 1 && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                    Target Assigned Area *
                  </label>
                  <select
                    value={resolvedTargetArea}
                    onChange={(e) => setTargetArea(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#101E32]"
                  >
                    {assignedAreas.map((areaName) => (
                      <option key={areaName} value={areaName}>
                        {areaName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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

            <div className="flex justify-end gap-3 border-t border-[#E5E7EB] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                {editingMeeting
                  ? "Save & Update Notifications"
                  : "Create Meeting & Notify Area"}
              </Button>
            </div>
          </form>
        )}

        {/* Meetings List */}
        {filteredAreaMeetings.length === 0 ? (
          <EmptyState
            title={areaMeetings.length ? "No meetings match these filters" : "No meetings scheduled for this area"}
            description={areaMeetings.length
              ? "Adjust or clear the filters to see more meetings."
              : "Click Create Meeting above to schedule a meeting and notify approved members in your area."}
          />
        ) : (
          <div className="space-y-5">
            {pageMeetings.map((m) => {
              const showPoster = posterId === m.id;
              return (
                <article
                  key={m.id}
                  className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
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
                        <Badge variant="navyOutline">{m.area}</Badge>
                      </div>
                      <h3 className="mt-2.5 font-heading text-lg font-extrabold text-[#101E32]">
                        {m.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canManageMeetingAttendance(m, activeAdmin) && (
                        <Button asChild type="button" variant="outline" size="sm">
                          <Link href={`/attendance?meetingId=${encodeURIComponent(m.id)}`}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Attendance
                          </Link>
                        </Button>
                      )}
                      {isMeetingLockedFromEdits(m, activeAdmin?.id) ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F4F2ED] px-2.5 py-1.5 text-[11px] font-bold text-[#687586]">
                          <Lock className="h-3 w-3 text-[#D6A94F]" />
                          <span>Only the scheduler or Super Admin may edit</span>
                        </span>
                      ) : (
                        m.status === "Upcoming" && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEdit(m)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setCancelTarget(m)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Cancel Meeting</span>
                            </Button>
                          </>
                        )
                      )}
                      <Button
                        type="button"
                        variant={showPoster ? "default" : "teal"}
                        size="sm"
                        onClick={() => setPosterId(showPoster ? null : m.id)}
                      >
                        {showPoster ? "Hide Poster" : "Poster"}
                      </Button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-[#687586]">{m.description}</p>

                  <div className="mt-4 grid gap-3 rounded-2xl bg-[#F4F2ED]/60 p-4 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-2 font-semibold text-[#101E32]">
                      <Calendar className="h-4 w-4 text-[#147D78]" />
                      <span>
                        {m.date} •{" "}
                        <Clock className="mx-1 inline h-3.5 w-3.5 text-[#147D78]" />
                        {m.time}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-[#172B43]">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                      <span>
                        {m.venue} — {m.address}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 font-semibold text-[#101E32]">
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                      <span>
                        Present / Total: {m.attendedCount}/{m.expectedCount}
                      </span>
                    </div>
                  </div>

                  <ul className="mt-4 grid gap-1.5 text-xs text-[#172B43] sm:grid-cols-2">
                    {m.agenda.map((pt, index) => (
                      <li key={`${index}-${pt}`} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  {showPoster && (
                    <div className="mt-5 border-t border-[#E5E7EB] pt-5">
                      <MeetingPosterCanvas
                        showExportActions
                        config={{
                          template: m.posterTemplate,
                          customLogoUrl: m.customLogoUrl,
                          meetingTitle: m.title,
                          description: m.description,
                          date: m.date,
                          time: m.time,
                          venue: m.venue,
                          address: m.address,
                          area: m.area,
                          agenda: m.agenda,
                          additionalDetails: m.additionalDetails,
                        }}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {filteredAreaMeetings.length > 0 && (
          <PaginationControls
            page={page}
            pageSize={pageSize}
            total={filteredAreaMeetings.length}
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
        title="Cancel Upcoming Meeting"
        description={
          cancelTarget
            ? `Cancel "${cancelTarget.title}"? Status will change to Cancelled and approved members in ${assignedArea} will be notified.`
            : ""
        }
        confirmLabel="Confirm Cancellation"
        confirmVariant="default"
        onConfirm={async () => {
          if (!cancelTarget) return;
          try {
            await cancelMeeting(cancelTarget.id);
            toast.info(`Meeting cancelled for ${assignedArea}.`);
            setCancelTarget(null);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not cancel meeting.");
          }
        }}
      />
    </AdminShell>
  );
}

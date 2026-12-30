"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Calendar, CalendarPlus, Edit3, Lock, MapPin, Save, Users, X } from "lucide-react";
import {
  DEFAULT_MEETING_LIST_FILTERS,
  canManageMeetingAttendance,
  filterMeetingsByFilters,
  getUniqueAreaRecords,
  isMeetingLockedFromEdits,
  type MeetingListFilters,
} from "@/lib/portalHelpers";
import type {
  MeetingRecord,
  MeetingTargetAudience,
  PosterTemplateId,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MeetingPosterCanvas } from "@/components/meetings/MeetingPosterCanvas";
import { MeetingFilters } from "@/components/meetings/MeetingFilters";
import { meetingService } from "@/services/meeting.service";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";

export default function AdminMeetingsPage() {
  const { activeAdmin, areas, meetings, updateMeeting, refreshMeetings } =
    usePortal();
  const meetingAreaOptions = getUniqueAreaRecords(areas);
  const [editingMeeting, setEditingMeeting] = useState<MeetingRecord | null>(
    null
  );
  const [previewPosterId, setPreviewPosterId] = useState<string | null>(null);
  const [meetingFilters, setMeetingFilters] = useState<MeetingListFilters>(
    DEFAULT_MEETING_LIST_FILTERS
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [agendaText, setAgendaText] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [template, setTemplate] = useState<PosterTemplateId>("navy-gold");
  const [targetAudience, setTargetAudience] = useState<MeetingTargetAudience>(
    "ALL_MEMBERS_AND_EXECUTIVES"
  );
  const [customLogoFile, setCustomLogoFile] = useState<File | null>(null);
  const [customLogoPreview, setCustomLogoPreview] = useState<string | null>(null);
  const [removeCustomLogo, setRemoveCustomLogo] = useState(false);
  const logoPreviewRef = useRef<string | null>(null);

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

  useEffect(() => {
    return () => {
      if (logoPreviewRef.current) URL.revokeObjectURL(logoPreviewRef.current);
    };
  }, []);

  const isSuper = activeAdmin?.role === "SUPER_ADMIN";
  const isStatewide = isSuper || activeAdmin?.role === "ADMIN";
  const visibleMeetings = isStatewide
    ? meetings
    : meetings.filter(
        (m) =>
          m.area === activeAdmin?.assignedArea || m.area === "All Tamil Nadu"
      );
  const filteredMeetings = filterMeetingsByFilters(visibleMeetings, meetingFilters);
  const pageMeetings = filteredMeetings.slice((page - 1) * pageSize, page * pageSize);

  const openEdit = (m: MeetingRecord) => {
    if (!isSuper && isMeetingLockedFromEdits(m, activeAdmin?.id)) return;
    if (logoPreviewRef.current) URL.revokeObjectURL(logoPreviewRef.current);
    logoPreviewRef.current = null;
    setEditingMeeting(m);
    setTitle(m.title);
    setDate(m.date);
    setTime(m.time);
    setVenue(m.venue);
    setAddress(m.address);
    setSelectedAreas(m.areas ?? [m.area]);
    setArea(m.areas?.[0] ?? m.area);
    setDescription(m.description);
    setAgendaText(m.agenda.join("\n"));
    setAdditionalDetails(m.additionalDetails);
    setTemplate(m.posterTemplate);
    setTargetAudience(m.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES");
    setCustomLogoFile(null);
    setCustomLogoPreview(m.customLogoUrl ?? null);
    setRemoveCustomLogo(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeeting) return;
    if (!(isStatewide ? selectedAreas : [area]).filter(Boolean).length) {
      toast.error("Select at least one meeting area.");
      return;
    }
    let logoDocumentId: string | null | undefined;
    try {
      logoDocumentId = customLogoFile
        ? await meetingService.uploadLogoFile(customLogoFile)
        : removeCustomLogo
          ? null
          : undefined;
      await updateMeeting(
        editingMeeting.id,
        {
          title,
          date,
          time,
          venue,
          address,
          area,
          description,
          agendaText,
          additionalDetails,
          targetAudience,
        },
        template,
        undefined,
        {
          areas: isStatewide ? selectedAreas : [area],
          ...(logoDocumentId !== undefined ? { logoDocumentId } : {}),
        }
      );
      toast.success(`Updated meeting: ${title}`);
      setEditingMeeting(null);
    } catch (error) {
      if (logoDocumentId) {
        try {
          await meetingService.deleteLogo(logoDocumentId);
        } catch (cleanupError) {
          console.error("Could not clean up an unattached meeting logo.", cleanupError);
        }
      }
      toast.error(error instanceof Error ? error.message : "Could not update meeting.");
    }
  };

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Meeting Schedules & Posters"
      subtitle="View and schedule meetings across Tamil Nadu or specific areas and download official PNG/PDF posters."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Scheduled Meetings ({filteredMeetings.length} of {visibleMeetings.length})
            </h2>
            <p className="text-xs text-[#687586]">
              Edit meeting details or generate downloadable PNG/PDF posters.
            </p>
          </div>
          <Button asChild variant="gold">
            <Link href="/meetings/create">
              <CalendarPlus className="h-4 w-4" />
              <span>Create Meeting &amp; Poster</span>
            </Link>
          </Button>
        </div>

        <MeetingFilters
          meetings={visibleMeetings}
          filters={meetingFilters}
          onChange={(filters) => {
            setMeetingFilters(filters);
            setPage(1);
          }}
          showAudience
        />

        {/* Inline Edit Drawer */}
        {editingMeeting && (
          <form
            onSubmit={handleSaveEdit}
            className="min-w-0 rounded-3xl border border-[#147D78]/40 bg-white p-4 shadow-lg space-y-4 sm:p-8"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3">
              <h3 className="font-heading text-lg font-extrabold text-[#101E32]">
                Edit Meeting Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingMeeting(null)}
                className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  minLength={4}
                  maxLength={200}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Date
                </label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Time
                </label>
                <Input
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Venue
                </label>
                <Input
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  minLength={3}
                  maxLength={200}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Area
                </label>
                {isStatewide ? (
                  <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-[#E5E7EB] p-2">
                    {[
                      { id: "all-tamil-nadu", name: "All Tamil Nadu" },
                      ...meetingAreaOptions.map(({ id, name }) => ({ id, name })),
                    ].map(({ id, name }) => {
                      const checked = selectedAreas.includes(name);
                      return (
                        <label key={id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = name === "All Tamil Nadu"
                                ? checked ? [] : ["All Tamil Nadu"]
                                : checked
                                  ? selectedAreas.filter((item) => item !== name)
                                  : [...selectedAreas.filter((item) => item !== "All Tamil Nadu"), name];
                              setSelectedAreas(next);
                              setArea(next[0] ?? "");
                            }}
                            className="h-4 w-4 accent-[#147D78]"
                          />
                          {name}
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172B43]"
                  >
                    {meetingAreaOptions.map((item) => (
                      <option key={item.id} value={item.name}>{item.name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Full Address
                </label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  minLength={6}
                  maxLength={500}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Agenda (one item per line)
                </label>
                <Textarea
                  value={agendaText}
                  onChange={(e) => setAgendaText(e.target.value)}
                  minLength={5}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Meeting Description
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  minLength={10}
                  maxLength={3000}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Additional Poster Details
                </label>
                <Textarea
                  value={additionalDetails}
                  onChange={(e) => setAdditionalDetails(e.target.value)}
                  maxLength={400}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Poster Template
                </label>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value as PosterTemplateId)}
                  className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172B43]"
                >
                  <option value="navy-gold">Navy and Gold</option>
                  <option value="teal-community">Teal Community</option>
                  <option value="white-institutional">White Institutional</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Custom Meeting Logo
                </label>
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    if (logoPreviewRef.current) {
                      URL.revokeObjectURL(logoPreviewRef.current);
                      logoPreviewRef.current = null;
                    }
                    setCustomLogoFile(file);
                    setRemoveCustomLogo(false);
                    if (file) {
                      const previewUrl = URL.createObjectURL(file);
                      logoPreviewRef.current = previewUrl;
                      setCustomLogoPreview(previewUrl);
                    } else {
                      setCustomLogoPreview(editingMeeting.customLogoUrl ?? null);
                    }
                  }}
                />
              </div>
              {customLogoPreview && !removeCustomLogo && (
                <div className="sm:col-span-2 flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customLogoPreview}
                    alt="Meeting poster logo preview"
                    className="h-20 w-20 rounded-lg border border-[#E5E7EB] bg-white object-contain p-2"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (logoPreviewRef.current) {
                        URL.revokeObjectURL(logoPreviewRef.current);
                        logoPreviewRef.current = null;
                      }
                      setCustomLogoFile(null);
                      setCustomLogoPreview(null);
                      setRemoveCustomLogo(true);
                    }}
                  >
                    Remove Logo
                  </Button>
                </div>
              )}
              {isStatewide && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                    Target Notification Audience
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) =>
                      setTargetAudience(e.target.value as MeetingTargetAudience)
                    }
                    className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172B43]"
                  >
                    <option value="ALL_MEMBERS_AND_EXECUTIVES">
                      All Members (Include Area Executives)
                    </option>
                    <option value="ONLY_AREA_EXECUTIVES">
                      Only Area Executives
                    </option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingMeeting(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </Button>
            </div>
          </form>
        )}

        {/* Meetings List */}
        {filteredMeetings.length === 0 ? (
          <EmptyState
            title={visibleMeetings.length ? "No meetings match these filters" : "No meetings scheduled yet"}
            description={visibleMeetings.length
              ? "Adjust or clear the filters to see more meetings."
              : "Create a meeting to add it to the association schedule."}
          />
        ) : (
          <div className="space-y-5">
          {pageMeetings.map((m) => {
            const isPreview = previewPosterId === m.id;
            const canEdit = isSuper || !isMeetingLockedFromEdits(m, activeAdmin?.id);
            return (
              <div
                key={m.id}
                className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          m.status === "Upcoming"
                            ? "teal"
                            : m.status === "Completed"
                              ? "navyOutline"
                              : "muted"
                        }
                      >
                        {m.status}
                      </Badge>
                      <Badge variant="teal">{m.area}</Badge>
                      {m.targetAudience === "ONLY_AREA_EXECUTIVES" && (
                        <Badge variant="goldSolid">Area Executives Only</Badge>
                      )}
                      <Badge
                        variant={
                          m.createdByRole === "HOSTEL_OWNER"
                            ? "goldSolid"
                            : "muted"
                        }
                      >
                        {m.createdByRole === "HOSTEL_OWNER"
                          ? `Owner: ${m.createdByName}${m.hostelName ? ` • ${m.hostelName}` : ""}`
                          : m.createdByRole === "UNKNOWN"
                            ? m.createdByName
                            : `By ${m.createdByName}`}
                      </Badge>
                    </div>
                    <h3 className="mt-2 break-words font-heading text-lg font-extrabold text-[#101E32]">
                      {m.title}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#687586]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                        {m.date} ({m.time})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                        {m.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#147D78]" />
                        Present / Total: {m.attendedCount}/{m.expectedCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {canManageMeetingAttendance(m, activeAdmin) && (
                      <Button asChild type="button" variant="outline" size="sm">
                        <Link href={`/attendance?meetingId=${encodeURIComponent(m.id)}`}>
                          <Users className="h-3.5 w-3.5" />
                          Attendance
                        </Link>
                      </Button>
                    )}
                    {!canEdit && m.status === "Upcoming" ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F4F2ED] px-2.5 py-1.5 text-[11px] font-bold text-[#687586]">
                        <Lock className="h-3 w-3 text-[#D6A94F]" />
                        <span>Only the scheduler or Super Admin may edit</span>
                      </span>
                    ) : (
                      canEdit && m.status === "Upcoming" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(m)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Button>
                      )
                    )}
                    <Button
                      type="button"
                      variant={isPreview ? "default" : "teal"}
                      size="sm"
                      onClick={() =>
                        setPreviewPosterId(isPreview ? null : m.id)
                      }
                    >
                      {isPreview ? "Hide Poster" : "Poster & Export"}
                    </Button>
                  </div>
                </div>

                {isPreview && (
                  <div className="mt-6 border-t border-[#E5E7EB] pt-6">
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
                        organizerName:
                          m.createdByRole === "HOSTEL_OWNER"
                            ? m.createdByName
                            : undefined,
                        hostelName: m.hostelName,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
          </div>
        )}
        {filteredMeetings.length > 0 && (
          <PaginationControls
           page={page}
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
    </AdminShell>
  );
}

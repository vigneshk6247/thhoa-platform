"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Calendar, CalendarPlus, Edit3, Lock, MapPin, Save, Users, X } from "lucide-react";
import { isMeetingLockedFromEdits } from "@/lib/portalHelpers";
import type {
  MeetingRecord,
  MeetingTargetAudience,
  PosterTemplateId,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MeetingPosterCanvas } from "@/components/meetings/MeetingPosterCanvas";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminMeetingsPage() {
  const { activeAdmin, areas, meetings, updateMeeting } = usePortal();
  const [editingMeeting, setEditingMeeting] = useState<MeetingRecord | null>(
    null
  );
  const [previewPosterId, setPreviewPosterId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [agendaText, setAgendaText] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [template, setTemplate] = useState<PosterTemplateId>("navy-gold");
  const [targetAudience, setTargetAudience] = useState<MeetingTargetAudience>(
    "ALL_MEMBERS_AND_EXECUTIVES"
  );

  const isSuper = activeAdmin?.role === "SUPER_ADMIN";
  const isStatewide = isSuper || activeAdmin?.role === "ADMIN";
  const visibleMeetings = isStatewide
    ? meetings
    : meetings.filter(
        (m) =>
          m.area === activeAdmin?.assignedArea || m.area === "All Tamil Nadu"
      );

  const openEdit = (m: MeetingRecord) => {
    if (!isSuper && isMeetingLockedFromEdits(m)) return;
    setEditingMeeting(m);
    setTitle(m.title);
    setDate(m.date);
    setTime(m.time);
    setVenue(m.venue);
    setAddress(m.address);
    setArea(m.area);
    setDescription(m.description);
    setAgendaText(m.agenda.join("\n"));
    setAdditionalDetails(m.additionalDetails);
    setTemplate(m.posterTemplate);
    setTargetAudience(m.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeeting) return;
    try {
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
        template
      );
      toast.success(`Updated meeting: ${title}`);
      setEditingMeeting(null);
    } catch (error) {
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
              Scheduled Meetings ({visibleMeetings.length})
            </h2>
            <p className="text-xs text-[#687586]">
              Edit meeting details or generate downloadable PNG/PDF posters.
            </p>
          </div>
          <Button asChild variant="gold">
            <Link href="/admin/meetings/create">
              <CalendarPlus className="h-4 w-4" />
              <span>Create Meeting &amp; Poster</span>
            </Link>
          </Button>
        </div>

        {/* Inline Edit Drawer */}
        {editingMeeting && (
          <form
            onSubmit={handleSaveEdit}
            className="rounded-3xl border border-[#147D78]/40 bg-white p-6 shadow-lg sm:p-8 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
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
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Date
                </label>
                <Input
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
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Area
                </label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172B43]"
                >
                  {isSuper && <option value="All Tamil Nadu">All Tamil Nadu</option>}
                  {areas.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#101E32]">
                  Full Address
                </label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
                />
              </div>
              {isSuper && (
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
        <div className="space-y-5">
          {visibleMeetings.map((m) => {
            const isPreview = previewPosterId === m.id;
            return (
              <div
                key={m.id}
                className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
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
                          : `By ${m.createdByName}`}
                      </Badge>
                    </div>
                    <h3 className="mt-2 font-heading text-lg font-extrabold text-[#101E32]">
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
                        {m.attendedCount}/{m.expectedCount} attended
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isSuper && isMeetingLockedFromEdits(m) ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F4F2ED] px-2.5 py-1.5 text-[11px] font-bold text-[#687586]">
                        <Lock className="h-3 w-3 text-[#D6A94F]" />
                        <span>
                          Locked (
                          {m.createdByRole === "SUPER_ADMIN"
                            ? "Super Admin"
                            : "Admin"}
                          )
                        </span>
                      </span>
                    ) : (
                      isSuper && (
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
      </div>
    </AdminShell>
  );
}

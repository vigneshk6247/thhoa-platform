"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CalendarPlus, Palette, Shield, Users } from "lucide-react";
import { meetingFormSchema, type MeetingFormInput } from "@/schemas/membership";
import { tnHostelAreas } from "@/data/portalMockData";
import type {
  MeetingTargetAudience,
  PosterTemplateId,
  UploadedDocumentMeta,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { MeetingPosterCanvas } from "@/components/meetings/MeetingPosterCanvas";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const POSTER_TEMPLATES: { id: PosterTemplateId; label: string; swatch: string }[] = [
  { id: "navy-gold", label: "Navy and Gold", swatch: "bg-[#101E32] border-[#D6A94F]" },
  { id: "teal-community", label: "Teal Community", swatch: "bg-[#147D78] border-white" },
  { id: "white-institutional", label: "White Institutional", swatch: "bg-white border-[#101E32]" },
];

export default function AdminCreateMeetingPage() {
  const router = useRouter();
  const { activeAdmin, createMeeting } = usePortal();

  const [template, setTemplate] = useState<PosterTemplateId>("navy-gold");
  const [logoDoc, setLogoDoc] = useState<UploadedDocumentMeta | undefined>();
  const [targetAudience, setTargetAudience] = useState<MeetingTargetAudience>(
    "ALL_MEMBERS_AND_EXECUTIVES"
  );

  const defaultArea =
    activeAdmin && activeAdmin.role === "AREA_ADMIN"
      ? activeAdmin.assignedArea
      : tnHostelAreas[0];

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<MeetingFormInput>({
    resolver: zodResolver(meetingFormSchema),
    defaultValues: {
      title: "Zonal Compliance & Hostel Welfare Review",
      date: "Sample Date — 18 Jan 2027",
      time: "10:30 AM – 01:00 PM",
      venue: "TNHOA Zonal Conference Hall",
      address: "No. 43, Annai Indira Nagar, Thoraipakkam, Chennai – 600097",
      area: defaultArea,
      description:
        "Monthly coordination meeting covering hostel license compliance, safety norms, and member welfare.",
      agendaText:
        "Single Window license documentation update\nCCTV, biometric & resident register verification\nBranch reporting & uniform rent discussions",
      additionalDetails:
        "All area members are requested to attend promptly.",
      targetAudience: "ALL_MEMBERS_AND_EXECUTIVES",
    },
  });

  const watched = useWatch({ control });

  const posterAgenda = (watched.agendaText ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const isStatewide =
    activeAdmin?.role === "SUPER_ADMIN" || activeAdmin?.role === "ADMIN";

  const onSubmit = (values: MeetingFormInput) => {
    const resolvedAudience: MeetingTargetAudience = isStatewide
      ? targetAudience
      : "ALL_MEMBERS_AND_EXECUTIVES";
    const created = createMeeting(
      { ...values, targetAudience: resolvedAudience },
      template,
      logoDoc?.previewUrl
    );
    if (!created) return;
    toast.success(
      resolvedAudience === "ONLY_AREA_EXECUTIVES"
        ? `Meeting "${created.title}" published. Notifications sent ONLY to Area Executive Admins.`
        : `Meeting "${created.title}" published. Notifications sent to all approved members and Area Executives.`
    );
    router.push("/admin/meetings");
  };

  return (
    <AdminShell
      title="Create Meeting & Poster Designer"
      subtitle="Schedule a meeting and customize an official downloadable PNG/PDF meeting poster."
    >
      <div className="grid gap-8 xl:grid-cols-12">
        {/* Left: Meeting Form & Poster Controls */}
        <div className="xl:col-span-6 space-y-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8 space-y-5"
          >
            <div className="border-b border-[#E5E7EB] pb-4">
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Meeting Details
              </h2>
              <p className="text-xs text-[#687586]">
                Edits update the live meeting poster preview in real time.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Meeting Title *
              </label>
              <Input {...register("title")} />
              {errors.title && (
                <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Date *
                </label>
                <Input {...register("date")} />
                {errors.date && (
                  <p className="mt-1 text-xs text-red-600">{errors.date.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Time *
                </label>
                <Input {...register("time")} />
                {errors.time && (
                  <p className="mt-1 text-xs text-red-600">{errors.time.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Venue *
                </label>
                <Input {...register("venue")} />
                {errors.venue && (
                  <p className="mt-1 text-xs text-red-600">{errors.venue.message}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                  Area *
                </label>
                <select
                  className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172B43]"
                  {...register("area")}
                >
                  {isStatewide && (
                    <option value="All Tamil Nadu">All Tamil Nadu</option>
                  )}
                  {tnHostelAreas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Full Address *
              </label>
              <Input {...register("address")} />
              {errors.address && (
                <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Meeting Description *
              </label>
              <Textarea {...register("description")} />
              {errors.description && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Agenda (one point per line) *
              </label>
              <Textarea {...register("agendaText")} />
              {errors.agendaText && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.agendaText.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-[#101E32]">
                Additional Details
              </label>
              <Input {...register("additionalDetails")} />
            </div>

            {isStatewide && (
              <div className="rounded-2xl border border-[#147D78]/30 bg-[#F4F2ED]/60 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#101E32]">
                  Meeting Notification &amp; Schedule Audience *
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTargetAudience("ALL_MEMBERS_AND_EXECUTIVES")
                    }
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
                      targetAudience === "ALL_MEMBERS_AND_EXECUTIVES"
                        ? "border-[#147D78] bg-white ring-1 ring-[#147D78]"
                        : "border-[#E5E7EB] bg-white/70 hover:bg-white"
                    )}
                  >
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                    <div>
                      <span className="block text-xs font-extrabold text-[#101E32]">
                        All Members (Include Area Executives)
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#687586]">
                        Notifies all approved hostel owners and Area Executive
                        Admins.
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetAudience("ONLY_AREA_EXECUTIVES")}
                    className={cn(
                      "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
                      targetAudience === "ONLY_AREA_EXECUTIVES"
                        ? "border-[#147D78] bg-white ring-1 ring-[#147D78]"
                        : "border-[#E5E7EB] bg-white/70 hover:bg-white"
                    )}
                  >
                    <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
                    <div>
                      <span className="block text-xs font-extrabold text-[#101E32]">
                        Only Area Executives
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#687586]">
                        Notifies ONLY Area Executive Admins; normal members do
                        not receive alerts.
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Template Switcher */}
            <div className="border-t border-[#E5E7EB] pt-5">
              <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#101E32]">
                <Palette className="h-4 w-4 text-[#147D78]" />
                <span>Poster Template</span>
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {POSTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplate(tpl.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-bold transition-all cursor-pointer",
                      template === tpl.id
                        ? "border-[#147D78] bg-[#147D78]/10 text-[#101E32] ring-1 ring-[#147D78]"
                        : "border-[#E5E7EB] bg-white text-[#687586] hover:border-[#101E32]/30"
                    )}
                  >
                    <span
                      className={cn("h-4 w-4 shrink-0 rounded-full border-2", tpl.swatch)}
                    />
                    <span>{tpl.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <DocumentDropzone
              kind="passportPhoto"
              label="Custom Logo (Optional)"
              helperText="Defaults to official TNHOA logo if not uploaded"
              value={logoDoc}
              onChange={setLogoDoc}
            />

            <Button type="submit" variant="gold" size="lg" className="w-full">
              <CalendarPlus className="h-4 w-4" />
              <span>Save &amp; Publish Meeting Schedule</span>
            </Button>
          </form>
        </div>

        {/* Right: Live Meeting Poster Preview & Export */}
        <div className="xl:col-span-6">
          <div className="sticky top-28 space-y-4">
            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-[#147D78]">
                Live Meeting Poster Preview
              </p>
              <MeetingPosterCanvas
                showExportActions
                config={{
                  template,
                  customLogoUrl: logoDoc?.previewUrl,
                  meetingTitle: watched.title ?? "",
                  date: watched.date ?? "",
                  time: watched.time ?? "",
                  venue: watched.venue ?? "",
                  address: watched.address ?? "",
                  area: watched.area ?? defaultArea,
                  agenda: posterAgenda,
                  additionalDetails: watched.additionalDetails ?? "",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

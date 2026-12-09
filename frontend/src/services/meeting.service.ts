import type {
  MeetingFormInput,
  OwnerMeetingFormInput,
} from "@/schemas/membership";
import type {
  AdminRole,
  MeetingRecord,
  PosterTemplateId,
} from "@/types/portal";

function parseAgenda(agendaText: string): string[] {
  return agendaText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function inferDistrict(area: string): string {
  if (area === "All Tamil Nadu") return "All Tamil Nadu";
  if (area.includes("–")) return area.split("–")[0].trim();
  return "Chennai";
}

export const meetingService = {
  createMeetingRecord(
    input: MeetingFormInput,
    options: {
      posterTemplate: PosterTemplateId;
      customLogoUrl?: string;
      imageUrl?: string;
      startTime?: string;
      endTime?: string;
      createdByRole: AdminRole;
      createdByName: string;
    }
  ): MeetingRecord {
    const startTime = options.startTime || input.time.split("–")[0]?.trim() || "10:00 AM";
    const endTime = options.endTime || input.time.split("–")[1]?.trim() || "12:30 PM";
    return {
      id: `mtg-${Date.now()}`,
      title: input.title,
      date: input.date,
      startTime,
      endTime,
      time: `${startTime} – ${endTime}`,
      venue: input.venue,
      address: input.address,
      district: inferDistrict(input.area),
      area: input.area,
      description: input.description,
      agenda: parseAgenda(input.agendaText),
      additionalDetails: input.additionalDetails,
      imageUrl: options.imageUrl,
      status: "Upcoming",
      posterTemplate: options.posterTemplate,
      customLogoUrl: options.customLogoUrl,
      expectedCount: 40,
      attendedCount: 0,
      createdByRole: options.createdByRole,
      createdByName: options.createdByName,
      targetAudience: input.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES",
      isMockData: true,
    };
  },

  createOwnerMeetingRecord(
    input: OwnerMeetingFormInput,
    posterTemplate: PosterTemplateId,
    customLogoUrl?: string
  ): MeetingRecord {
    const startTime = input.time.split("–")[0]?.trim() || input.time;
    const endTime = input.time.split("–")[1]?.trim() || "01:00 PM";
    return {
      id: `mtg-owner-${Date.now()}`,
      title: input.title,
      date: input.date,
      startTime,
      endTime,
      time: input.time,
      venue: input.venue,
      address: input.address,
      district: inferDistrict(input.area),
      area: input.area,
      description: input.description,
      agenda: parseAgenda(input.agendaText),
      additionalDetails: input.additionalDetails,
      status: "Upcoming",
      posterTemplate,
      customLogoUrl,
      expectedCount: 25,
      attendedCount: 0,
      createdByRole: "HOSTEL_OWNER",
      createdByName: input.ownerName,
      hostelName: input.hostelName,
      ownerContact: input.contactNumber,
      isMockData: true,
    };
  },
};

import type {
  MeetingFormInput,
  OwnerMeetingFormInput,
} from "@/schemas/membership";
import type {
  AdminRole,
  MeetingRecord,
  PosterTemplateId,
} from "@/types/portal";
import { getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import { apiRequest } from "@/services/api-client";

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

export function meetingTimeForInput(value: string): string {
  const match = /^(\d{1,2}):([0-5]\d)(?:\s*(AM|PM))?$/i.exec(value.trim());
  if (!match) return "";

  let hours = Number(match[1]);
  if (match[3]) {
    if (hours < 1 || hours > 12) return "";
    hours = (hours % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  } else if (hours > 23) {
    return "";
  }

  return `${String(hours).padStart(2, "0")}:${match[2]}`;
}

export function meetingTimeLabel(value: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error("Select a valid meeting time.");

  const hours = Number(match[1]);
  return `${hours % 12 || 12}:${match[2]} ${hours < 12 ? "AM" : "PM"}`;
}

export const meetingService = {
  async uploadLogoFile(file: File): Promise<string> {
    const body = new FormData();
    body.append("file", file);
    const { documentId } = await apiRequest<{ documentId: string }>("/meetings/logo", {
      method: "POST",
      body,
    });
    return documentId;
  },

  async uploadLogo(fileKey: string): Promise<string> {
    const original = await getOriginalFileFromIdb(fileKey);
    if (!original) {
      throw new Error("The selected logo is no longer available. Please upload it again.");
    }
    return this.uploadLogoFile(new File([original.blob], original.fileName, {
      type: original.blob.type,
    }));
  },

  async uploadPoster(fileKey: string): Promise<string> {
    const original = await getOriginalFileFromIdb(fileKey);
    if (!original) {
      throw new Error("The selected poster image is no longer available. Please upload it again.");
    }
    const body = new FormData();
    body.append("file", original.blob, original.fileName);
    const { documentId } = await apiRequest<{ documentId: string }>("/meetings/poster", {
      method: "POST",
      body,
    });
    return documentId;
  },

  deletePoster(documentId: string) {
    return apiRequest<void>(`/meetings/poster/${encodeURIComponent(documentId)}`, {
      method: "DELETE",
    });
  },

  deleteLogo(documentId: string) {
    return apiRequest<void>(`/meetings/logo/${encodeURIComponent(documentId)}`, {
      method: "DELETE",
    });
  },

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
    };
  },
};

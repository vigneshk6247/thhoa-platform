import { apiRequest } from "@/services/api-client";
import type { AttendanceStatus } from "@/types/portal";

export type AttendanceSessionStatus = "NOT_STARTED" | "OPEN" | "CLOSED";
export type AttendanceVerificationMethod = "QR" | "MANUAL" | "LEGACY";

export interface AttendanceMemberSummary {
  id: string;
  memberIdNumber?: string;
  ownerName: string;
  area: string;
  areas: string[];
  hostelName: string;
  membershipNumber?: string;
  membershipStatus: "ACTIVE";
  role?: "MEMBER" | "AREA_ADMIN";
  photoUrl?: string;
}

export interface AttendanceReportItem {
  member: AttendanceMemberSummary;
  attendanceId?: string;
  status: AttendanceStatus;
  checkedInAt?: string;
  verificationMethod?: AttendanceVerificationMethod;
  recordedBy?: { name?: string; role?: string };
  updatedBy?: { name?: string; role?: string };
  manualReason?: string;
}

export interface AttendanceReport {
  session: {
    status: AttendanceSessionStatus;
    startedAt?: string;
    stoppedAt?: string;
  };
  counts: {
    present: number;
    absent: number;
    totalEligible: number;
  };
  areas: string[];
  items: AttendanceReportItem[];
  page?: number;
  limit?: number;
  total?: number;
  pages?: number;
}

export interface AttendanceReportOptions {
  page?: number;
  pageSize?: number;
  query?: string;
  area?: string;
  all?: boolean;
}

export function parseMemberIdFromQr(value: string): string {
  const raw = value.trim();

  if (!raw) {
    throw new Error("Empty QR code. Please scan a valid TNHOA ID card.");
  }

  let identifier = raw;

  if (/^[a-z][a-z\d+.-]*:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);

      identifier =
        url.searchParams.get("memberId") ??
        url.searchParams.get("id") ??
        url.pathname.split("/").filter(Boolean).pop() ??
        "";
    } catch {
      throw new Error("Invalid QR code. Scan a TNHOA member ID card.");
    }
  }

  const normalized = identifier.trim().toUpperCase();

  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(normalized)) {
    throw new Error("Invalid QR code. Scan a TNHOA member ID card.");
  }

  return normalized;
}


const meetingPath = (meetingId: string) =>
  `/meetings/${encodeURIComponent(meetingId)}/attendance`;

export const attendanceService = {
  getReport(meetingId: string, options?: AttendanceReportOptions) {
    const params = new URLSearchParams();
    if (options?.page !== undefined) params.set("page", String(options.page));
    if (options?.pageSize !== undefined) params.set("limit", String(options.pageSize));
    if (options?.query?.trim()) params.set("q", options.query.trim());
    if (options?.area && options.area !== "ALL") params.set("area", options.area);
    if (options?.all) params.set("all", "true");
    const query = params.toString();
    return apiRequest<AttendanceReport>(
      `${meetingPath(meetingId)}/report${query ? `?${query}` : ""}`
    );
  },

  start(meetingId: string) {
    return apiRequest<{ attendanceStatus: "OPEN"; startedAt: string }>(
      `${meetingPath(meetingId)}/start`,
      { method: "POST", body: JSON.stringify({}) }
    );
  },

  stop(meetingId: string) {
    return apiRequest<{ attendanceStatus: "CLOSED"; stoppedAt: string }>(
      `${meetingPath(meetingId)}/stop`,
      { method: "POST", body: JSON.stringify({}) }
    );
  },

  validateMember(meetingId: string, identifier: string) {
    return apiRequest<{ member: AttendanceMemberSummary }>(
      `${meetingPath(meetingId)}/validate`,
      { method: "POST", body: JSON.stringify({ identifier }) }
    );
  },

  checkIn(meetingId: string, identifier: string) {
    return apiRequest<{ attendance: unknown }>(
      `${meetingPath(meetingId)}/check-in`,
      {
        method: "POST",
        body: JSON.stringify({ identifier, confirmIdentity: true }),
      }
    );
  },

  manualCheckIn(meetingId: string, identifier: string, reason: string) {
    return apiRequest<{ attendance: unknown }>(
      `${meetingPath(meetingId)}/manual`,
      {
        method: "POST",
        body: JSON.stringify({ identifier, reason }),
      }
    );
  },

  correctStatus(
    meetingId: string,
    memberId: string,
    status: AttendanceStatus,
    reason: string
  ) {
    return apiRequest<{ attendance: unknown }>(
      `${meetingPath(meetingId)}/${encodeURIComponent(memberId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ status, reason }),
      }
    );
  },
};

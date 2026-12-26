import type { MemberNotification } from "@/types/portal";
import { formatDisplayDate } from "@/lib/portalHelpers";

const DETAIL_FIELDS: Array<[string, string]> = [
  ["memberName", "Member"],
  ["memberIdNumber", "Member ID"],
  ["membershipId", "Membership ID"],
  ["membershipNumber", "Membership ID"],
  ["memberPhone", "Phone"],
  ["memberEmail", "Email"],
  ["hostelName", "Hostel"],
  ["hostelCategory", "Hostel type"],
  ["licenseType", "License type"],
  ["licenseNumber", "License number"],
  ["issueDate", "Issue date"],
  ["expiryDate", "Expiry date"],
  ["validityDate", "Membership valid until"],
  ["daysRemaining", "Days remaining"],
  ["status", "Status"],
  ["membershipStatus", "Membership status"],
  ["reminderStage", "Reminder"],
  ["area", "Area"],
  ["district", "District"],
  ["registrationDate", "Registration date"],
  ["meetingDate", "Meeting date"],
  ["meetingTime", "Meeting time"],
  ["meetingVenue", "Venue"],
  ["attendanceStatus", "Attendance"],
  ["verificationMethod", "Verification"],
  ["recordedByName", "Recorded by"],
  ["checkedInAt", "Checked in"],
  ["manualReason", "Attendance note"],
  ["previousArea", "Previous area"],
];

function formatDetail(key: string, value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    if (!text) return null;
    if (/(date|at)$/i.test(key) && /^\d{4}-\d{2}-\d{2}/.test(text)) {
      return formatDisplayDate(text) || text;
    }
    return text.replace(/_/g, " ");
  }
  if (Array.isArray(value)) {
    const items = value.filter((item): item is string => typeof item === "string");
    return items.length ? items.join(", ") : null;
  }
  return null;
}

export function NotificationDetails({
  notification,
  excludeKeys = [],
}: {
  notification: MemberNotification;
  excludeKeys?: string[];
}) {
  const metadata = notification.notificationMetadata ?? {};
  const values: Array<{ key: string; label: string; value: string }> = [];
  for (const [key, label] of DETAIL_FIELDS) {
    if (excludeKeys.includes(key)) continue;
    if (key === "membershipNumber" && metadata.membershipId) continue;
    const value = formatDetail(key, metadata[key]);
    if (value) values.push({ key, label, value });
  }
  if (!values.length) return null;

  return (
    <dl className="mt-3 grid gap-2 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
      {values.map((entry) => (
        <div key={entry.key} className="min-w-0">
          <dt className="text-[11px] text-[#687586]">{entry.label}</dt>
          <dd className="mt-0.5 break-words font-semibold text-[#101E32]">
            {entry.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

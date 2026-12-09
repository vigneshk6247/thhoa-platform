import type { MemberNotification } from "@/types/portal";

export const mockNotifications: MemberNotification[] = [
  {
    id: "notif-omr-meeting-1",
    title: "New Area Meeting Scheduled: Thoraipakkam & OMR Zonal Compliance Review Meeting",
    message:
      "Scheduled on 2026-12-20 (10:30 AM – 01:00 PM) at TNHOA Registered Office Conference Hall.",
    timestamp: "2 hours ago",
    notificationDate: "2026-12-08",
    read: false,
    type: "info",
    area: "Chennai – Thoraipakkam / OMR",
    meetingId: "mtg-omr-zonal-1",
    meetingTitle: "Thoraipakkam & OMR Zonal Compliance Review Meeting",
    meetingDescription:
      "Monthly zonal review covering Single Window licensing renewals, CCTV & resident register audits, and local civic coordination.",
    meetingDate: "2026-12-20",
    meetingTime: "10:30 AM – 01:00 PM",
    meetingVenue:
      "TNHOA Registered Office Conference Hall, No. 43, Annai Indira Nagar, Thoraipakkam, Chennai – 600097",
  },
  {
    id: "notif-omr-meeting-completed",
    title: "Meeting Summary: OMR Fire Safety & Police Verification Drive",
    message:
      "Thank you to all OMR branch owners who participated on 2026-11-14 at Thoraipakkam Community Welfare Centre.",
    timestamp: "3 weeks ago",
    notificationDate: "2026-11-15",
    read: true,
    type: "success",
    area: "Chennai – Thoraipakkam / OMR",
    meetingId: "mtg-omr-safety-completed",
    meetingTitle: "OMR Fire Safety & Police Verification Drive (Completed)",
    meetingDescription:
      "Area-level briefing on fire extinguisher readiness and digital resident verification logs.",
    meetingDate: "2026-11-14",
    meetingTime: "02:30 PM – 05:00 PM",
    meetingVenue:
      "Thoraipakkam Community Welfare Centre, No. 14, OMR Service Lane, Thoraipakkam",
  },
  {
    id: "notif-sholinganallur-1",
    title: "New Area Meeting Scheduled: Sholinganallur Safety & Fire Norm Workshop",
    message:
      "Scheduled on 2026-12-28 (03:00 PM – 05:30 PM) at IT Corridor Community Hall, Sholinganallur.",
    timestamp: "1 day ago",
    notificationDate: "2026-12-07",
    read: false,
    type: "info",
    area: "Chennai – Sholinganallur",
    meetingId: "mtg-sholinganallur-2",
    meetingTitle: "Sholinganallur Safety & Fire Norm Workshop",
    meetingDescription:
      "Focused awareness session on fire safety equipment readiness, kitchen hygiene protocols, and electricity tariff uniformity.",
    meetingDate: "2026-12-28",
    meetingTime: "03:00 PM – 05:30 PM",
    meetingVenue:
      "IT Corridor Community Hall, Plot 12, Rajiv Gandhi Salai (OMR), Sholinganallur",
  },
];

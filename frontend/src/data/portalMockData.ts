import { mockAreas } from "./mockAreas";
import { mockAdminAccounts, mockAreaExecutives } from "./mockAreaExecutives";
import { mockDistricts } from "./mockDistricts";
import { mockMeetings } from "./mockMeetings";
import { mockMembers } from "./mockMembers";
import { mockNotifications } from "./mockNotifications";
import type { AttendanceRecord, HostelRecord } from "@/types/portal";

export const ANNUAL_DEMO_MEMBERSHIP_FEE = 3000;

export const tnHostelAreas = mockAreas.map((a) => a.name);

export const seedDistricts = mockDistricts;
export const seedAreas = mockAreas;
export const seedDemoMembers = mockMembers;
export const seedMeetings = mockMeetings;
export const seedAdminUsers = mockAdminAccounts;
export const seedAreaAdmins = mockAreaExecutives;
export const seedNotifications = mockNotifications;

export const seedHostels: HostelRecord[] = [
  {
    id: "hst-demo-1",
    ownerId: "member-demo-approved",
    name: "Sri Sai Tech Living Hostel — Block A",
    bedCapacity: 120,
    area: "Chennai – Thoraipakkam / OMR",
    address: "No. 18, OMR Service Road, Thoraipakkam, Chennai",
    pinCode: "600097",
    contactNumber: "+91 98401 11223",
    additionalInfo:
      "Men's IT working professionals hostel with CCTV, biometric access, and Single Window license compliance.",
    buildingPhotoUrl: "/images/tem1.png",
    nameBoardPhotoUrl: "/images/post1.jpeg",
    createdAt: "2026-11-19T15:30:00.000Z",
    updatedAt: "2026-11-19T15:30:00.000Z",
  },
  {
    id: "hst-demo-2",
    ownerId: "member-demo-approved",
    name: "Sri Sai Executive PG — Thoraipakkam Branch 2",
    bedCapacity: 84,
    area: "Chennai – Thoraipakkam / OMR",
    address: "No. 42, Annai Indira Nagar Main Road, Thoraipakkam, Chennai",
    pinCode: "600097",
    contactNumber: "+91 98401 11224",
    additionalInfo:
      "Two & three-sharing rooms for IT employees within Thoraipakkam registered zone.",
    buildingPhotoUrl: "/images/tn-3.png",
    nameBoardPhotoUrl: "/images/post2.jpeg",
    createdAt: "2026-11-24T11:00:00.000Z",
    updatedAt: "2026-11-24T11:00:00.000Z",
  },
];

export const seedAttendanceRecords: AttendanceRecord[] = [
  {
    meetingId: "mtg-omr-zonal-1",
    memberId: "member-demo-approved",
    memberName: "K. Manikandan",
    hostelName: "Sri Sai Tech Living Hostel",
    area: "Chennai – Thoraipakkam / OMR",
    status: "PRESENT",
  },
  {
    meetingId: "mtg-omr-zonal-1",
    memberId: "member-suresh-omr",
    memberName: "R. Suresh",
    hostelName: "Suresh Executive Mens PG",
    area: "Chennai – Thoraipakkam / OMR",
    status: "PRESENT",
  },
  {
    meetingId: "mtg-omr-safety-completed",
    memberId: "member-demo-approved",
    memberName: "K. Manikandan",
    hostelName: "Sri Sai Tech Living Hostel",
    area: "Chennai – Thoraipakkam / OMR",
    status: "PRESENT",
  },
  {
    meetingId: "mtg-sholinganallur-2",
    memberId: "member-demo-pending",
    memberName: "P. Lakshmi",
    hostelName: "Lakshmi Ladies Residency",
    area: "Chennai – Sholinganallur",
    status: "EXPECTED",
  },
  {
    meetingId: "mtg-statewide-agm-3",
    memberId: "member-demo-approved",
    memberName: "K. Manikandan",
    hostelName: "Sri Sai Tech Living Hostel",
    area: "Chennai – Thoraipakkam / OMR",
    status: "EXPECTED",
  },
];

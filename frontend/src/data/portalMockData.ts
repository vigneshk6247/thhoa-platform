import { attachSeedLicenses } from "./mockLicenses";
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
export const seedDemoMembers = attachSeedLicenses(mockMembers);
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
    district: "Chennai",
    area: "Chennai – Thoraipakkam / OMR",
    address: "No. 18, OMR Service Road, Thoraipakkam, Chennai",
    pinCode: "600097",
    contactNumber: "+91 98401 11223",
    additionalInfo:
      "Men's IT working professionals hostel with CCTV, biometric access, and statutory license compliance.",
    buildingPhotoUrl: "/images/tem1.png",
    nameBoardPhotoUrl: "/images/post1.jpeg",
    registrationStatus: "APPROVED",
    certificateNumber: "TN001-OMR-A",
    registeredDate: "2026-11-19",
    isPrimaryBranch: true,
    createdAt: "2026-11-19T15:30:00.000Z",
    updatedAt: "2026-11-19T15:30:00.000Z",
  },
  {
    id: "hst-demo-2",
    ownerId: "member-demo-approved",
    name: "Sri Sai Executive PG — Thoraipakkam Branch 2",
    bedCapacity: 84,
    district: "Chennai",
    area: "Chennai – Thoraipakkam / OMR",
    address: "No. 42, Annai Indira Nagar Main Road, Thoraipakkam, Chennai",
    pinCode: "600097",
    contactNumber: "+91 98401 11224",
    additionalInfo:
      "Two & three-sharing rooms for IT employees within Thoraipakkam registered zone.",
    buildingPhotoUrl: "/images/tn-3.png",
    nameBoardPhotoUrl: "/images/post2.jpeg",
    registrationStatus: "ACTIVE",
    certificateNumber: "TN001-OMR-A",
    registeredDate: "2026-11-24",
    isPrimaryBranch: false,
    createdAt: "2026-11-24T11:00:00.000Z",
    updatedAt: "2026-11-24T11:00:00.000Z",
  },
  {
    id: "hst-abc-1",
    ownerId: "member-abc-owner",
    name: "ABC Hostel Main",
    bedCapacity: 110,
    district: "Chennai",
    area: "Chennai – Thoraipakkam / OMR",
    address: "No. 12, OMR IT Corridor, Thoraipakkam, Chennai",
    pinCode: "600097",
    contactNumber: "+91 98400 77110",
    additionalInfo: "Primary Chennai flagship men's hostel branch under TN017.",
    buildingPhotoUrl: "/images/tem1.png",
    nameBoardPhotoUrl: "/images/post1.jpeg",
    registrationStatus: "APPROVED",
    certificateNumber: "TN017-OMR-A",
    registeredDate: "2026-11-12",
    isPrimaryBranch: true,
    createdAt: "2026-11-12T14:00:00.000Z",
    updatedAt: "2026-11-12T14:00:00.000Z",
  },
  {
    id: "hst-abc-2",
    ownerId: "member-abc-owner",
    name: "ABC Hostel Branch 2",
    bedCapacity: 90,
    district: "Chengalpattu",
    area: "Chengalpattu – Guduvanchery",
    address: "Plot 24, GST Road IT Corridor, Guduvanchery, Chengalpattu",
    pinCode: "603202",
    contactNumber: "+91 98400 77112",
    additionalInfo: "Additional Chengalpattu branch under existing membership TN017.",
    buildingPhotoUrl: "/images/tn-3.png",
    nameBoardPhotoUrl: "/images/post2.jpeg",
    paymentRef: "TNHOA-TXN-896201",
    feePaid: 3000,
    registrationStatus: "ACTIVE",
    certificateNumber: "TN017-GDV-B",
    registeredDate: "2026-11-20",
    isPrimaryBranch: false,
    createdAt: "2026-11-20T10:30:00.000Z",
    updatedAt: "2026-11-20T10:30:00.000Z",
  },
  {
    id: "hst-abc-3",
    ownerId: "member-abc-owner",
    name: "ABC Hostel Branch 3",
    bedCapacity: 76,
    district: "Kanchipuram",
    area: "Kanchipuram – Kanchipuram Town",
    address: "No. 88, Collectorate Bypass Road, Kanchipuram",
    pinCode: "631501",
    contactNumber: "+91 98400 77113",
    additionalInfo: "Additional Kanchipuram branch under existing membership TN017.",
    buildingPhotoUrl: "/images/tem1.png",
    nameBoardPhotoUrl: "/images/post1.jpeg",
    paymentRef: "TNHOA-TXN-896390",
    feePaid: 3000,
    registrationStatus: "ACTIVE",
    certificateNumber: "TN017-KPM-C",
    registeredDate: "2026-12-01",
    isPrimaryBranch: false,
    createdAt: "2026-12-01T11:15:00.000Z",
    updatedAt: "2026-12-01T11:15:00.000Z",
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

import { mockAreas } from "./mockAreas";
import { mockAdminAccounts, mockAreaExecutives } from "./mockAreaExecutives";
import { mockDistricts } from "./mockDistricts";
import { mockMeetings } from "./mockMeetings";
import { mockMembers } from "./mockMembers";
import { mockNotifications } from "./mockNotifications";
import type { AttendanceRecord, HostelRecord } from "@/types/portal";

export const ANNUAL_DEMO_MEMBERSHIP_FEE = 3000;
export const ELITE_DEMO_MEMBERSHIP_FEE = 20000;

export const tnHostelAreas = mockAreas.map((a) => a.name);

export const seedDistricts = mockDistricts;
export const seedAreas = mockAreas;
export const seedDemoMembers = mockMembers;
export const seedMeetings = mockMeetings;
export const seedAdminUsers = mockAdminAccounts;
export const seedAreaAdmins = mockAreaExecutives;
export const seedNotifications = mockNotifications;

export const seedHostels: HostelRecord[] = [];
export const seedAttendanceRecords: AttendanceRecord[] = [];

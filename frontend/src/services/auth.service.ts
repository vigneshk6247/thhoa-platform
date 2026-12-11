import { seedAdminUsers } from "@/data/portalMockData";
import type { AdminUser, AreaAdminAssignment, MemberAccount } from "@/types/portal";

const OFFICIAL_ADMIN_PASSWORDS: Record<string, string> = {
  "treasurer@tnhoa.in": "Treasurer@2026",
  "president@tnhoa.in": "Admin@2026",
  "secretary@tnhoa.in": "Admin@2026",
  "vp.srinivasalu@tnhoa.in": "Admin@2026",
  "vp.laka@tnhoa.in": "Admin@2026",
  "js.chinnaraja@tnhoa.in": "Admin@2026",
  "js.subbarayan@tnhoa.in": "Admin@2026",
};

/**
 * Frontend-only authentication service.
 * Keeps credential verification strictly in memory — never writes plaintext
 * passwords or Aadhaar/document bytes to localStorage or sessionStorage.
 */
export const authService = {
  async authenticateMember(
    email: string,
    password: string,
    members: MemberAccount[],
    inMemoryCredentials: Map<string, string>
  ): Promise<{ ok: true; member: MemberAccount } | { ok: false; error: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const member = members.find(
      (m) => m.email.trim().toLowerCase() === normalizedEmail
    );

    if (!member) {
      return {
        ok: false,
        error:
          "No registered member account found for this email. Please complete New Member registration first.",
      };
    }

    const expectedPassword = inMemoryCredentials.get(normalizedEmail);

    if (!expectedPassword) {
      return {
        ok: false,
        error:
          "For security in frontend-only mode, session passwords are kept in memory for the current session. Please register a new account or sign in during the active session.",
      };
    }

    if (password !== expectedPassword) {
      return {
        ok: false,
        error: "Invalid password. Please verify your password and try again.",
      };
    }

    return { ok: true, member };
  },

  async authenticateAdmin(
    email: string,
    password: string,
    areaExecutives: AreaAdminAssignment[] = [],
    inMemoryCredentials?: Map<string, string>
  ): Promise<{ ok: true; admin: AdminUser } | { ok: false; error: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const officialAdmin = seedAdminUsers.find(
      (a) => a.email.trim().toLowerCase() === normalizedEmail
    );

    if (officialAdmin) {
      if (OFFICIAL_ADMIN_PASSWORDS[normalizedEmail] !== password) {
        return {
          ok: false,
          error: "Incorrect administrator password.",
        };
      }
      return { ok: true, admin: officialAdmin };
    }

    const exec = areaExecutives.find(
      (e) => e.email.trim().toLowerCase() === normalizedEmail && e.active
    );
    if (exec) {
      const memberPassword = inMemoryCredentials?.get(normalizedEmail);
      const validPassword =
        password === "AreaAdmin@2026" ||
        (memberPassword !== undefined && password === memberPassword);

      if (!validPassword) {
        return {
          ok: false,
          error:
            "Incorrect Area Admin password. Use your member password or AreaAdmin@2026.",
        };
      }
      const assignedAreas =
        exec.assignedAreas && exec.assignedAreas.length > 0
          ? exec.assignedAreas
          : [exec.assignedArea];
      return {
        ok: true,
        admin: {
          id: exec.id,
          name: exec.name,
          email: exec.email,
          phone: exec.phone,
          photo: exec.photo,
          role: "AREA_ADMIN",
          designation: "Area Admin",
          assignedDistrict: exec.assignedDistrict,
          assignedDistricts: exec.assignedDistricts,
          assignedArea: exec.assignedArea,
          assignedAreas,
          subscriptionTier: "ELITE_LIFETIME",
          title: `Area Executive Admin — ${assignedAreas.join(", ")}`,
        },
      };
    }

    return {
      ok: false,
      error:
        "Unrecognized administrator email. Use an official TNHOA Super Admin (Treasurer), Admin (President / Secretary / VP / Joint Secretary), or assigned Area Admin email.",
    };
  },

  getDemoOwnerAccountsHint(): Array<{
    email: string;
    password: string;
    label: string;
  }> {
    return [];
  },

  getDemoAdminAccountsHint() {
    return seedAdminUsers.map((a) => ({
      id: a.id,
      name: a.name,
      email: a.email,
      password: OFFICIAL_ADMIN_PASSWORDS[a.email] ?? "Admin@2026",
      role: a.role,
      designation: a.designation ?? a.title,
      memberIdNumber: a.memberIdNumber ?? "",
      title: a.title,
    }));
  },
};

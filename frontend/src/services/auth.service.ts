import { seedAdminUsers, seedDemoMembers } from "@/data/portalMockData";
import type { AdminUser, AreaAdminAssignment, MemberAccount } from "@/types/portal";

const DEMO_OWNER_PASSWORDS: Record<string, string> = {
  "approved.owner@tnhoa-demo.in": "Tnhoa@2026",
  "pending.owner@tnhoa-demo.in": "Tnhoa@2026",
  "murugan.cgl@tnhoa-demo.in": "Tnhoa@2026",
  "r.suresh@tnhoa-demo.in": "Tnhoa@2026",
};

const DEMO_ADMIN_PASSWORDS: Record<string, string> = {
  "area.omr@tnhoa-demo.in": "AreaAdmin@2026",
  "area.sholinganallur@tnhoa-demo.in": "AreaAdmin@2026",
  "superadmin@tnhoa-demo.in": "SuperAdmin@2026",
};

/**
 * Frontend-only demo authentication service.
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
          "No registered member account found for this email in the current demo session. Please sign up or use a demo owner account.",
      };
    }

    const expectedPassword =
      inMemoryCredentials.get(normalizedEmail) ??
      DEMO_OWNER_PASSWORDS[normalizedEmail];

    if (!expectedPassword) {
      return {
        ok: false,
        error:
          "For security in demo mode, newly created passwords are held in memory only for the active session. Please register again or use the Demo Owner quick sign-in.",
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
    const seededAdmin = seedAdminUsers.find(
      (a) => a.email.trim().toLowerCase() === normalizedEmail
    );

    if (seededAdmin) {
      if (DEMO_ADMIN_PASSWORDS[normalizedEmail] !== password) {
        return {
          ok: false,
          error: "Incorrect admin password.",
        };
      }
      return { ok: true, admin: seededAdmin };
    }

    const exec = areaExecutives.find(
      (e) => e.email.trim().toLowerCase() === normalizedEmail && e.active
    );
    if (exec) {
      const memberPassword =
        inMemoryCredentials?.get(normalizedEmail) ??
        DEMO_OWNER_PASSWORDS[normalizedEmail];
      const validPassword =
        password === "AreaAdmin@2026" ||
        (memberPassword !== undefined && password === memberPassword);

      if (!validPassword) {
        return {
          ok: false,
          error:
            "Incorrect admin password. Use your member password or AreaAdmin@2026.",
        };
      }
      return {
        ok: true,
        admin: {
          id: exec.id,
          name: exec.name,
          email: exec.email,
          phone: exec.phone,
          photo: exec.photo,
          role: "AREA_ADMIN",
          assignedDistrict: exec.assignedDistrict,
          assignedArea: exec.assignedArea,
          title: `Area Executive Admin — ${exec.assignedArea}`,
        },
      };
    }

    return {
      ok: false,
      error:
        "Unrecognized admin email. Use one of the listed Area Executive Admin or Super Admin demo credentials.",
    };
  },

  getDemoOwnerAccountsHint() {
    const priorityIds = [
      "member-demo-approved",
      "member-demo-pending",
      "member-murugan-guduvanchery",
    ];
    return priorityIds
      .map((id) => seedDemoMembers.find((m) => m.id === id))
      .filter((m): m is MemberAccount => Boolean(m))
      .map((m) => ({
        email: m.email,
        password: DEMO_OWNER_PASSWORDS[m.email] ?? "Tnhoa@2026",
        label:
          m.membershipStatus === "ACTIVE"
            ? "Approved Member"
            : m.membershipStatus === "REJECTED"
              ? "Rejected Member"
              : "Pending Member",
      }));
  },

  getDemoAdminAccountsHint() {
    return seedAdminUsers.map((a) => ({
      email: a.email,
      password: DEMO_ADMIN_PASSWORDS[a.email] ?? "AreaAdmin@2026",
      role: a.role,
      title: a.title,
    }));
  },
};

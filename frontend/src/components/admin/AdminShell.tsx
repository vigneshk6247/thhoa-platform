"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Award,
  Bell,
  Building2,
  Calendar,
  CheckSquare,
  Crown,
  Eye,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Shield,
  ShieldAlert,
  User,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { computeAreaDocEffectiveStatus } from "@/services/areaDocument.service";
import { computeMemberLicenseStats } from "@/lib/licenseHelpers";
import {
  filterMembersByAreas,
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  getScopedAdminNotifications,
} from "@/lib/portalHelpers";
import { associationConfig } from "@/data/association";
import { seedAdminUsers } from "@/data/portalMockData";
import type { AdminRole, AdminUser } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  title: string;
  subtitle: string;
  requiredRole?: AdminRole | AdminRole[];
  children: React.ReactNode;
}

export function AdminShell({
  title,
  subtitle,
  requiredRole,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeAdmin,
    areaAdmins,
    switchDemoAdminRole,
    signOutAdmin,
    members,
    notifications,
    areaAdminDocuments,
  } = usePortal();

  const pendingCount = members.filter(
    (m) => m.applicationStatus === "PENDING_APPROVAL"
  ).length;

  const scopedNotifs = getScopedAdminNotifications(notifications, activeAdmin);
  const unreadNotifCount = scopedNotifs.filter((n) => !n.read).length;

  const assignedAreas = getAdminAssignedAreas(activeAdmin);
  const assignedAreaLabel = formatAdminAssignedAreas(activeAdmin);
  const statewideLicenseStats = computeMemberLicenseStats(members);
  const pendingAreaDocsCount = areaAdminDocuments.filter(
    (d) => computeAreaDocEffectiveStatus(d) === "PENDING"
  ).length;
  const myAreaDocsAttentionCount = activeAdmin
    ? areaAdminDocuments.filter((d) => {
        const isMine =
          d.areaAdminId === activeAdmin.id ||
          d.areaAdminEmail.trim().toLowerCase() ===
            activeAdmin.email.trim().toLowerCase();
        if (!isMine) return false;
        const eff = computeAreaDocEffectiveStatus(d);
        return eff === "EXPIRED" || eff === "REJECTED";
      }).length
    : 0;
  const areaLicenseStats = computeMemberLicenseStats(
    assignedAreas.length > 0
      ? filterMembersByAreas(members, assignedAreas)
      : []
  );

  type NavEntry = {
    label: string;
    href: string;
    icon: LucideIcon;
    badge?: number;
  };

  const superAdminNav: NavEntry[] = [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    {
      label: "Membership Approvals",
      href: "/admin/approvals",
      icon: CheckSquare,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { label: "All Members", href: "/admin/members", icon: Users },
    { label: "Hostels Directory", href: "/admin/hostels", icon: Building2 },
    {
      label: "License Management",
      href: "/admin/licenses",
      icon: FileSpreadsheet,
      badge:
        statewideLicenseStats.pendingFirstTimeApprovals + pendingAreaDocsCount > 0
          ? statewideLicenseStats.pendingFirstTimeApprovals + pendingAreaDocsCount
          : undefined,
    },
    { label: "District & Area Management", href: "/admin/areas", icon: MapPin },
    {
      label: "Area Executive Admins",
      href: "/admin/executives",
      icon: UserCog,
    },
    { label: "Meetings", href: "/admin/meetings", icon: Calendar },
    {
      label: "Notifications",
      href: "/admin/notifications",
      icon: Bell,
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
    },
    {
      label: "Certificates & ID Cards",
      href: "/admin/certificates",
      icon: Award,
    },
    { label: "Subscription", href: "/admin/subscription", icon: Crown },
  ];

  const areaAdminNav: NavEntry[] = [
    { label: "Dashboard", href: "/admin/area/dashboard", icon: LayoutDashboard },
    { label: "Area Members", href: "/admin/area/members", icon: Users },
    { label: "My Hostels", href: "/admin/area/hostels", icon: Building2 },
    {
      label: "My Documents",
      href: "/admin/area/documents",
      icon: FileText,
      badge:
        myAreaDocsAttentionCount > 0 ? myAreaDocsAttentionCount : undefined,
    },
    {
      label: "License Management",
      href: "/admin/area/licenses",
      icon: FileSpreadsheet,
      badge:
        areaLicenseStats.pendingRenewalApprovals > 0
          ? areaLicenseStats.pendingRenewalApprovals
          : undefined,
    },
    { label: "Meetings", href: "/admin/area/meetings", icon: Calendar },
    {
      label: "Notifications",
      href: "/admin/area/notifications",
      icon: Bell,
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
    },
    { label: "Subscription", href: "/admin/area/subscription", icon: Crown },
    { label: "Profile", href: "/admin/area/profile", icon: User },
  ];

  const handleLogout = () => {
    signOutAdmin();
    toast.info("Signed out of Admin Portal.");
    router.push("/admin/login");
  };

  if (!activeAdmin) {
    return (
      <section className="flex min-h-screen items-center bg-[#0B1728] py-16">
        <Container className="max-w-xl">
          <div className="rounded-3xl border border-white/15 bg-white p-8 text-center shadow-2xl sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#101E32] text-[#D6A94F]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-heading text-2xl font-extrabold text-[#101E32]">
              Admin Authentication Required
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#687586]">
              This standalone Admin Panel is strictly separated from the public
              website and member login. Sign in as a demo Super Admin or Area
              Executive Admin to continue.
            </p>
            <div className="mt-7 flex justify-center gap-3">
              <Button asChild variant="gold" size="lg">
                <Link href="/admin/login">Go to Admin Login</Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const isSuper = activeAdmin.role === "SUPER_ADMIN";
  const isReadOnlyAdmin = activeAdmin.role === "ADMIN";
  const isStatewide = isSuper || isReadOnlyAdmin;
  const navItems = isStatewide ? superAdminNav : areaAdminNav;

  // Build available demo roles for instant switching
  const demoRoleOptions: AdminUser[] = [
    ...seedAdminUsers, // Super Admin (Treasurer) + Official Admins
    ...areaAdmins
      .filter((a) => a.active)
      .map((exec) => ({
        id: exec.id,
        name: exec.name,
        email: exec.email,
        phone: exec.phone,
        photo: exec.photo,
        role: "AREA_ADMIN" as const,
        assignedDistrict: exec.assignedDistrict,
        assignedDistricts: exec.assignedDistricts,
        assignedArea: exec.assignedArea,
        assignedAreas: getAdminAssignedAreas(exec),
        subscriptionTier: "ELITE_LIFETIME" as const,
        title: `Area Executive Admin — ${formatAdminAssignedAreas(exec)}`,
      })),
  ];

  const handleRoleSwitch = (adminId: string) => {
    const nextAdmin = demoRoleOptions.find((a) => a.id === adminId);
    if (!nextAdmin) return;
    switchDemoAdminRole(nextAdmin);
    toast.success(`Switched view to ${nextAdmin.title}`);
    if (nextAdmin.role === "SUPER_ADMIN" || nextAdmin.role === "ADMIN") {
      router.push("/admin/dashboard");
    } else {
      router.push("/admin/area/dashboard");
    }
  };

  const allowedRoles = requiredRole
    ? Array.isArray(requiredRole)
      ? requiredRole
      : [requiredRole]
    : null;
  const roleMismatch = allowedRoles
    ? !allowedRoles.includes(activeAdmin.role)
    : false;

  return (
    <div className="min-h-screen bg-[#EEF1F5]">
      {/* Standalone Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1728] text-white">
        <div className="mx-auto flex min-h-16 max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1">
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                width={32}
                height={32}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="block font-heading text-sm font-extrabold leading-tight">
                TNHOA Admin Panel
              </span>
              <span className="block text-[11px] text-[#D6A94F]">
                {isSuper
                  ? "Statewide Super Admin"
                  : isReadOnlyAdmin
                    ? `${activeAdmin.designation || "Admin"} — Read-Only`
                    : `Area Executive — ${assignedAreaLabel || activeAdmin.assignedArea}`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Admin Notification Bell */}
            <Link
              href={
                isStatewide ? "/admin/notifications" : "/admin/area/notifications"
              }
              aria-label="Admin notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-white transition-colors hover:bg-white/15"
            >
              <Bell className="h-4 w-4 text-[#D6A94F]" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#147D78] px-1 text-[10px] font-bold text-white">
                  {unreadNotifCount}
                </span>
              )}
            </Link>

            {/* Demo Role Switcher */}
            <label className="sr-only" htmlFor="demo-role-switcher">
              Switch Demo Admin Role
            </label>
            <select
              id="demo-role-switcher"
              value={activeAdmin.id}
              onChange={(e) => handleRoleSwitch(e.target.value)}
              className="h-9 max-w-[230px] rounded-lg border border-white/20 bg-[#182C45] px-2.5 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A94F]"
            >
              {demoRoleOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.role === "SUPER_ADMIN"
                    ? `Super Admin: ${opt.designation || opt.name}`
                    : opt.role === "ADMIN"
                      ? `Admin (${opt.designation || opt.name}) — Read-Only`
                      : `Area Admin: ${opt.name} (${formatAdminAssignedAreas(opt)})`}
                </option>
              ))}
            </select>

            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15 md:inline-flex"
            >
              <span>Public Website</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500/80 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <section className="py-8 sm:py-10">
        <Container>
          <div className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-[#D6A94F]/35 bg-[#101E32] p-6 text-white shadow-md sm:flex-row sm:items-center sm:px-8">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                  <Shield className="h-3.5 w-3.5" />
                  TNHOA Administration (Demo)
                </span>
                <Badge
                  variant={
                    isSuper
                      ? "goldSolid"
                      : isReadOnlyAdmin
                        ? "lightOutline"
                        : "teal"
                  }
                >
                  {isSuper
                    ? "SUPER ADMIN"
                    : isReadOnlyAdmin
                      ? "ADMIN • READ-ONLY"
                      : "AREA EXECUTIVE ADMIN"}
                </Badge>
              </div>
              <h1 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
            </div>

            <div className="text-left sm:text-right text-xs text-slate-300">
              <p className="font-semibold text-white">{activeAdmin.name}</p>
              <p>{activeAdmin.title}</p>
              <p className="text-[#D6A94F]">Scope: {activeAdmin.assignedArea}</p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-3">
              <nav
                aria-label="Admin Navigation"
                className="rounded-3xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs"
              >
                <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href ||
                      (item.href === "/admin/meetings" &&
                        pathname.startsWith("/admin/meetings"));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                          isActive
                            ? "bg-[#101E32] text-white"
                            : "text-[#172B43] hover:bg-[#F4F2ED]"
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-[#D6A94F]" : "text-[#147D78]"
                            )}
                          />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span className="rounded-full bg-[#D6A94F] px-2 py-0.5 text-[10px] font-bold text-[#101E32]">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 lg:mt-2 lg:border-t lg:border-[#E5E7EB] lg:pt-3 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </nav>
            </aside>

            <div className="lg:col-span-9">
              {roleMismatch ? (
                <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                  <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
                  <h2 className="mt-4 font-heading text-xl font-extrabold text-[#101E32]">
                    Access Restricted for Current Role
                  </h2>
                  <p className="mt-2 text-sm text-[#687586]">
                    {isStatewide
                      ? "This route is scoped to Area Executive Admins. Use the statewide admin dashboard or switch role above."
                      : "Area Executive Admins only have access to their assigned area's dashboard, area members, meetings, notifications, and profile."}
                  </p>
                  <div className="mt-6">
                    <Button asChild variant="gold">
                      <Link
                        href={
                          isStatewide
                            ? "/admin/dashboard"
                            : "/admin/area/dashboard"
                        }
                      >
                        Return to{" "}
                        {isStatewide ? "Admin" : "Area Admin"} Dashboard
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {isReadOnlyAdmin && (
                    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#147D78]/30 bg-white px-4 py-3 text-xs text-[#172B43] shadow-2xs">
                      <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                      <div>
                        <p className="font-bold text-[#101E32]">
                          Admin Read-Only Access ({activeAdmin.designation || activeAdmin.title})
                        </p>
                        <p className="mt-0.5 text-[#687586]">
                          You have full view access across all TNHOA association records, receive all system notifications, and can schedule meetings. Editing, approving, rejecting, suspending, or deleting records is reserved for the Super Admin (Treasurer).
                        </p>
                      </div>
                    </div>
                  )}
                  {children}
                </>
              )}
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

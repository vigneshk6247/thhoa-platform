"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Award,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  CheckSquare,
  Crown,
  Eye,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Shield,
  ShieldAlert,
  User,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { computeAreaDocEffectiveStatus } from "@/services/areaDocument.service";
import { AdminProfileAvatar } from "@/components/admin/AdminProfileAvatar";
import { computeMemberLicenseStats } from "@/lib/licenseHelpers";
import {
  filterMembersByAreas,
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  getScopedAdminNotifications,
} from "@/lib/portalHelpers";
import type { AdminRole } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { associationConfig } from "@/data/association";
import Image from "next/image";

function isRouteActive(pathname: string, href: string) {
  const currentPath = pathname.replace(/\/+$/, "") || "/";
  const targetPath = href.replace(/\/+$/, "") || "/";
  return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
}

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
    isRestoringSession,
    signOutAdmin,
    members,
    notifications,
    areaAdminDocuments,
  } = usePortal();

  const pendingCount = members.filter(
    (member) => member.membershipStatus === "PENDING",
  ).length;

  const scopedNotifs = getScopedAdminNotifications(notifications, activeAdmin);
  const unreadNotifCount = scopedNotifs.filter((n) => !n.read).length;

  const assignedAreas = getAdminAssignedAreas(activeAdmin);
  const assignedAreaLabel = formatAdminAssignedAreas(activeAdmin);
  const statewideLicenseStats = computeMemberLicenseStats(members);
  const pendingAreaDocsCount = areaAdminDocuments.filter(
    (d) => computeAreaDocEffectiveStatus(d) === "PENDING",
  ).length;
  const areaLicenseStats = computeMemberLicenseStats(
    assignedAreas.length > 0
      ? filterMembersByAreas(members, assignedAreas)
      : [],
  );

  type NavEntry = {
    label: string;
    href: string;
    icon: LucideIcon;
    badge?: number;
    group?: "Self" | "Management Tools";
  };

  const [expandedAreaGroups, setExpandedAreaGroups] = useState<
    Record<"Self" | "Management Tools", boolean>
  >({ Self: true, "Management Tools": true });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const superAdminNav: NavEntry[] = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    {
      label: "Membership Approvals",
      href: "/approvals",
      icon: CheckSquare,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { label: "All Members", href: "/members", icon: Users },
    { label: "Hostels Directory", href: "/hostels", icon: Building2 },
    {
      label: "License Management",
      href: "/licenses",
      icon: FileSpreadsheet,
      badge:
        statewideLicenseStats.pendingFirstTimeApprovals + pendingAreaDocsCount >
        0
          ? statewideLicenseStats.pendingFirstTimeApprovals +
            pendingAreaDocsCount
          : undefined,
    },
    { label: "Area Management", href: "/areas", icon: MapPin },
    {
      label: "Admin Management",
      href: "/executives",
      icon: UserCog,
    },
    { label: "Meetings", href: "/meetings", icon: Calendar },
    {
      label: "Notifications",
      href: "/notifications",
      icon: Bell,
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
    },
    {
      label: "Public Content",
      href: "/content",
      icon: FileText,
    },
    {
      label: "Certificates & ID Cards",
      href: "/certificates",
      icon: Award,
    },
    ...(activeAdmin?.role === "SUPER_ADMIN" || activeAdmin?.role === "ADMIN"
      ? [{ label: "My Profile", href: "/profile", icon: User }]
      : []),
    { label: "Subscription", href: "/subscription", icon: Crown },
  ];

  const areaAdminNav: NavEntry[] = [
    {
      label: "Dashboard",
      href: "/area/dashboard",
      icon: LayoutDashboard,
      group: "Management Tools",
    },
    {
      label: "Member Management",
      href: "/area/members",
      icon: Users,
      group: "Management Tools",
    },
    {
      label: "My Hostels",
      href: "/area/hostels",
      icon: Building2,
      group: "Self",
    },
    // {
    //   label: "My Documents",
    //   href: "/area/documents",
    //   icon: FileText,
    //   group: "Self",
    //   badge:
    //     myAreaDocsAttentionCount > 0 ? myAreaDocsAttentionCount : undefined,
    // },
    {
      label: "License Management",
      href: "/area/licenses",
      icon: FileSpreadsheet,
      group: "Management Tools",
      badge:
        areaLicenseStats.pendingRenewalApprovals > 0
          ? areaLicenseStats.pendingRenewalApprovals
          : undefined,
    },
    {
      label: "Meetings",
      href: "/area/meetings",
      icon: Calendar,
      group: "Management Tools",
    },
    {
      label: "Notifications",
      href: "/area/notifications",
      icon: Bell,
      group: "Management Tools",
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
    },
    {
      label: "Certificate & ID Cards",
      href: "/certificates",
      icon: Award,
      group: "Self",
    },
    {
      label: "Subscription",
      href: "/area/subscription",
      icon: Crown,
      group: "Self",
    },
    {
      label: "Profile",
      href: "/area/profile",
      icon: User,
      group: "Self",
    },
  ];

  const areaAdminNavGroups = [
    { label: "Self" as const, items: areaAdminNav.filter((item) => item.group === "Self") },
    {
      label: "Management Tools" as const,
      items: areaAdminNav.filter((item) => item.group === "Management Tools"),
    },
  ];

  const handleLogout = () => {
    setMobileSidebarOpen(false);
    signOutAdmin();
    toast.info("Signed out of Admin Portal.");
    router.replace("/login");
  };

  useEffect(() => {
    if (!mobileSidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSidebarOpen(false);
    };
    const handleResize = () => {
      if (window.matchMedia("(min-width: 768px)").matches) {
        setMobileSidebarOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileSidebarOpen]);

  useEffect(() => {
    if (!isRestoringSession && !activeAdmin) router.replace("/login");
  }, [activeAdmin, isRestoringSession, router]);

  if (isRestoringSession) {
    return (
      <section className="flex min-h-screen items-center bg-[#0B1728] py-16">
        <Container className="max-w-xl">
          <div className="rounded-3xl border border-white/15 bg-white p-8 text-center shadow-2xl sm:p-10">
            <Lock className="mx-auto h-6 w-6 text-[#147D78]" />
            <p className="mt-4 text-sm font-semibold text-[#101E32]">Restoring administrator session...</p>
          </div>
        </Container>
      </section>
    );
  }
  if (!activeAdmin) return null;

  const isSuper = activeAdmin.role === "SUPER_ADMIN";
  const isReadOnlyAdmin = activeAdmin.role === "ADMIN";
  const isStatewide = isSuper || isReadOnlyAdmin;
  const navItems = isStatewide ? superAdminNav : areaAdminNav;
  const renderNavLink = (item: NavEntry, fullWidth = false) => {
    const Icon = item.icon;
    const isActive = isRouteActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        data-active={isActive ? "true" : undefined}
        href={item.href}
        onClick={() => {
          setMobileSidebarOpen(false);
          const group = item.group;
          if (!group) return;
          setExpandedAreaGroups((current) =>
            current[group]
              ? current
              : { ...current, [group]: true },
          );
        }}
        className={cn(
          "flex min-h-11 shrink-0 snap-start items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors md:w-full",
          fullWidth && "w-full",
          isActive
            ? "bg-[#101E32] text-white"
            : "text-[#172B43] hover:bg-[#F4F2ED]",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5 md:flex-1">
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              isActive ? "text-[#D6A94F]" : "text-[#147D78]",
            )}
          />
          <span>{item.label}</span>
        </span>
        {item.badge !== undefined && (
          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#D6A94F] px-1.5 text-[10px] font-bold tabular-nums text-[#101E32] md:ml-auto">
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  const mobileAdminSidebar = (
    <AnimatePresence>
      {mobileSidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[60] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <button
            type="button"
            aria-label="Close Admin navigation"
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute inset-0 bg-[#0B1728]/65 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{
              type: "tween",
              duration: 0.22,
              ease: "easeInOut",
            }}
            id="admin-mobile-sidebar"
            className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] p-4">
              <div className="flex min-w-0 items-center gap-3">
                <AdminProfileAvatar
                  name={activeAdmin.name}
                  photo={activeAdmin.photo}
                  className="h-10 w-10 text-sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#101E32]">
                    {activeAdmin.name}
                  </p>
                  <p className="text-xs text-[#687586]">
                    {isSuper
                      ? "Super Admin"
                      : isReadOnlyAdmin
                        ? "Admin"
                        : "Area Admin"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Admin navigation"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#172B43] transition-colors hover:bg-[#F4F2ED]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav
              aria-label="Admin menu items"
              className="flex-1 overflow-y-auto p-4"
              data-lenis-prevent
            >
              {isStatewide
                ? superAdminNav.map((item) => renderNavLink(item, true))
                : areaAdminNavGroups.map((group) => {
                    const expanded = expandedAreaGroups[group.label];
                    const groupId = `mobile-area-admin-nav-${group.label
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`;
                    return (
                      <section
                        key={group.label}
                        className="border-t border-[#E5E7EB] py-3 first:border-t-0 first:pt-0"
                      >
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={groupId}
                          onClick={() =>
                            setExpandedAreaGroups((current) => ({
                              ...current,
                              [group.label]: !current[group.label],
                            }))
                          }
                          className="flex min-h-10 w-full items-center justify-between rounded-xl px-3.5 text-left text-xs font-bold uppercase tracking-wider text-[#687586] hover:bg-[#F4F2ED]"
                        >
                          <span>{group.label}</span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 transition-transform",
                              expanded && "rotate-180",
                            )}
                          />
                        </button>
                        {expanded && (
                          <div id={groupId} className="space-y-1">
                            {group.items.map((item) =>
                              renderNavLink(item, true),
                            )}
                          </div>
                        )}
                      </section>
                    );
                  })}
            </nav>
            <div className="border-t border-[#E5E7EB] p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const allowedRoles = requiredRole
    ? Array.isArray(requiredRole)
      ? requiredRole
      : [requiredRole]
    : null;
  const roleMismatch = allowedRoles
    ? !allowedRoles.includes(activeAdmin.role)
    : false;

  return (
    <div className="admin-shell min-h-screen min-w-0 bg-[#EEF1F5]">
      {/* Standalone Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1728] text-white">
        <div className="mx-auto flex min-h-16 max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-controls="admin-mobile-sidebar"
              aria-expanded={mobileSidebarOpen}
              aria-label="Open Admin navigation"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-white transition-colors hover:bg-white/15 md:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4 text-[#D6A94F]" />
            </button>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-1">
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                width={32}
                height={32}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="block font-heading text-sm font-extrabold leading-tight">
                TNHOA Admin Panel
              </span>
              <span className="block truncate text-[11px] text-[#D6A94F]">
                {isSuper
                  ? "Statewide Super Admin"
                  : isReadOnlyAdmin
                    ? `${activeAdmin.designation || "Admin"} — Read-Only`
                    : `Area Executive — ${assignedAreaLabel || activeAdmin.assignedArea}`}
              </span>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-2.5">
            {/* Admin Notification Bell */}
            <Link
              href={
                isStatewide
                  ? "/notifications"
                  : "/area/notifications"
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

            <button
              type="button"
              aria-label="Log out"
              onClick={handleLogout}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-red-500/80 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {mobileAdminSidebar}
      </header>

      <section className="min-w-0 py-5 sm:py-10">
        <Container>
          <div className="mb-6 flex min-w-0 flex-col justify-between gap-4 rounded-3xl border border-[#D6A94F]/35 bg-[#101E32] p-4 text-white shadow-md sm:mb-8 sm:flex-row sm:items-center sm:p-6 lg:px-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                  <Shield className="h-3.5 w-3.5" />
                  TNHOA Administration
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
              <h1 className="mt-2 break-words font-heading text-2xl font-extrabold sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
            </div>

            <div className="min-w-0 break-words text-left text-xs text-slate-300 sm:text-right">
              <p className="font-semibold text-white">{activeAdmin.name}</p>
              <p>{activeAdmin.title}</p>
              <p className="text-[#D6A94F]">
                Scope:{" "}
                {activeAdmin?.role === "AREA_ADMIN"
                  ? activeAdmin.assignedArea
                  : "STATEWIDE"}
              </p>
            </div>
          </div>

          <div className="grid min-w-0 gap-5 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6 xl:grid-cols-12 xl:gap-8">
            <aside
              className="hidden min-w-0 md:col-span-1 md:block xl:col-span-3"
            >
              <nav
                aria-label="Admin Navigation"
                className="rounded-3xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs"
              >
                <div className="mb-3 hidden items-center gap-3 rounded-2xl bg-[#F4F2ED]/70 p-3 md:flex">
                  <AdminProfileAvatar
                    name={activeAdmin.name}
                    photo={activeAdmin.photo}
                    className="h-11 w-11 text-base"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#101E32]">
                      {activeAdmin.name}
                    </p>
                    <p className="truncate text-xs text-[#687586]">
                      {activeAdmin.email}
                    </p>
                  </div>
                </div>
                <div
                  className={cn(
                    "-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 md:mx-0 md:flex-col md:overflow-visible md:px-0 md:pb-0",
                    !isStatewide && "hidden",
                  )}
                >
                  {isStatewide &&
                    navItems.map((item) => renderNavLink(item))}

                  {isStatewide && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 md:mt-2 md:w-full md:border-t md:border-[#E5E7EB] md:pt-3 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  )}
                </div>
                {!isStatewide && (
                  <div className="hidden space-y-3 md:block">
                    {areaAdminNavGroups.map((group) => {
                      const expanded = expandedAreaGroups[group.label];
                      const groupId = `area-admin-nav-${group.label
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`;
                      return (
                        <section key={group.label}>
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={groupId}
                            onClick={() =>
                              setExpandedAreaGroups((current) => ({
                                ...current,
                                [group.label]: !current[group.label],
                              }))
                            }
                            className="flex min-h-10 w-full items-center justify-between rounded-xl px-3.5 text-left text-xs font-bold uppercase tracking-wider text-[#687586] hover:bg-[#F4F2ED]"
                          >
                            <span>{group.label}</span>
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 transition-transform",
                                expanded && "rotate-180",
                              )}
                            />
                          </button>
                          {expanded && (
                            <div id={groupId} className="space-y-1">
                              {group.items.map((item) => renderNavLink(item))}
                            </div>
                          )}
                        </section>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex min-h-11 w-full items-center gap-2.5 border-t border-[#E5E7EB] px-3.5 pt-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </nav>
            </aside>

            <div className="admin-content min-w-0 md:col-span-1 xl:col-span-9">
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
                            ? "/dashboard"
                            : "/area/dashboard"
                        }
                      >
                        Return to {isStatewide ? "Admin" : "Area Admin"}{" "}
                        Dashboard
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
                          Admin Read-Only Access (
                          {activeAdmin.designation || activeAdmin.title})
                        </p>
                        <p className="mt-0.5 text-[#687586]">
                          You have full view access across all TNHOA association
                          records, receive all system notifications, and can
                          schedule meetings. Editing, approving, rejecting,
                          suspending, or deleting records is reserved for the
                          Super Admin (Treasurer).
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

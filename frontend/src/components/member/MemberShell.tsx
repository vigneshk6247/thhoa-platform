"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  Crown,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import {
  computeLicenseEffectiveStatus,
  getMemberLicenseRecord,
  getRequiredLicenseTypes,
  inferHostelCategory,
} from "@/lib/licenseHelpers";
import {
  formatDisplayDate,
  getScopedMemberNotifications,
  isMemberApproved,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";

function isRouteActive(pathname: string, href: string) {
  const currentPath = pathname.replace(/\/+$/, "") || "/";
  const targetPath = href.replace(/\/+$/, "") || "/";
  return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
}

interface MemberShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function MemberShell({ title, subtitle, children }: MemberShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const {
    activeMember,
    activeAdmin,
    areaAdmins,
    signOutMember,
    notifications,
  } = usePortal();

  const assignedAreaExec = activeMember
    ? activeAdmin?.role === "AREA_ADMIN"
      ? {
          id: activeAdmin.id,
          memberId: activeMember.backendUserId ?? activeMember.id,
          name: activeAdmin.name,
          email: activeAdmin.email,
          phone: activeAdmin.phone ?? "",
          photo: activeAdmin.photo ?? "",
          assignedDistrict: activeAdmin.assignedDistrict ?? "",
          assignedDistricts: activeAdmin.assignedDistricts,
          assignedArea: activeAdmin.assignedArea,
          assignedAreas: activeAdmin.assignedAreas,
          active: true,
        }
      : areaAdmins.find(
          (e) =>
            e.active &&
            ((e.memberId &&
              e.memberId === (activeMember.backendUserId ?? activeMember.id)) ||
              e.email.trim().toLowerCase() ===
                activeMember.email.trim().toLowerCase())
        )
    : undefined;

  const memberNotifications = getScopedMemberNotifications(
    notifications,
    activeMember,
    assignedAreaExec
  );
  const unreadCount = memberNotifications.filter((n) => !n.read).length;

  const approved = activeMember ? isMemberApproved(activeMember) : false;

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

  const navItems = [
    { label: "Overview", href: "/member/dashboard", icon: LayoutDashboard },
    { label: "My Profile", href: "/member/profile", icon: User },
    { label: "Membership Status", href: "/member/membership", icon: ShieldCheck },
    { label: "Subscription", href: "/member/subscription", icon: Crown },
    {
      label: "My Hostels",
      href: "/member/hostels",
      icon: Building2,
      locked: !approved,
    },
    { label: "Meetings", href: "/member/meetings", icon: Calendar },
    { label: "Documents", href: "/member/documents", icon: FileText },
    {
      label: "Notifications",
      href: "/member/notifications",
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const handleLogout = () => {
    setMobileSidebarOpen(false);
    signOutMember();
    toast.info("Signed out of Member Portal.");
    router.push("/membership");
  };

  const renderMemberNavLink = (item: (typeof navItems)[number]) => {
    const Icon = item.icon;
    const isActive = isRouteActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        data-active={isActive ? "true" : undefined}
        href={item.href}
        onClick={() => setMobileSidebarOpen(false)}
        className={cn(
          "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
          isActive
            ? "bg-[#101E32] text-white"
            : "text-[#172B43] hover:bg-[#F4F2ED]"
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              isActive ? "text-[#D6A94F]" : "text-[#147D78]"
            )}
          />
          <span>{item.label}</span>
        </span>
        {item.locked && <Lock className="h-3.5 w-3.5 text-[#D6A94F]" />}
        {item.badge !== undefined && (
          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#147D78] px-1.5 text-[10px] font-bold tabular-nums text-white">
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  const mobileMemberSidebar = activeMember ? (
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
          aria-label="Member navigation"
        >
          <button
            type="button"
            aria-label="Close Member navigation"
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
            id="member-mobile-sidebar"
            className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[#E5E7EB] bg-[#F4F2ED]">
                  <MemberProfilePhoto
                    member={{
                      ownerPhoto: activeMember.ownerPhoto,
                      ownerPhotoDocumentId:
                        activeMember.ownerPhotoDocumentId,
                    }}
                    alt={`${activeMember.ownerName} profile photo`}
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#101E32]">
                    {activeMember.ownerName}
                  </p>
                  <p className="text-xs text-[#687586]">Member Portal</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Member navigation"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#172B43] transition-colors hover:bg-[#F4F2ED]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav
              aria-label="Member menu items"
              className="flex-1 space-y-1 overflow-y-auto p-4"
              data-lenis-prevent
            >
              {navItems.map(renderMemberNavLink)}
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
  ) : null;

  if (!activeMember) {
    return (
      <section className="flex min-h-screen items-center bg-[#0B1728] py-16">
        <Container className="max-w-xl">
          <div className="rounded-3xl border border-white/15 bg-white p-8 text-center shadow-2xl sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#101E32] text-[#D6A94F]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-heading text-2xl font-extrabold text-[#101E32]">
              Member Sign-In Required
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#687586]">
              Please sign in with your hostel owner account (or complete
              registration) to access the TNHOA Owner Panel.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild variant="gold" size="lg">
                <Link href="/membership">Go to Member Sign In</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/">Back to Public Website</Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const isApproved = activeMember.membershipStatus === "ACTIVE";

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip bg-[#F4F2ED]">
      {/* Standalone Hostel Owner Portal Top Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-white/10 bg-[#0B1728] text-white">
        <div className="mx-auto flex min-h-16 w-full min-w-0 max-w-[1320px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-0 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-controls="member-mobile-sidebar"
              aria-expanded={mobileSidebarOpen}
              aria-label="Open Member navigation"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15 md:hidden cursor-pointer"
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
                TNHOA Hostel Owner Panel
              </span>
              <span className="block truncate text-[11px] text-[#D6A94F]">
                {activeMember.hostelName} • {activeMember.applicationRef}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/member/notifications"
              aria-label="Member notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15"
            >
              <Bell className="h-4 w-4 text-[#D6A94F]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#147D78] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/15 sm:inline-flex"
            >
              <span>Public Website</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500/80 cursor-pointer sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden min-[360px]:inline">Logout</span>
            </button>
          </div>
        </div>
        {mobileMemberSidebar}
      </header>

      <section className="w-full min-w-0 py-4 sm:py-6 md:py-8">
        <Container>
        {/* Top Portal Identity Strip */}
        <div className="mb-5 flex w-full min-w-0 flex-col justify-between gap-3 rounded-3xl border border-[#E5E7EB] bg-[#101E32] p-4 text-white shadow-md sm:mb-6 sm:gap-4 sm:p-5 md:flex-row md:items-center md:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                Hostel Owner Portal (Demo)
              </span>
              <Badge variant={isApproved ? "teal" : "goldSolid"}>
                {isApproved ? "Active Member" : "Pending Approval"}
              </Badge>
              {assignedAreaExec && (
                <Badge variant="goldSolid">
                  Area Executive • {assignedAreaExec.assignedArea}
                </Badge>
              )}
            </div>
            <h1 className="mt-2 break-words font-heading text-2xl font-extrabold sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 break-words text-sm text-slate-300">{subtitle}</p>
          </div>

          <div className="min-w-0 break-words text-left text-xs text-slate-300 md:text-right">
            <p className="font-semibold text-white">{activeMember.ownerName}</p>
            <p className="break-all">{activeMember.applicationRef}</p>
            <p className="text-[#D6A94F]">{activeMember.area}</p>
          </div>
        </div>

        {(() => {
          const category = inferHostelCategory(activeMember);
          const expiredLic = getRequiredLicenseTypes(category)
            .map((t) => getMemberLicenseRecord(activeMember, t))
            .find((rec) => computeLicenseEffectiveStatus(rec) === "EXPIRED");
          if (!expiredLic) return null;
          return (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-xs text-red-900">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="font-heading text-sm font-extrabold">
                    {expiredLic.label} Expired ({formatDisplayDate(expiredLic.expiryDate) || expiredLic.expiryDate}) — Action Required
                  </p>
                  <p className="mt-0.5 text-red-800">
                    Please submit a renewal for your expired statutory license so
                    administration records remain compliant.
                  </p>
                </div>
              </div>
              <Button asChild variant="gold" size="sm">
                <Link href="/member/documents#licenses">Renew Statutory License</Link>
              </Button>
            </div>
          );
        })()}

        <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6 xl:grid-cols-12 xl:gap-8">
          {/* Sidebar Navigation */}
          <aside className="hidden w-full min-w-0 md:col-span-1 md:block xl:col-span-3">
            <nav
              aria-label="Member Dashboard Navigation"
              className="rounded-3xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs"
            >
              <div
                className="flex gap-2 overflow-x-auto pb-2 md:flex-col md:overflow-visible md:pb-0"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = isRouteActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      data-active={isActive ? "true" : undefined}
                      href={item.href}
                      className={cn(
                        "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors md:w-full",
                        isActive
                          ? "bg-[#101E32] text-white"
                          : "text-[#172B43] hover:bg-[#F4F2ED]"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5 md:flex-1">
                        <Icon
                          className={cn(
                            "h-4 w-4",
                            isActive ? "text-[#D6A94F]" : "text-[#147D78]"
                          )}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.locked && (
                        <Lock className="h-3.5 w-3.5 text-[#D6A94F]" />
                      )}
                      {item.badge !== undefined && (
                        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#147D78] px-1.5 text-[10px] font-bold tabular-nums text-white md:ml-auto">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 md:mt-2 md:w-full md:border-t md:border-[#E5E7EB] md:pt-3 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* Main Workspace */}
          <div className="w-full min-w-0 md:col-span-1 xl:col-span-9">{children}</div>
        </div>
      </Container>
    </section>
    </div>
  );
}

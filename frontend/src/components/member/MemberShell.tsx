"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  ShieldCheck,
  Shield,
  User,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import {
  computeLicenseEffectiveStatus,
  getMemberLicenseRecord,
  getRequiredLicenseTypes,
  inferHostelCategory,
} from "@/lib/licenseHelpers";
import { isMemberApproved } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MemberShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function MemberShell({ title, subtitle, children }: MemberShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeMember,
    areaAdmins,
    switchDemoAdminRole,
    signOutMember,
    notifications,
  } = usePortal();

  const assignedAreaExec = activeMember
    ? areaAdmins.find(
        (e) =>
          e.active &&
          e.email.trim().toLowerCase() ===
            activeMember.email.trim().toLowerCase()
      )
    : undefined;

  const handleOpenAreaAdmin = () => {
    if (!assignedAreaExec) return;
    switchDemoAdminRole({
      id: assignedAreaExec.id,
      name: assignedAreaExec.name,
      email: assignedAreaExec.email,
      phone: assignedAreaExec.phone,
      photo: assignedAreaExec.photo,
      role: "AREA_ADMIN",
      assignedDistrict: assignedAreaExec.assignedDistrict,
      assignedArea: assignedAreaExec.assignedArea,
      title: `Area Executive Admin — ${assignedAreaExec.assignedArea}`,
    });
    toast.success(`Switched to Area Executive Panel (${assignedAreaExec.assignedArea}).`);
    router.push("/admin/area/meetings");
  };

  const memberNotifications = activeMember
    ? notifications.filter((n) => {
        if (
          n.targetRole === "AREA_EXECUTIVE" ||
          n.targetRole === "SUPER_ADMIN"
        ) {
          return false;
        }
        if (n.targetAudience === "ONLY_AREA_EXECUTIVES") {
          return Boolean(
            assignedAreaExec &&
              (n.targetAdminId === assignedAreaExec.id ||
                n.targetMemberId === activeMember.id ||
                n.area === assignedAreaExec.assignedArea)
          );
        }
        return (
          n.targetMemberId === activeMember.id ||
          (!n.targetMemberId &&
            !n.targetAdminId &&
            n.area === activeMember.area)
        );
      })
    : [];
  const unreadCount = memberNotifications.filter((n) => !n.read).length;

  const approved = activeMember ? isMemberApproved(activeMember) : false;

  const navItems = [
    { label: "Overview", href: "/member/dashboard", icon: LayoutDashboard },
    { label: "My Profile", href: "/member/profile", icon: User },
    { label: "Membership Status", href: "/member/membership", icon: ShieldCheck },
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
    signOutMember();
    toast.info("Signed out of demo member session.");
    router.push("/membership");
  };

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
              Please sign in with your hostel owner demo account (or complete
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
    <div className="min-h-screen bg-[#F4F2ED]">
      {/* Standalone Hostel Owner Portal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1728] text-white">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white p-1">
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
                TNHOA Hostel Owner Panel
              </span>
              <span className="block text-[11px] text-[#D6A94F]">
                {activeMember.hostelName} • {activeMember.applicationRef}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {assignedAreaExec && (
              <button
                type="button"
                onClick={handleOpenAreaAdmin}
                className="hidden items-center gap-1.5 rounded-lg border border-[#D6A94F]/40 bg-[#D6A94F]/15 px-3 py-1.5 text-xs font-semibold text-[#D6A94F] transition-colors hover:bg-[#D6A94F]/25 sm:inline-flex cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Area Admin Panel</span>
              </button>
            )}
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
        {/* Top Portal Identity Strip */}
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-[#101E32] p-6 text-white shadow-md sm:flex-row sm:items-center sm:px-8">
          <div>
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
            <h1 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
          </div>

          <div className="text-left sm:text-right text-xs text-slate-300">
            <p className="font-semibold text-white">{activeMember.ownerName}</p>
            <p>{activeMember.applicationRef}</p>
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
                    {expiredLic.label} Expired ({expiredLic.expiryDate}) — Action Required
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

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Member Dashboard Navigation"
              className="rounded-3xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs"
            >
              <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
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
                        <span className="rounded-full bg-[#147D78] px-2 py-0.5 text-[10px] font-bold text-white">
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

          {/* Main Workspace */}
          <div className="lg:col-span-9">{children}</div>
        </div>
      </Container>
    </section>
    </div>
  );
}

  "use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  FileText,
  Lock,
  PauseCircle,
  QrCode,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  computeLicenseEffectiveStatus,
  getRequiredLicenseTypes,
  inferHostelCategory,
} from "@/lib/licenseHelpers";
import {
  buildAreaCredentialRecords,
  formatMemberAssociationRole,
  getScopedMemberNotifications,
  isMemberApproved,
  meetingMatchesMemberAreas,
  resolveMemberAssociationRole,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { DigitalCertificate } from "@/components/portal/DigitalCertificate";
import { DigitalIdCard } from "@/components/portal/DigitalIdCard";
import { MemberQrCode } from "@/components/portal/MemberQrCode";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function MemberDashboardPage() {
  const {
    activeMember,
    activeMemberHostels,
    areas,
    areaAdmins,
    meetings,
    notifications,
  } = usePortal();

  const isApproved = activeMember ? isMemberApproved(activeMember) : false;
  const areaCredentials = activeMember
    ? buildAreaCredentialRecords(activeMember, activeMemberHostels, areas)
    : [];
  const primaryCredential = areaCredentials[0];
  const currentRole = activeMember
    ? resolveMemberAssociationRole(activeMember, areaAdmins)
    : "MEMBER";
  const currentRoleLabel = formatMemberAssociationRole(
    currentRole,
    activeMember?.customRoleLabel
  );
  const isRejected = activeMember?.membershipStatus === "REJECTED";
  const isSuspended = activeMember?.membershipStatus === "SUSPENDED";
  const isPending = !isApproved && !isRejected && !isSuspended;

  const hostelCount = isApproved ? activeMemberHostels.length : 0;

  const areaUpcomingMeetings = activeMember
    ? meetings.filter(
        (m) =>
          m.status === "Upcoming" &&
          meetingMatchesMemberAreas(m, [activeMember.area])
      )
    : [];

  const assignedAreaExec = activeMember
    ? areaAdmins.find(
        (e) =>
          e.active &&
          ((e.memberId && e.memberId === activeMember.id) ||
            e.email.trim().toLowerCase() === activeMember.email.trim().toLowerCase())
      )
    : undefined;

  const memberNotifications = getScopedMemberNotifications(
    notifications,
    activeMember,
    assignedAreaExec
  );
  const unreadNotifs = memberNotifications.filter((n) => !n.read);

  const trackerSteps = [
    { label: "Application Submitted", done: true },
    {
      label: "Payment Successful",
      done: activeMember?.paymentStatus === "SUCCESS",
    },
    {
      label: "Document Verification",
      done: isApproved,
      active: isPending,
    },
    {
      label: "Admin Approval",
      done: isApproved,
    },
    {
      label: "Active Membership",
      done: isApproved,
    },
  ];

  return (
    <MemberShell
      title={
        activeMember
          ? `Welcome, ${activeMember.ownerName}`
          : "Member Dashboard"
      }
      subtitle="View your membership status, digital credentials, area meetings, and notifications."
    >
      {activeMember && (
        <div className="min-w-0 space-y-6">
          {/* Pending Review Banner */}
          {isPending && (
            <div className="rounded-3xl border border-[#D6A94F]/55 bg-[#D6A94F]/12 p-6 text-[#172B43]">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <Clock className="mt-0.5 h-6 w-6 shrink-0 text-[#936c1f]" />
                  <div>
                    <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                      Your membership application is currently under review.
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#687586] sm:text-sm">
                      Digital Membership Certificate, Common Member ID Card, and
                      hostel branch management remain hidden/locked until Super
                      Admin approval.
                    </p>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href="/member/profile">
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Profile</span>
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {/* Rejected Banner */}
          {isRejected && (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-900">
              <div className="flex items-start gap-3.5">
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                <div>
                  <h2 className="font-heading text-lg font-extrabold">
                    Membership Application Rejected
                  </h2>
                  <p className="mt-1 text-sm">
                    <strong>Rejection Reason:</strong>{" "}
                    {activeMember.rejectionReason ??
                      "Please review your profile and uploaded documents."}
                  </p>
                  <Button asChild variant="outline" size="sm" className="mt-3">
                    <Link href="/member/profile">Update Details</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Suspended Banner */}
          {isSuspended && (
            <div className="rounded-3xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
              <div className="flex items-start gap-3.5">
                <PauseCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
                <div>
                  <h2 className="font-heading text-lg font-extrabold">
                    Membership Suspended
                  </h2>
                  <p className="mt-1 text-sm">
                    Your TNHOA membership is currently suspended. Contact the
                    TNHOA State Office (+91 99400 96721) for clarification or
                    reinstatement.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Status Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                  Membership Status
                </span>
                <ShieldCheck className="h-4 w-4 text-[#147D78]" />
              </div>
              <div className="mt-3">
                <MembershipStatusBadge status={activeMember.membershipStatus} />
              </div>
              <p className="mt-2 text-xs text-[#687586]">
                {activeMember.district} • {activeMember.area}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                  Membership Number
                </span>
                <FileText className="h-4 w-4 text-[#147D78]" />
              </div>
              <p className="mt-3 break-all font-heading text-base font-extrabold text-[#101E32]">
                {isApproved
                  ? activeMember.membershipNumber ?? activeMember.applicationRef
                  : "Pending Approval"}
              </p>
              <p className="mt-1 break-all text-xs text-[#687586]">
                App Ref: {activeMember.applicationRef}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                  Upcoming Area Meetings
                </span>
                <Calendar className="h-4 w-4 text-[#147D78]" />
              </div>
              <p className="mt-3 font-heading text-2xl font-extrabold text-[#101E32]">
                {areaUpcomingMeetings.length}
              </p>
              <Link
                href="/member/meetings"
                className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline"
              >
                <span>View meetings</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                  Area Notifications
                </span>
                <Bell className="h-4 w-4 text-[#D6A94F]" />
              </div>
              <p className="mt-3 font-heading text-2xl font-extrabold text-[#101E32]">
                {unreadNotifs.length} unread
              </p>
              <Link
                href="/member/notifications"
                className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline"
              >
                <span>{memberNotifications.length} total alerts</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Approved Member Credentials: Common Digital ID Card, QR & Area Certificate */}
          {isApproved ? (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8 lg:col-span-7">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CreditCard className="h-5 w-5 text-[#147D78]" />
                      <h2 className="min-w-0 break-words font-heading text-lg font-extrabold text-[#101E32]">
                        Common Digital Member ID Card
                      </h2>
                    </div>
                    <Badge
                      variant={
                        currentRole === "AREA_ADMIN" ? "goldSolid" : "teal"
                      }
                    >
                      Role: {currentRoleLabel}
                    </Badge>
                  </div>
                  <DigitalIdCard member={activeMember} />
                </div>

                <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E5E7EB] bg-white p-6 text-center lg:col-span-5">
                  <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#147D78]">
                    <QrCode className="h-4 w-4" />
                    <span>Member QR Verification</span>
                  </div>
                  <MemberQrCode member={activeMember} size={148} />
                  <p className="mt-3 text-xs leading-relaxed text-[#687586]">
                    Your single common ID card &amp; QR credential covers all
                    registered branches. Current designation:{" "}
                    <strong className="text-[#101E32]">
                      {currentRoleLabel}
                    </strong>
                    .
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                      <Award className="h-5 w-5 text-[#D6A94F]" />
                      <span>
                        Digital Membership Certificate ({primaryCredential?.area})
                      </span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[#687586]">
                      One official certificate per registered area — extra
                      branches in the same area never create duplicate
                      certificates.
                    </p>
                  </div>
                  <Link
                    href="/member/membership"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline"
                  >
                    <span>
                      {areaCredentials.length > 1
                        ? `View All ${areaCredentials.length} Area Certificates`
                        : "Certificate & ID Details"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <DigitalCertificate
                  member={activeMember}
                  areaCredential={primaryCredential}
                  compact
                />
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-6 text-center sm:p-8">
              <AlertTriangle className="mx-auto h-8 w-8 text-[#D6A94F]" />
              <h2 className="mt-3 font-heading text-base font-extrabold text-[#101E32]">
                Digital Certificate &amp; ID Card Unavailable
              </h2>
              <p className="mt-1 text-xs text-[#687586] sm:text-sm">
                Membership Certificate and Common Member ID Card downloads are
                enabled only for Approved members.
              </p>
            </div>
          )}

          {/* Application Progress Tracker */}
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Application Progress Tracker
                </h2>
                <p className="text-xs text-[#687586]">
                  Lifecycle status for {activeMember.hostelName}
                </p>
              </div>
              <Link
                href="/member/membership"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#147D78] hover:underline"
              >
                <span>View Full Lifecycle</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-5">
              {trackerSteps.map((step, idx) => (
                <div
                  key={step.label}
                  className={`rounded-2xl border p-4 text-xs ${
                    step.done
                      ? "border-[#147D78]/35 bg-[#147D78]/10 text-[#101E32]"
                      : step.active
                        ? "border-[#D6A94F] bg-[#D6A94F]/10 text-[#101E32]"
                        : "border-[#E5E7EB] bg-[#F4F2ED]/50 text-[#687586]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">0{idx + 1}</span>
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#147D78]" />
                    ) : (
                      <Clock className="h-4 w-4 text-[#D6A94F]" />
                    )}
                  </div>
                  <p className="mt-2 font-heading font-bold">{step.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Area Meetings & Hostels Snapshot */}
          <div className="grid min-w-0 gap-6 md:grid-cols-2">
            <div className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Upcoming Area Meetings
                </h2>
                <Badge variant="teal">{activeMember.area}</Badge>
              </div>
              {areaUpcomingMeetings.length === 0 ? (
                <p className="mt-4 text-xs text-[#687586]">
                  No upcoming meetings scheduled in your area yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {areaUpcomingMeetings.slice(0, 3).map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-[#F4F2ED]/70 p-3.5 text-xs"
                    >
                      <p className="font-heading font-bold text-[#101E32]">
                        {m.title}
                      </p>
                      <p className="mt-1 break-words text-[#687586]">
                        {m.date} • {m.time} • {m.venue}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href="/member/meetings">Open Meetings Schedule</Link>
                </Button>
              </div>
            </div>

            <div className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                    Registered Hostel Branches ({hostelCount})
                  </h2>
                  {!isApproved && <Lock className="h-4 w-4 text-[#D6A94F]" />}
                </div>
                <p className="mt-2 text-sm text-[#687586]">
                  {isApproved
                    ? "Your membership is active. Add and edit multiple hostel branches, logos, and up to 5 photos anytime."
                    : "Hostel branch management unlocks once your membership is approved by Super Admin."}
                </p>
                {isApproved && activeMemberHostels.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {activeMemberHostels.slice(0, 2).map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F2ED]/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-heading font-bold text-[#101E32]">
                            {h.name}
                          </p>
                          <p className="truncate text-[#687586]">
                            {h.area} • {h.bedCapacity} beds
                          </p>
                        </div>
                        <Badge variant="teal" className="shrink-0">
                          {(h.photos?.length ??
                            (h.buildingPhotoUrl ? 1 : 0) +
                              (h.nameBoardPhotoUrl ? 1 : 0))}{" "}
                          Photos
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Button
                  asChild
                  variant={isApproved ? "teal" : "outline"}
                  size="sm"
                >
                  <Link href="/member/hostels">
                    <Building2 className="h-4 w-4" />
                    <span>
                      {isApproved ? "Manage Hostels" : "Hostels (Locked)"}
                    </span>
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/member/notifications">View Notifications</Link>
                </Button>
                <Button asChild variant="gold" size="sm">
                  <Link href="/member/profile#licenses">
                    <FileText className="h-4 w-4" />
                    <span>
                      Statutory Licenses (
                      {(() => {
                        const req = getRequiredLicenseTypes(
                          inferHostelCategory(activeMember)
                        );
                        const uploaded = req.filter(
                          (t) =>
                            computeLicenseEffectiveStatus(
                              activeMember.licenses?.[t]
                            ) !== "NOT_UPLOADED"
                        ).length;
                        return `${uploaded}/${req.length}`;
                      })()}
                      )
                    </span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </MemberShell>
  );
}

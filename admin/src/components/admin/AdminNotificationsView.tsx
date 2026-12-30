"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  User,
  UserPlus,
} from "lucide-react";
import { computeAreaDocEffectiveStatus } from "@/services/areaDocument.service";
import { formatDisplayDate, getScopedAdminNotifications } from "@/lib/portalHelpers";
import type { MemberNotification } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { AreaDocStatusBadge } from "@/components/licenses/AreaDocStatusBadge";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { SafeImage } from "@/components/shared/SafeImage";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { NotificationDetails } from "@/components/portal/NotificationDetails";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AdminNotificationsViewProps {
  mode: "SUPER_ADMIN" | "AREA_ADMIN";
}

function normalizeAdminActionHref(href: string) {
  if (href === "/admin") return "/";
  return href.startsWith("/admin/") ? href.slice("/admin".length) : href;
}

export function AdminNotificationsView({ mode }: AdminNotificationsViewProps) {
  const router = useRouter();
  const {
    activeAdmin,
    notifications,
    areas,
    members,
    areaAdminDocuments,
    markNotificationRead,
    markAllNotificationsReadForAdmin,
    refreshNotifications,
  } = usePortal();

  const [areaFilter, setAreaFilter] = useState("All");
  const [readFilter, setReadFilter] = useState<"all" | "unread">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    void refreshNotifications().catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Could not load notifications.");
    });
  }, [refreshNotifications]);

  const scopedNotifications = useMemo(
    () => getScopedAdminNotifications(notifications, activeAdmin),
    [notifications, activeAdmin]
  );

  const unreadCount = useMemo(
    () => scopedNotifications.filter((n) => !n.read).length,
    [scopedNotifications]
  );

  const displayed = useMemo(() => {
    return scopedNotifications.filter((n) => {
      if (mode === "SUPER_ADMIN" && areaFilter !== "All" && n.area !== areaFilter) {
        return false;
      }
      if (readFilter === "unread" && n.read) {
        return false;
      }
      if (categoryFilter !== "ALL" && (n.category ?? "MEETING") !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [scopedNotifications, mode, areaFilter, readFilter, categoryFilter]);
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(displayed.length / pageSize))
  );
  const pageNotifications = displayed.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleOpenNotificationTarget = (n: MemberNotification) => {
    if (!n.read) {
      markNotificationRead(n.id);
    }
    if (n.actionHref) {
      router.push(normalizeAdminActionHref(n.actionHref));
      return;
    }
    if (n.category === "REGISTRATION" && n.memberId) {
      router.push(
        mode === "SUPER_ADMIN"
          ? `/approvals?memberId=${encodeURIComponent(n.memberId)}`
          : `/area/members?memberId=${encodeURIComponent(n.memberId)}`
      );
      return;
    }
    if ((n.category === "HOSTEL" || n.category === "MEMBERSHIP") && n.memberId) {
      router.push(
        mode === "SUPER_ADMIN"
          ? `/members?memberId=${encodeURIComponent(n.memberId)}`
          : `/area/members?memberId=${encodeURIComponent(n.memberId)}`
      );
      return;
    }
    if (n.category === "AREA_ADMIN_DOCUMENT") {
      router.push(
        mode === "SUPER_ADMIN"
          ? "/licenses?tab=area-docs"
          : "/area/documents"
      );
      return;
    }
    if (
      n.category === "LICENCE_EXPIRY" ||
      n.category === "LICENSE_RENEWAL" ||
      n.category === "LICENSE_APPROVAL"
    ) {
      router.push(
        mode === "SUPER_ADMIN" ? "/licenses" : "/area/licenses"
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar with Bell, Unread Count & Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#147D78] px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-base font-extrabold text-[#101E32]">
              {unreadCount} Unread Notifications •{" "}
              {mode === "SUPER_ADMIN"
                ? "All Tamil Nadu"
                : activeAdmin?.assignedArea}
            </h2>
            <p className="break-words text-xs text-[#687586]">
              {mode === "SUPER_ADMIN"
                ? "Includes new member registrations across all districts, license approvals, and expiry alerts."
                : `Scoped strictly to ${activeAdmin?.assignedArea ?? "your area"} registrations, renewals, expiry alerts, and meetings.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={readFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setReadFilter("all");
              setPage(1);
            }}
          >
            All ({scopedNotifications.length})
          </Button>
          <Button
            type="button"
            variant={readFilter === "unread" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setReadFilter("unread");
              setPage(1);
            }}
          >
            Unread ({unreadCount})
          </Button>
          {unreadCount > 0 && activeAdmin && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                markAllNotificationsReadForAdmin(activeAdmin);
                toast.success("Marked all admin notifications as read.");
              }}
            >
              <CheckCheck className="h-4 w-4" />
              <span>Mark All as Read</span>
            </Button>
          )}
        </div>
      </div>

      {/* Category & Area Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-3.5">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "ALL", label: "All Categories" },
            { id: "REGISTRATION", label: "Registrations" },
            { id: "HOSTEL", label: "Hostel Branches" },
            { id: "MEMBERSHIP", label: "Approvals & Roles" },
            { id: "LICENSE_APPROVAL", label: "First-Time Licenses" },
            { id: "LICENCE_EXPIRY", label: "Expiry Alerts" },
            { id: "LICENSE_RENEWAL", label: "Renewals" },
            { id: "AREA_ADMIN_DOCUMENT", label: "Area Admin Docs" },
            { id: "MEETING", label: "Meetings" },
            { id: "ATTENDANCE", label: "Attendance" },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryFilter(cat.id);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === cat.id
                  ? "bg-[#101E32] text-white"
                  : "border border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#687586] hover:text-[#101E32]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {mode === "SUPER_ADMIN" && (
          <select
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter notifications by area"
            className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32] sm:w-auto"
          >
            <option value="All">All Areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Notification Cards */}
      {displayed.length === 0 ? (
        <EmptyState
          title="No notifications in this view"
          description={
            readFilter === "unread"
              ? "All notifications have been read."
              : "Notifications will appear here when members register, submit licenses/renewals, or approach license expiry."
          }
          actionLabel={readFilter === "unread" ? "Show All" : undefined}
          onAction={readFilter === "unread" ? () => {
            setReadFilter("all");
            setPage(1);
          } : undefined}
        />
      ) : (
        <div className="space-y-4">
          {pageNotifications.map((n) => {
            const matchedMember = n.memberId
              ? members.find((m) => m.id === n.memberId)
              : undefined;
            const liveStatus = matchedMember?.membershipStatus ?? n.membershipStatus;
            const livePhoto = matchedMember?.ownerPhoto || n.memberPhoto;
            const liveMembershipId =
              matchedMember?.membershipNumber ??
              matchedMember?.applicationRef ??
              n.membershipId;
            const isReg = n.category === "REGISTRATION";
            const isAreaDoc = n.category === "AREA_ADMIN_DOCUMENT";
            const isMeeting = n.category === "MEETING" || n.category === "ATTENDANCE";
            const matchedAreaDoc = n.areaAdminDocId
              ? areaAdminDocuments.find((d) => d.id === n.areaAdminDocId)
              : undefined;
            const liveAreaDocStatus = matchedAreaDoc
              ? computeAreaDocEffectiveStatus(matchedAreaDoc)
              : n.documentApprovalStatus;
            const isLic =
              n.category === "LICENCE_EXPIRY" ||
              n.category === "LICENSE_RENEWAL" ||
              n.category === "LICENSE_APPROVAL";

            return (
              <article
                key={n.id}
                className={`rounded-3xl border bg-white p-5 transition-all sm:p-6 ${
                  n.read
                    ? "border-[#E5E7EB]"
                    : "border-[#147D78]/45 shadow-sm ring-1 ring-[#147D78]/10"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={n.read ? "muted" : "goldSolid"}>
                      {n.read ? "Read" : "Unread"}
                    </Badge>
                    {isReg && (
                      <Badge variant="teal">
                        <UserPlus className="h-3 w-3" />
                        <span>New Registration</span>
                      </Badge>
                    )}
                    {isAreaDoc && (
                      <Badge variant="gold">
                        <FileText className="h-3 w-3" />
                        <span>
                          {n.isRenewalSubmission
                            ? "Area Admin License Renewal"
                            : "Area Admin Document"}
                        </span>
                      </Badge>
                    )}
                    {n.area && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#147D78]">
                        <MapPin className="h-3.5 w-3.5" />
                        {n.area}
                      </span>
                    )}
                  </div>
                  <span className="break-words text-xs text-[#687586]">
                    {n.notificationDate} ({n.timestamp})
                  </span>
                </div>

                <h3 className="mt-2.5 break-words font-heading text-base font-extrabold text-[#101E32]">
                  {n.title}
                </h3>
                <p className="mt-1 break-words text-xs leading-relaxed text-[#687586] sm:text-sm">
                  {n.message}
                </p>

                {/* Rich Member Details Card for New Registrations */}
                {isReg && (
                  <div className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3.5">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
                        {matchedMember ? (
                          <MemberProfilePhoto
                            member={matchedMember}
                            alt={n.memberName ?? "Registered Member"}
                            fill
                            sizes="56px"
                            className="object-cover object-top"
                          />
                        ) : (
                          <SafeImage
                            src={livePhoto || "/images/user-icon.webp"}
                            alt={n.memberName ?? "Registered Member"}
                            fill
                            sizes="56px"
                            className="object-cover object-top"
                          />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-sm font-extrabold text-[#101E32]">
                            {n.memberName}
                          </span>
                          {liveMembershipId && (
                            <span className="rounded-md bg-[#147D78]/10 px-2 py-0.5 font-bold text-[#147D78]">
                              {liveMembershipId}
                            </span>
                          )}
                          {liveStatus && (
                            <MembershipStatusBadge status={liveStatus} />
                          )}
                        </div>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-[#101E32]">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-[#147D78]" />
                            {n.hostelName}
                          </span>
                          <span className="text-[#687586]">
                            ({n.hostelCategory === "WOMENS" ? "Women's Hostel" : "Men's Hostel"})
                          </span>
                        </p>
                        <div className="flex flex-wrap break-words gap-x-4 gap-y-1 text-[#687586]">
                          {n.memberPhone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3 text-[#147D78]" />
                              {n.memberPhone}
                            </span>
                          )}
                          {n.memberEmail && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3 w-3 text-[#147D78]" />
                              {n.memberEmail}
                            </span>
                          )}
                          {n.district && (
                            <span>
                              {n.district} • {n.area}
                            </span>
                          )}
                          {n.registrationDate && (
                            <span>Reg: {formatDisplayDate(n.registrationDate) || n.registrationDate}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {n.memberId && (
                      <Button
                        type="button"
                        variant="gold"
                        size="sm"
                        className="shrink-0"
                        onClick={() => handleOpenNotificationTarget(n)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open Member Profile</span>
                      </Button>
                    )}
                  </div>
                )}
                {/* Structured Area Admin License / Document Details */}
                {(isAreaDoc || (n.areaAdminName && n.documentName)) && (
                  <dl className="mt-4 grid gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-[#687586]">Area Admin Name</dt>
                      <dd className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#101E32]">
                        <User className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{n.areaAdminName || "-"}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Document Name</dt>
                      <dd className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#101E32]">
                        <FileText className="h-3.5 w-3.5 text-[#D6A94F]" />
                        <span>{n.documentName || "-"}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Submission Date</dt>
                      <dd className="mt-0.5 font-semibold text-[#101E32]">
                        {formatDisplayDate(n.submissionDate ?? n.notificationDate) ||
                          n.submissionDate ||
                          n.notificationDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#687586]">Approval Status</dt>
                      <dd className="mt-0.5">
                        {liveAreaDocStatus ? (
                          <AreaDocStatusBadge status={liveAreaDocStatus} />
                        ) : (
                          <Badge variant="muted">Pending</Badge>
                        )}
                      </dd>
                    </div>
                  </dl>
                )}

                {n.meetingDate && (
                  <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[#172B43]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                      {n.meetingDate} ({n.meetingTime})
                    </span>
                    {n.meetingVenue && <span>Venue: {n.meetingVenue}</span>}
                  </div>
                )}
                <NotificationDetails
                  notification={n}
                  excludeKeys={
                    isMeeting
                      ? ["meetingDate", "meetingTime", "meetingVenue"]
                      : []
                  }
                />

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E7EB] pt-3">
                  {isAreaDoc && (
                    <Button
                      type="button"
                      variant="gold"
                      size="sm"
                      onClick={() => handleOpenNotificationTarget(n)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>
                        {mode === "SUPER_ADMIN"
                          ? "Open Area Admin Documents"
                          : "Open My Documents"}
                      </span>
                    </Button>
                  )}
                  {isLic && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenNotificationTarget(n)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open License Management</span>
                    </Button>
                  )}
                  {isMeeting && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenNotificationTarget(n)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{n.category === "ATTENDANCE" ? "Open Attendance" : "Open Meeting"}</span>
                    </Button>
                  )}
                  {!isReg && !isLic && !isAreaDoc && n.memberId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenNotificationTarget(n)}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>View Member &amp; Hostels</span>
                    </Button>
                  )}
                  {!n.read && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mark as Read</span>
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {displayed.length > 0 && (
        <PaginationControls
          page={currentPage}
          pageSize={pageSize}
          total={displayed.length}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}

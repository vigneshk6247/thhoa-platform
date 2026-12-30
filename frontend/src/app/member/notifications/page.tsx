"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { getScopedMemberNotifications } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { NotificationDetails } from "@/components/portal/NotificationDetails";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function MemberNotificationsPage() {
  const router = useRouter();
  const {
    activeMember,
    areaAdmins,
    notifications,
    markNotificationRead,
    markAllNotificationsReadForMember,
    refreshNotifications,
  } = usePortal();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const activeMemberId = activeMember?.id;

  useEffect(() => {
    if (!activeMemberId) return;
    void refreshNotifications().catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Could not load notifications.");
    });
  }, [activeMemberId, refreshNotifications]);

  const assignedAreaExec = activeMember
    ? areaAdmins.find(
        (e) =>
          e.active &&
          e.email.trim().toLowerCase() ===
            activeMember.email.trim().toLowerCase()
      )
    : undefined;

  const memberNotifications = getScopedMemberNotifications(
    notifications,
    activeMember,
    assignedAreaExec
  );

  const unreadCount = memberNotifications.filter((n) => !n.read).length;

  const displayed =
    filter === "unread"
      ? memberNotifications.filter((n) => !n.read)
      : memberNotifications;
  const pageCount = Math.max(1, Math.ceil(displayed.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageNotifications = displayed.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <MemberShell
      title="Area & Membership Notifications"
      subtitle="Stay updated on meetings scheduled in your assigned area and your membership status."
    >
      {activeMember && (
        <div className="min-w-0 space-y-6">
          {/* Header Bar with Bell + Unread Count + Mark All */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#147D78] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </span>
              <div className="min-w-0">
                <h2 className="break-words font-heading text-base font-extrabold text-[#101E32]">
                  {unreadCount} Unread Notifications • {activeMember.area}
                </h2>
                <p className="text-xs text-[#687586]">
                  Showing alerts scoped strictly to your assigned area and
                  account.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={filter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setFilter("all");
                  setPage(1);
                }}
              >
                All ({memberNotifications.length})
              </Button>
              <Button
                type="button"
                variant={filter === "unread" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setFilter("unread");
                  setPage(1);
                }}
              >
                Unread ({unreadCount})
              </Button>
              {unreadCount > 0 && (
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  onClick={() => {
                    markAllNotificationsReadForMember(activeMember);
                    toast.success("All notifications marked as read.");
                  }}
                >
                  <CheckCheck className="h-4 w-4" />
                  <span>Mark All as Read</span>
                </Button>
              )}
            </div>
          </div>

          {/* Notification History */}
          {displayed.length === 0 ? (
            <EmptyState
              title="No notifications in this view"
              description={
                filter === "unread"
                  ? "You have read all notifications for your area."
                  : `No meetings or alerts have been dispatched for ${activeMember.area} yet.`
              }
              actionLabel={filter === "unread" ? "View History" : undefined}
              onAction={
                filter === "unread"
                  ? () => {
                      setFilter("all");
                      setPage(1);
                    }
                  : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {pageNotifications.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-3xl border p-6 transition-all ${
                    item.read
                      ? "border-[#E5E7EB] bg-white"
                      : "border-[#147D78]/45 bg-white shadow-sm"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          item.type === "success"
                            ? "bg-[#147D78]/15 text-[#147D78]"
                            : item.type === "warning"
                              ? "bg-[#D6A94F]/20 text-[#936c1f]"
                              : "bg-[#101E32]/10 text-[#101E32]"
                        }`}
                      >
                        {item.type === "success" ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : item.type === "info" ? (
                          <Info className="h-5 w-5" />
                        ) : (
                          <Bell className="h-5 w-5" />
                        )}
                      </span>

                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={item.read ? "muted" : "goldSolid"}>
                            {item.read ? "Read" : "Unread"}
                          </Badge>
                          {item.area && (
                            <Badge variant="teal">{item.area}</Badge>
                          )}
                          <span className="text-xs text-[#687586]">
                            Notification Date:{" "}
                            {item.notificationDate ?? item.timestamp}
                          </span>
                        </div>

                        <h3 className="break-words font-heading text-base font-extrabold text-[#101E32]">
                          {item.meetingTitle ?? item.title}
                        </h3>

                        <p className="text-xs leading-relaxed text-[#687586] sm:text-sm">
                          {item.meetingDescription ?? item.message}
                        </p>

                        {(item.meetingDate || item.meetingVenue) && (
                          <div className="mt-2 grid gap-2 rounded-2xl bg-[#F4F2ED]/70 p-3.5 text-xs text-[#172B43] sm:grid-cols-2">
                            {item.meetingDate && (
                              <span className="inline-flex items-center gap-1.5 font-semibold">
                                <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                                {item.meetingDate}
                                {item.meetingTime && (
                                  <span className="inline-flex items-center gap-1 text-[#687586]">
                                    <Clock className="ml-1 h-3 w-3" />
                                    {item.meetingTime}
                                  </span>
                                )}
                              </span>
                            )}
                            {item.meetingVenue && (
                              <span className="inline-flex items-start gap-1.5 font-medium">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                                <span>{item.meetingVenue}</span>
                              </span>
                            )}
                          </div>
                        )}
                        <NotificationDetails
                          notification={item}
                          excludeKeys={
                            item.category === "MEETING"
                              ? ["meetingDate", "meetingTime", "meetingVenue"]
                              : []
                          }
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                      {item.actionHref && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (!item.read) void markNotificationRead(item.id);
                            router.push(item.actionHref!);
                          }}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Open</span>
                        </Button>
                      )}
                      {!item.read && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void markNotificationRead(item.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Mark as Read</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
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
      )}
    </MemberShell>
  );
}

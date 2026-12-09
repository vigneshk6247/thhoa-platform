"use client";

import { useState } from "react";
import {
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function MemberNotificationsPage() {
  const {
    activeMember,
    areaAdmins,
    notifications,
    markNotificationRead,
    markAllNotificationsReadForMember,
  } = usePortal();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const assignedAreaExec = activeMember
    ? areaAdmins.find(
        (e) =>
          e.active &&
          e.email.trim().toLowerCase() ===
            activeMember.email.trim().toLowerCase()
      )
    : undefined;

  // Strictly show only notifications for this member/area (and Area Executives Only alerts exclusively to assigned executives)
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
          (!n.targetMemberId && !n.targetAdminId && n.area === activeMember.area)
        );
      })
    : [];

  const unreadCount = memberNotifications.filter((n) => !n.read).length;

  const displayed =
    filter === "unread"
      ? memberNotifications.filter((n) => !n.read)
      : memberNotifications;

  return (
    <MemberShell
      title="Area & Membership Notifications"
      subtitle="Stay updated on meetings scheduled in your assigned area and your membership status."
    >
      {activeMember && (
        <div className="space-y-6">
          {/* Header Bar with Bell + Unread Count + Mark All */}
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#147D78] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </span>
              <div>
                <h2 className="font-heading text-base font-extrabold text-[#101E32]">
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
                onClick={() => setFilter("all")}
              >
                All ({memberNotifications.length})
              </Button>
              <Button
                type="button"
                variant={filter === "unread" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("unread")}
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
                filter === "unread" ? () => setFilter("all") : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {displayed.map((item) => (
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

                      <div className="space-y-2">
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

                        <h3 className="font-heading text-base font-extrabold text-[#101E32]">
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
                      </div>
                    </div>

                    {!item.read && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => markNotificationRead(item.id)}
                        className="shrink-0"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark as Read</span>
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </MemberShell>
  );
}

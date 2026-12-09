"use client";

import { Bell, Calendar, MapPin } from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";

export default function AreaAdminNotificationsPage() {
  const { activeAdmin, notifications } = usePortal();
  const assignedArea = activeAdmin?.assignedArea ?? "";

  const areaNotifications = notifications.filter((n) => {
    if (n.targetRole === "MEMBER" || n.targetRole === "SUPER_ADMIN") {
      return false;
    }
    return (
      n.area === assignedArea ||
      (activeAdmin?.id && n.targetAdminId === activeAdmin.id) ||
      n.area === "All Tamil Nadu"
    );
  });

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area Notifications — ${assignedArea}`}
      subtitle="Notifications dispatched to approved members within your assigned area."
    >
      {areaNotifications.length === 0 ? (
        <EmptyState
          title="No notifications in this area yet"
          description="Create or edit a meeting in your area to trigger automatic member notifications."
        />
      ) : (
        <div className="space-y-4">
          {areaNotifications.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#147D78]" />
                  <Badge variant="teal">{n.area}</Badge>
                </div>
                <span className="text-xs text-[#687586]">
                  {n.notificationDate} ({n.timestamp})
                </span>
              </div>
              <h2 className="mt-2 font-heading text-base font-extrabold text-[#101E32]">
                {n.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#687586] sm:text-sm">
                {n.message}
              </p>
              {n.meetingDate && (
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#172B43]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                    {n.meetingDate} • {n.meetingTime}
                  </span>
                  {n.meetingVenue && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                      {n.meetingVenue}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}

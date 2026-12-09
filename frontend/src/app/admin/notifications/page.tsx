"use client";

import { useMemo, useState } from "react";
import { Bell, Calendar, MapPin } from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";

export default function AdminNotificationsPage() {
  const { notifications, areas } = usePortal();
  const [areaFilter, setAreaFilter] = useState("All");

  const filtered = useMemo(() => {
    const roleFiltered = notifications.filter(
      (n) => n.targetRole !== "MEMBER" && n.targetRole !== "AREA_EXECUTIVE"
    );
    if (areaFilter === "All") return roleFiltered;
    return roleFiltered.filter((n) => n.area === areaFilter);
  }, [notifications, areaFilter]);

  return (
    <AdminShell
      requiredRole="SUPER_ADMIN"
      title="Statewide Notifications Log"
      subtitle="Track area-targeted meeting alerts and membership status notifications generated in demo mode."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#147D78]" />
            <span className="font-heading text-sm font-extrabold text-[#101E32]">
              Total Notifications ({filtered.length})
            </span>
          </div>
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label="Filter notifications by area"
            className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
          >
            <option value="All">All Areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications for this area"
            description="Notifications appear automatically when meetings are scheduled, edited, or cancelled, or when applications are reviewed."
          />
        ) : (
          <div className="space-y-3.5">
            {filtered.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        n.type === "success"
                          ? "teal"
                          : n.type === "warning"
                            ? "gold"
                            : "navyOutline"
                      }
                    >
                      {n.type.toUpperCase()}
                    </Badge>
                    {n.area && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#147D78]">
                        <MapPin className="h-3.5 w-3.5" />
                        {n.area}
                      </span>
                    )}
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
                  <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[#172B43]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                      {n.meetingDate} ({n.meetingTime})
                    </span>
                    {n.meetingVenue && <span>Venue: {n.meetingVenue}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

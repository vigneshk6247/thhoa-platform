"use client";

import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminNotificationsView } from "@/components/admin/AdminNotificationsView";

export default function AreaAdminNotificationsPage() {
  const { activeAdmin } = usePortal();
  const assignedArea = activeAdmin?.assignedArea ?? "";

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area Notifications — ${assignedArea}`}
      subtitle={`New member registrations, license expiry & renewal alerts, and meeting updates strictly within ${assignedArea}.`}
    >
      <AdminNotificationsView mode="AREA_ADMIN" />
    </AdminShell>
  );
}

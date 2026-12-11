"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { AdminNotificationsView } from "@/components/admin/AdminNotificationsView";

export default function AdminNotificationsPage() {
  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Statewide Notifications Log"
      subtitle="Track new member registrations across all districts, license expiry alerts, renewal activity, and meeting updates."
    >
      <AdminNotificationsView mode="SUPER_ADMIN" />
    </AdminShell>
  );
}

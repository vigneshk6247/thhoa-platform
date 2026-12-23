"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { AdminNotificationsView } from "@/components/admin/AdminNotificationsView";

export default function AdminNotificationsPage() {
  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Statewide Notifications Log"
      subtitle="Track paid applications, area certificate submissions, branch reviews, license activity, and statewide meeting updates."
    >
      <AdminNotificationsView mode="SUPER_ADMIN" />
    </AdminShell>
  );
}

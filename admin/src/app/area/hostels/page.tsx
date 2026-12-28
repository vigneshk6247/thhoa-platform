"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { HostelManagementWorkspace } from "@/components/portal/HostelManagementWorkspace";

export default function AreaAdminHostelsPage() {
  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title="My Hostels & PG Branches"
      subtitle="Register and manage your hostel branches within your assigned areas or expand into new zones."
    >
      <HostelManagementWorkspace actor="AREA_ADMIN" view="mine" />
    </AdminShell>
  );
}

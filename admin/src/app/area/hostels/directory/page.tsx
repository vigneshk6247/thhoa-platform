"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { HostelManagementWorkspace } from "@/components/portal/HostelManagementWorkspace";

export default function AreaHostelDirectoryPage() {
  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title="Area Hostel Directory"
      subtitle="View registered hostels across your assigned areas. This directory is read-only."
    >
      <HostelManagementWorkspace actor="AREA_ADMIN" view="directory" />
    </AdminShell>
  );
}

"use client";

import { formatAdminAssignedAreas } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminLicenseWorkspace } from "@/components/licenses/AdminLicenseWorkspace";

export default function AreaAdminLicensesPage() {
  const { activeAdmin } = usePortal();
  const area =
    formatAdminAssignedAreas(activeAdmin) || (activeAdmin?.assignedArea ?? "");

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`Area License Management — ${area}`}
      subtitle="Review license status within your assigned area, approve renewal applications, and export area-scoped Excel reports."
    >
      <AdminLicenseWorkspace mode="AREA_ADMIN" />
    </AdminShell>
  );
}

"use client";

import { formatAdminAssignedAreas } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AreaAdminMyDocumentsWorkspace } from "@/components/licenses/AreaAdminMyDocumentsWorkspace";

export default function AreaAdminDocumentsPage() {
  const { activeAdmin } = usePortal();
  const area =
    formatAdminAssignedAreas(activeAdmin) || (activeAdmin?.assignedArea ?? "");

  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title={`My Documents — ${area}`}
      subtitle="Upload new statutory documents, renew existing licenses, preview or download original files, and track approval status."
    >
      <AreaAdminMyDocumentsWorkspace />
    </AdminShell>
  );
}

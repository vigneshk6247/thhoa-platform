"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { AdminLicenseWorkspace } from "@/components/licenses/AdminLicenseWorkspace";

export default function SuperAdminLicensesPage() {
  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="License Management & Excel Reports"
      subtitle="Monitor statutory licenses across all Tamil Nadu districts and areas, approve first-time submissions, and download filtered Excel reports."
    >
      <AdminLicenseWorkspace mode="SUPER_ADMIN" />
    </AdminShell>
  );
}

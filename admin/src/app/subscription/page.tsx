"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { SubscriptionOptionsCard } from "@/components/portal/SubscriptionOptionsCard";

export default function AdminSubscriptionPage() {
  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="Lifetime Subscription Membership"
      subtitle="Official TNHOA Administrators (Super Admin & State Admins) hold active Lifetime Subscription standing."
    >
      <SubscriptionOptionsCard mode="admin" />
    </AdminShell>
  );
}

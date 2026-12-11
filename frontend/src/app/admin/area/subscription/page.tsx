"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { SubscriptionOptionsCard } from "@/components/portal/SubscriptionOptionsCard";

export default function AreaAdminSubscriptionPage() {
  return (
    <AdminShell
      requiredRole="AREA_ADMIN"
      title="Area Executive Lifetime Subscription"
      subtitle="All TNHOA Area Executive Admins hold active Elite Lifetime Subscription status across their tenure."
    >
      <SubscriptionOptionsCard mode="admin" />
    </AdminShell>
  );
}

"use client";

import { MemberShell } from "@/components/member/MemberShell";
import { SubscriptionOptionsCard } from "@/components/portal/SubscriptionOptionsCard";

export default function MemberSubscriptionPage() {
  return (
    <MemberShell
      title="Membership Subscription"
      subtitle="View your registered subscription plan or purchase the Elite Lifetime Subscription pack."
    >
      <SubscriptionOptionsCard mode="member" />
    </MemberShell>
  );
}

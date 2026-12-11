"use client";

import { MemberShell } from "@/components/member/MemberShell";
import { HostelManagementWorkspace } from "@/components/portal/HostelManagementWorkspace";

export default function MemberHostelsPage() {
  return (
    <MemberShell
      title="Hostel & PG Branch Management"
      subtitle="Add and manage multiple hostel branches under your approved TNHOA membership."
    >
      <HostelManagementWorkspace actor="MEMBER" />
    </MemberShell>
  );
}

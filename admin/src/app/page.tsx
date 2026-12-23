"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePortal } from "@/components/providers/PortalProvider";

export default function AdminEntryPage() {
  const router = useRouter();
  const { activeAdmin, isRestoringSession } = usePortal();

  useEffect(() => {
    if (!isRestoringSession) {
      router.replace(activeAdmin ? "/dashboard" : "/login");
    }
  }, [activeAdmin, isRestoringSession, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1728] text-sm font-semibold text-slate-300">
      Loading TNHOA Admin Panel...
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePortal } from "@/components/providers/PortalProvider";

export default function AdminEntryPage() {
  const router = useRouter();
  const { activeAdmin } = usePortal();

  useEffect(() => {
    router.replace(activeAdmin ? "/admin/dashboard" : "/admin/login");
  }, [activeAdmin, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1728] text-sm font-semibold text-slate-300">
      Loading TNHOA Admin Panel...
    </div>
  );
}

"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FileSpreadsheet, FileText } from "lucide-react";
import { computeAreaDocEffectiveStatus } from "@/services/areaDocument.service";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminLicenseWorkspace } from "@/components/licenses/AdminLicenseWorkspace";
import { SuperAdminAreaDocumentsReview } from "@/components/licenses/SuperAdminAreaDocumentsReview";
import { cn } from "@/lib/utils";

function SuperAdminLicensesContent() {
  const searchParams = useSearchParams();
  const { areaAdminDocuments } = usePortal();
  const initialTab =
    searchParams.get("tab") === "area-docs" ? "area-docs" : "members";
  const [activeTab, setActiveTab] = useState<"members" | "area-docs">(
    initialTab
  );
  const [syncedTabParam, setSyncedTabParam] = useState(
    searchParams.get("tab")
  );

  const currentTabParam = searchParams.get("tab");
  if (currentTabParam !== syncedTabParam) {
    setSyncedTabParam(currentTabParam);
    if (currentTabParam === "area-docs") {
      setActiveTab("area-docs");
    } else if (currentTabParam === "members") {
      setActiveTab("members");
    }
  }

  const pendingAreaDocs = areaAdminDocuments.filter(
    (d) => computeAreaDocEffectiveStatus(d) === "PENDING"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-2">
        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={cn(
            "inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors",
            activeTab === "members"
              ? "bg-[#101E32] text-white"
              : "text-[#687586] hover:bg-[#F4F2ED] hover:text-[#101E32]"
          )}
        >
          <FileSpreadsheet className="h-4 w-4 text-[#D6A94F]" />
          <span>Member Hostel Licenses</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("area-docs")}
          className={cn(
            "inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors",
            activeTab === "area-docs"
              ? "bg-[#101E32] text-white"
              : "text-[#687586] hover:bg-[#F4F2ED] hover:text-[#101E32]"
          )}
        >
          <FileText className="h-4 w-4 text-[#147D78]" />
          <span>Area Admin Documents</span>
          {pendingAreaDocs > 0 && (
            <span className="rounded-full bg-[#D6A94F] px-2 py-0.5 text-[10px] font-bold text-[#101E32]">
              {pendingAreaDocs}
            </span>
          )}
        </button>
      </div>

      {activeTab === "members" ? (
        <AdminLicenseWorkspace mode="SUPER_ADMIN" />
      ) : (
        <SuperAdminAreaDocumentsReview />
      )}
    </div>
  );
}

export default function SuperAdminLicensesPage() {
  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="License Management & Area Admin Documents"
      subtitle="Monitor member statutory licenses across Tamil Nadu, review Area Admin document submissions, and download filtered Excel reports."
    >
      <Suspense
        fallback={
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#687586]">
            Loading license workspace...
          </div>
        }
      >
        <SuperAdminLicensesContent />
      </Suspense>
    </AdminShell>
  );
}

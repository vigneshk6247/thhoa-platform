"use client";

import { useMemo, useState } from "react";
import { Award, CreditCard, Search } from "lucide-react";
import { isMemberApproved } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { AdminShell } from "@/components/admin/AdminShell";
import { DigitalCertificate } from "@/components/portal/DigitalCertificate";
import { DigitalIdCard } from "@/components/portal/DigitalIdCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function AdminCertificatesPage() {
  const { members } = usePortal();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const approvedMembers = useMemo(
    () => members.filter(isMemberApproved),
    [members]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return approvedMembers;
    return approvedMembers.filter(
      (m) =>
        m.ownerName.toLowerCase().includes(q) ||
        m.hostelName.toLowerCase().includes(q) ||
        (m.membershipNumber ?? "").toLowerCase().includes(q) ||
        m.area.toLowerCase().includes(q)
    );
  }, [approvedMembers, search]);

  const activeMember =
    filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? null;

  return (
    <AdminShell
      requiredRole="SUPER_ADMIN"
      title="Membership Certificates & Digital ID Cards"
      subtitle="Preview, download, and print certificates and QR-verified digital ID cards for approved members."
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-heading text-base font-extrabold text-[#101E32]">
              Approved Members Eligible ({approvedMembers.length})
            </p>
            <p className="text-xs text-[#687586]">
              Select a member below to inspect or download their Certificate and
              ID Card.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search approved members..."
              className="pl-10"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No approved members found"
            description="Approve pending membership applications first to generate digital certificates and ID cards."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {filtered.map((m) => {
                const isSelected = activeMember?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#101E32] bg-[#101E32] text-white shadow-md"
                        : "border-[#E5E7EB] bg-white text-[#101E32] hover:border-[#147D78]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-extrabold">
                        {m.ownerName}
                      </span>
                      <Badge variant={isSelected ? "goldSolid" : "teal"}>
                        Approved
                      </Badge>
                    </div>
                    <p
                      className={`mt-1 text-xs font-semibold ${
                        isSelected ? "text-[#D6A94F]" : "text-[#147D78]"
                      }`}
                    >
                      {m.membershipNumber ?? m.applicationRef}
                    </p>
                    <p
                      className={`mt-0.5 truncate text-xs ${
                        isSelected ? "text-slate-300" : "text-[#687586]"
                      }`}
                    >
                      {m.hostelName} • {m.area}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeMember && (
              <div className="space-y-8 lg:col-span-8">
                <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6">
                  <h2 className="mb-4 inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                    <Award className="h-5 w-5 text-[#D6A94F]" />
                    <span>Digital Membership Certificate</span>
                  </h2>
                  <DigitalCertificate member={activeMember} />
                </div>

                <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6">
                  <h2 className="mb-4 inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                    <CreditCard className="h-5 w-5 text-[#147D78]" />
                    <span>Digital Member ID Card</span>
                  </h2>
                  <DigitalIdCard member={activeMember} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

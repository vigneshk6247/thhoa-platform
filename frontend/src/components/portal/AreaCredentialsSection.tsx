"use client";

import { useMemo } from "react";
import { Award, Building2, CheckCircle2, CreditCard, MapPin } from "lucide-react";
import { buildAreaCredentialRecords } from "@/lib/portalHelpers";
import type { HostelRecord, MemberAccount } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { DigitalCertificate } from "@/components/portal/DigitalCertificate";
import { DigitalIdCard } from "@/components/portal/DigitalIdCard";
import { Badge } from "@/components/ui/badge";

interface AreaCredentialsSectionProps {
  member: MemberAccount;
  memberHostels?: HostelRecord[];
  showFullCards?: boolean;
}

export function AreaCredentialsSection({
  member,
  memberHostels,
  showFullCards = true,
}: AreaCredentialsSectionProps) {
  const { hostels, areas } = usePortal();

  const resolvedHostels = useMemo(
    () => memberHostels ?? hostels.filter((h) => h.ownerId === member.id),
    [hostels, member.id, memberHostels]
  );

  const areaCredentials = useMemo(
    () => buildAreaCredentialRecords(member, resolvedHostels, areas),
    [areas, member, resolvedHostels]
  );

  return (
    <div className="space-y-6">
      {/* Summary Header & Table / Mobile Cards */}
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                <Award className="h-5 w-5 text-[#D6A94F]" />
                <span>
                  Area-wise Certificates &amp; Digital ID Cards (
                  {areaCredentials.length})
                </span>
              </h2>
              <Badge variant="teal">
                {areaCredentials.length}{" "}
                {areaCredentials.length === 1
                  ? "Registered Area"
                  : "Registered Areas"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[#687586]">
              Every registered operating area under membership{" "}
              <strong className="text-[#101E32]">
                {member.membershipNumber ?? member.applicationRef}
              </strong>{" "}
              retains its own Certificate and Digital ID Card without replacing
              existing ones.
            </p>
          </div>
          <Badge variant="muted">Multi-Area Supported</Badge>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[11px] font-bold uppercase tracking-wider text-[#687586]">
                <th className="py-3 pr-4">Area Name</th>
                <th className="py-3 pr-4">Hostel / Branch Name</th>
                <th className="py-3 pr-4">Certificate Number</th>
                <th className="py-3 pr-4">Issue Date</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Certificate Actions</th>
                <th className="py-3">ID Card Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {areaCredentials.map((cred) => (
                <tr key={cred.id} className="align-middle hover:bg-[#FAF8F4]/70">
                  <td className="py-4 pr-4">
                    <p className="font-bold text-[#101E32]">{cred.area}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="text-[11px] text-[#687586]">
                        {cred.district} District
                      </span>
                      <Badge
                        variant={cred.isPrimaryArea ? "gold" : "teal"}
                        className="text-[10px]"
                      >
                        {cred.isPrimaryArea ? "Primary" : "Additional"}
                      </Badge>
                    </div>
                  </td>
                  <td className="py-4 pr-4">
                    <p className="font-semibold text-[#101E32]">
                      {cred.branchName}
                    </p>
                    {cred.branchCount > 1 && (
                      <p className="mt-0.5 text-[11px] text-[#147D78]">
                        +{cred.branchCount - 1} more branch
                        {cred.branchCount - 1 > 1 ? "es" : ""} in area
                      </p>
                    )}
                  </td>
                  <td className="py-4 pr-4 font-heading font-extrabold text-[#147D78]">
                    {cred.certificateNumber}
                  </td>
                  <td className="py-4 pr-4 font-medium text-[#172B43]">
                    {cred.issueDate}
                  </td>
                  <td className="py-4 pr-4">
                    <Badge variant="teal">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>
                        {cred.approvalStatus === "APPROVED"
                          ? "Approved"
                          : "Active"}
                      </span>
                    </Badge>
                  </td>
                  <td className="py-4 pr-4">
                    <DigitalCertificate
                      member={member}
                      areaCredential={cred}
                      actionMode="row-actions"
                    />
                  </td>
                  <td className="py-4">
                    <DigitalIdCard
                      member={member}
                      areaCredential={cred}
                      actionMode="row-actions"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile / Tablet Responsive Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:hidden">
          {areaCredentials.map((cred) => (
            <div
              key={cred.id}
              className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4]/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={cred.isPrimaryArea ? "goldSolid" : "teal"}>
                      {cred.area}
                    </Badge>
                    <Badge variant="teal">
                      {cred.approvalStatus === "APPROVED"
                        ? "Approved"
                        : "Active"}
                    </Badge>
                  </div>
                  <h3 className="mt-2 font-heading text-sm font-extrabold text-[#101E32]">
                    {cred.branchName}
                  </h3>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5E7EB] bg-white p-3 text-xs">
                <div>
                  <dt className="text-[#687586]">Certificate No.</dt>
                  <dd className="mt-0.5 font-heading font-extrabold text-[#147D78]">
                    {cred.certificateNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#687586]">Issue Date</dt>
                  <dd className="mt-0.5 font-semibold text-[#101E32]">
                    {cred.issueDate}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-[#E5E7EB] pt-3">
                <DigitalCertificate
                  member={member}
                  areaCredential={cred}
                  actionMode="row-actions"
                />
                <DigitalIdCard
                  member={member}
                  areaCredential={cred}
                  actionMode="row-actions"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full Area-by-Area Certificate & Front/Back ID Card Previews */}
      {showFullCards && (
        <div className="space-y-6">
          {areaCredentials.map((cred, idx) => (
            <section
              key={cred.id}
              className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#101E32] font-heading text-xs font-extrabold text-[#D6A94F]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="font-heading text-base font-extrabold text-[#101E32] sm:text-lg">
                      {cred.area} — {cred.branchName}
                    </h3>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#687586]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                      {cred.district} District
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-[#147D78]" />
                      Cert: {cred.certificateNumber}
                    </span>
                    <span>Issued: {cred.issueDate}</span>
                  </p>
                </div>
                <Badge variant={cred.isPrimaryArea ? "gold" : "teal"}>
                  {cred.isPrimaryArea
                    ? "Primary Registered Area"
                    : "Additional Registered Area"}
                </Badge>
              </div>

              <div className="grid gap-6 xl:grid-cols-12">
                <div className="xl:col-span-7 space-y-3">
                  <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    <Award className="h-4 w-4 text-[#D6A94F]" />
                    <span>Area Membership Certificate</span>
                  </p>
                  <DigitalCertificate
                    member={member}
                    areaCredential={cred}
                    compact
                  />
                </div>
                <div className="xl:col-span-5 space-y-3">
                  <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#101E32]">
                    <CreditCard className="h-4 w-4 text-[#147D78]" />
                    <span>Area Digital ID Card (Front &amp; Back)</span>
                  </p>
                  <DigitalIdCard member={member} areaCredential={cred} />
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

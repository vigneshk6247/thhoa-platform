"use client";

import { useMemo, useState } from "react";
import { Award, Building2, CreditCard, MapPin, ShieldCheck } from "lucide-react";
import {
  buildAreaCredentialRecords,
  formatDisplayDate,
  formatMemberAssociationRole,
  resolveMemberAssociationRole,
} from "@/lib/portalHelpers";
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
}: AreaCredentialsSectionProps) {
  const { hostels, areas, areaAdmins } = usePortal();

  const resolvedHostels = useMemo(
    () =>
      memberHostels ??
      hostels.filter((h) => h.ownerId === (member.backendUserId ?? member.id)),
    [hostels, member.backendUserId, member.id, memberHostels]
  );

  const areaCertificates = useMemo(
    () => buildAreaCredentialRecords(member, resolvedHostels, areas),
    [areas, member, resolvedHostels]
  );

  const [selectedCertId, setSelectedCertId] = useState<string>(
    areaCertificates[0]?.id ?? ""
  );

  const activeCertificate =
    areaCertificates.find((c) => c.id === selectedCertId) ??
    areaCertificates[0];

  const currentRole = resolveMemberAssociationRole(member, areaAdmins);
  const roleLabel = formatMemberAssociationRole(
    currentRole,
    member.customRoleLabel
  );

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* 1. Common Digital Membership ID Card (Single Card Across All Areas) */}
      <div className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                <CreditCard className="h-5 w-5 text-[#147D78]" />
                <span>Common Digital Membership ID Card</span>
              </h2>
              <Badge
                variant={currentRole === "AREA_ADMIN" ? "goldSolid" : "teal"}
              >
                <ShieldCheck className="h-3 w-3" />
                <span>Role: {roleLabel}</span>
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[#687586]">
              One common association ID card (
              <strong className="text-[#101E32]">
                {member.membershipNumber ?? member.applicationRef}
              </strong>
              ) covers all {areaCertificates.length} registered{" "}
              {areaCertificates.length === 1 ? "area" : "areas"}. Promotions
              update your role automatically without issuing separate ID cards.
            </p>
          </div>
          <Badge variant="muted">1 Common ID Card</Badge>
        </div>

        <DigitalIdCard member={member} />
      </div>

      {/* 2. Single-Area Membership Certificates (1 Certificate Per Distinct Registered Area) */}
      <div className="min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                <Award className="h-5 w-5 text-[#D6A94F]" />
                <span>
                  Area Membership{" "}
                  {areaCertificates.length === 1
                    ? "Certificate"
                    : `Certificates (${areaCertificates.length})`}
                </span>
              </h2>
              <Badge variant="gold">Single Certificate Per Area</Badge>
            </div>
            <p className="mt-1 text-xs text-[#687586]">
              Each registered area receives one official TNHOA certificate.
              Adding additional hostel branches inside an already-registered
              area attaches them to that area&apos;s existing certificate without
              creating duplicate area certificates.
            </p>
          </div>
        </div>

        {/* Registered Area Certificates Table */}
        <div className="space-y-3 xl:hidden">
          {areaCertificates.map((cred) => {
            const isSelected = activeCertificate?.id === cred.id;
            return (
              <article
                key={cred.id}
                className={`min-w-0 rounded-2xl border p-4 ${
                  isSelected
                    ? "border-[#147D78]/35 bg-[#147D78]/5"
                    : "border-[#E5E7EB] bg-white"
                }`}
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCertId(cred.id)}
                    className="min-w-0 text-left"
                  >
                    <span className="block break-words font-bold text-[#101E32]">
                      {cred.area}
                    </span>
                    <span className="block text-xs text-[#687586]">
                      {cred.district}
                    </span>
                  </button>
                  <Badge variant={cred.isPrimaryArea ? "gold" : "teal"}>
                    {cred.isPrimaryArea ? "Primary Area" : "Approved"}
                  </Badge>
                </div>

                <dl className="mt-4 grid min-w-0 grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="min-w-0">
                    <dt className="font-bold uppercase tracking-wider text-[#687586]">
                      Hostel / Branches Covered
                    </dt>
                    <dd className="mt-1 break-words font-semibold text-[#101E32]">
                      {cred.branchName}
                      {cred.additionalBranchNames.length > 0 &&
                        ` +${cred.additionalBranchNames.length}: ${cred.additionalBranchNames.join(", ")}`}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-bold uppercase tracking-wider text-[#687586]">
                      Certificate No.
                    </dt>
                    <dd className="mt-1 break-all font-mono font-bold text-[#147D78]">
                      {cred.certificateNumber}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="font-bold uppercase tracking-wider text-[#687586]">
                      Issue Date
                    </dt>
                    <dd className="mt-1 font-semibold text-[#172B43]">
                      {formatDisplayDate(cred.issueDate) || cred.issueDate}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-t border-[#E5E7EB] pt-3">
                  <DigitalCertificate
                    member={member}
                    areaCredential={cred}
                    actionMode="row-actions"
                  />
                </div>
              </article>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto overscroll-x-contain rounded-2xl border border-[#E5E7EB] xl:block">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-[#F4F2ED] text-[11px] font-bold uppercase tracking-wider text-[#101E32]">
              <tr>
                <th className="px-4 py-3">Registered Area</th>
                <th className="px-4 py-3">Hostel / Branches Covered</th>
                <th className="px-4 py-3">Certificate No.</th>
                <th className="px-4 py-3">Issue Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Certificate Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] bg-white">
              {areaCertificates.map((cred) => {
                const isSelected = activeCertificate?.id === cred.id;
                return (
                  <tr
                    key={cred.id}
                    onClick={() => setSelectedCertId(cred.id)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? "bg-[#147D78]/5" : "hover:bg-[#F4F2ED]/50"
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                        <div>
                          <p className="font-bold text-[#101E32]">
                            {cred.area}
                          </p>
                          <p className="text-[11px] text-[#687586]">
                            {cred.district}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-1.5">
                        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6A94F]" />
                        <div>
                          <p className="font-semibold text-[#101E32]">
                            {cred.branchName}
                          </p>
                          {cred.additionalBranchNames.length > 0 && (
                            <p className="text-[11px] text-[#687586]">
                              +{cred.additionalBranchNames.length} additional:{" "}
                              {cred.additionalBranchNames.join(", ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-[#147D78]">
                      {cred.certificateNumber}
                    </td>
                    <td className="px-4 py-3.5 text-[#172B43]">
                      {formatDisplayDate(cred.issueDate) || cred.issueDate}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="teal">
                        {cred.isPrimaryArea ? "Primary Area" : "Approved"}
                      </Badge>
                    </td>
                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DigitalCertificate
                        member={member}
                        areaCredential={cred}
                        actionMode="row-actions"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Full Certificate Preview & Download */}
        {activeCertificate && (
          <div className="pt-2">
            {areaCertificates.length > 1 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                  Previewing Area Certificate:
                </span>
                {areaCertificates.map((cred) => (
                  <button
                    key={cred.id}
                    type="button"
                    onClick={() => setSelectedCertId(cred.id)}
                    className={`break-words rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      activeCertificate.id === cred.id
                        ? "bg-[#101E32] text-[#D6A94F]"
                        : "bg-[#F4F2ED] text-[#172B43] hover:bg-[#E5E7EB]"
                    }`}
                  >
                    {cred.area}
                  </button>
                ))}
              </div>
            )}
            <DigitalCertificate
              member={member}
              areaCredential={activeCertificate}
            />
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { Building2, Mail, MapPin, Phone } from "lucide-react";
import { getMemberAllHostels } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import type { MemberAccount } from "@/types/portal";
import { MembershipStatusBadge } from "./MembershipStatusBadge";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { Badge } from "@/components/ui/badge";

interface MemberProfileCardProps {
  member: MemberAccount;
  actions?: React.ReactNode;
}

export function MemberProfileCard({ member, actions }: MemberProfileCardProps) {
  const { hostels } = usePortal();
  const memberHostels = getMemberAllHostels(member, hostels);

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-4 shadow-2xs transition-shadow hover:shadow-md sm:p-6">
      <div>
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]">
              <MemberProfilePhoto
                member={member}
                alt={member.ownerName}
                fill
                sizes="56px"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <h3 className="break-words font-heading text-base font-extrabold text-[#101E32]">
                {member.ownerName}
              </h3>
              <p className="break-words text-xs font-semibold text-[#147D78]">
                {member.membershipNumber ?? member.applicationRef}
              </p>
            </div>
          </div>
          <MembershipStatusBadge status={member.membershipStatus} />
        </div>
        <div className="mt-3">
          <Badge variant={member.subscriptionTier === "ELITE_LIFETIME" ? "goldSolid" : "teal"}>
            {member.subscriptionTier === "ELITE_LIFETIME"
              ? "Elite Lifetime Plan"
              : "Ordinary Annual Year Plan"}
          </Badge>
        </div>

        <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#687586]">
          <div className="flex items-center justify-between gap-2 font-semibold text-[#101E32]">
            <p className="flex min-w-0 items-center gap-2">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
              <span className="break-words">{member.hostelName}</span>
            </p>
            {memberHostels.length > 1 && (
              <Badge variant="gold" className="shrink-0">
                {memberHostels.length} Hostels
              </Badge>
            )}
          </div>
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span className="break-words">
              {member.district} • {member.area}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span>{member.phone}</span>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span className="break-all">{member.email}</span>
          </p>
        </div>
      </div>

      {actions && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-4">
          {actions}
        </div>
      )}
    </article>
  );
}

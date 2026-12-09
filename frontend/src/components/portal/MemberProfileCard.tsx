"use client";

import { Building2, Mail, MapPin, Phone } from "lucide-react";
import type { MemberAccount } from "@/types/portal";
import { MembershipStatusBadge } from "./MembershipStatusBadge";
import { SafeImage } from "@/components/shared/SafeImage";

interface MemberProfileCardProps {
  member: MemberAccount;
  actions?: React.ReactNode;
}

export function MemberProfileCard({ member, actions }: MemberProfileCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]">
              <SafeImage
                src={member.ownerPhoto || "/images/user-icon.webp"}
                alt={member.ownerName}
                fill
                sizes="56px"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-heading text-base font-extrabold text-[#101E32]">
                {member.ownerName}
              </h3>
              <p className="truncate text-xs font-semibold text-[#147D78]">
                {member.membershipNumber ?? member.applicationRef}
              </p>
            </div>
          </div>
          <MembershipStatusBadge status={member.membershipStatus} />
        </div>

        <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#687586]">
          <p className="flex items-center gap-2 font-semibold text-[#101E32]">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span className="truncate">{member.hostelName}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span className="truncate">
              {member.district} • {member.area}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span>{member.phone}</span>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#147D78]" />
            <span className="truncate">{member.email}</span>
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

"use client";

import {
  Building2,
  Calendar,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  formatDisplayDate,
  getMemberAllHostels,
  normalizeAreaKey,
  resolveDistrictForArea,
} from "@/lib/portalHelpers";
import type { MemberAccount } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { HostelMediaGallery } from "@/components/portal/HostelMediaGallery";
import { Badge } from "@/components/ui/badge";

interface MemberHostelsListProps {
  member: MemberAccount;
  areaHighlight?: string;
}

export function MemberHostelsList({
  member,
  areaHighlight,
}: MemberHostelsListProps) {
  const { hostels, areas } = usePortal();
  const memberHostels = getMemberAllHostels(member, hostels);
  const highlightKey = areaHighlight ? normalizeAreaKey(areaHighlight) : "";

  return (
    <div className="space-y-3 border-t border-[#E5E7EB] pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 font-heading text-base font-extrabold text-[#101E32]">
          <Building2 className="h-4 w-4 text-[#147D78]" />
          <span>
            Registered Hostels &amp; Branches ({memberHostels.length})
          </span>
        </h3>
        <Badge variant="muted">
          {memberHostels.reduce((sum, h) => sum + (h.bedCapacity || 0), 0)} Total
          Beds
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {memberHostels.map((h) => {
          const district =
            h.district ?? resolveDistrictForArea(h.area, areas, member.district);
          const isAreaHighlighted =
            Boolean(highlightKey) && normalizeAreaKey(h.area) === highlightKey;
          return (
            <article
              key={h.id}
              className={`rounded-2xl border p-4 text-xs transition-colors ${
                isAreaHighlighted
                  ? "border-[#147D78]/50 bg-[#147D78]/5"
                  : "border-[#E5E7EB] bg-[#FAF8F4]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-heading text-sm font-extrabold text-[#101E32]">
                    {h.name}
                  </h4>
                  <p className="mt-0.5 flex items-center gap-1 font-semibold text-[#147D78]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>
                      {district} • {h.area}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={h.isPrimaryBranch ? "gold" : "teal"}>
                    {h.isPrimaryBranch ? "Primary Hostel" : "Additional Branch"}
                  </Badge>
                </div>
              </div>

              <dl className="mt-3 space-y-1.5 border-t border-[#E5E7EB] pt-2.5 text-[#687586]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#147D78]" />
                    <span>Capacity</span>
                  </dt>
                  <dd className="font-bold text-[#101E32]">
                    {h.bedCapacity} beds
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                    <span>Contact</span>
                  </dt>
                  <dd className="font-semibold text-[#101E32]">
                    {h.contactNumber}
                  </dd>
                </div>
                {h.certificateNumber && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#D6A94F]" />
                      <span>Area Cert No.</span>
                    </dt>
                    <dd className="font-mono font-bold text-[#147D78]">
                      {h.certificateNumber}
                    </dd>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                    <span>Registered</span>
                  </dt>
                  <dd className="font-medium text-[#101E32]">
                    {formatDisplayDate(h.registeredDate ?? h.createdAt) || "Unavailable"}
                  </dd>
                </div>
                <div className="pt-1">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-[#687586]">
                    Address
                  </dt>
                  <dd className="mt-0.5 text-[#172B43]">
                    {h.address} – {h.pinCode}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 border-t border-[#E5E7EB] pt-3">
                <HostelMediaGallery hostel={h} compact />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

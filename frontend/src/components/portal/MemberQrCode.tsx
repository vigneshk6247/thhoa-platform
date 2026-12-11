"use client";

import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck } from "lucide-react";
import {
  formatMemberAssociationRole,
  generateCommonIdCardQrData,
  resolveMemberAssociationRole,
} from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { SafeImage } from "@/components/shared/SafeImage";
import type { MemberAccount } from "@/types/portal";

interface MemberQrCodeProps {
  member: MemberAccount;
  size?: number;
  showCaption?: boolean;
}

export function MemberQrCode({
  member,
  size = 128,
  showCaption = true,
}: MemberQrCodeProps) {
  const { areaAdmins } = usePortal();
  const currentRole = resolveMemberAssociationRole(member, areaAdmins);
  const roleLabel = formatMemberAssociationRole(
    currentRole,
    member.customRoleLabel
  );
  const qrValue = generateCommonIdCardQrData(member, currentRole);
  const ownerPhotoSrc = member.ownerPhoto || "/images/user-icon.webp";
  const badgeDiameter = Math.max(28, Math.round(size * 0.32));

  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs">
      <div className="relative flex items-center justify-center">
        <QRCodeSVG
          value={qrValue}
          size={size}
          level="H"
          bgColor="#FFFFFF"
          fgColor="#101E32"
        />
        <div
          style={{ width: badgeDiameter, height: badgeDiameter }}
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-[3px] border-white bg-[#F4F2ED] shadow-xs ring-1 ring-[#D6A94F]/50"
        >
          <SafeImage
            src={ownerPhotoSrc}
            alt=""
            fill
            sizes="36px"
            className="object-cover object-top"
          />
        </div>
      </div>
      {showCaption && (
        <div className="mt-2.5 text-center">
          <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#147D78]">
            <ShieldCheck className="h-3 w-3" />
            <span>{roleLabel} Verification QR</span>
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#101E32]">
            {member.membershipNumber ?? member.applicationRef}
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck } from "lucide-react";
import { generateMockQrData } from "@/lib/portalHelpers";
import type { MemberAccount } from "@/types/portal";

interface MemberQrCodeProps {
  member: MemberAccount;
  size?: number;
  showCaption?: boolean;
}

export function MemberQrCode({
  member,
  size = 112,
  showCaption = true,
}: MemberQrCodeProps) {
  const qrValue = generateMockQrData(member);

  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs">
      <QRCodeSVG
        value={qrValue}
        size={size}
        level="M"
        bgColor="#FFFFFF"
        fgColor="#101E32"
      />
      {showCaption && (
        <div className="mt-2.5 text-center">
          <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#147D78]">
            <ShieldCheck className="h-3 w-3" />
            <span>Demo Verification QR</span>
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#101E32]">
            {member.membershipNumber ?? member.applicationRef}
          </p>
        </div>
      )}
    </div>
  );
}

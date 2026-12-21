"use client";

import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Award, Download, Eye, Printer, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { associationConfig } from "@/data/association";
import { generateMockQrData, getMembershipValidityLabel } from "@/lib/portalHelpers";
import type { AreaCredentialRecord, MemberAccount } from "@/types/portal";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/shared/SafeImage";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { loadMemberProfileImage } from "@/services/profile-photo.service";

interface DigitalCertificateProps {
  member: MemberAccount;
  compact?: boolean;
  areaCredential?: AreaCredentialRecord;
  actionMode?: "full" | "row-actions";
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function CertificateSurface({
  member,
  membershipNo,
  certificateNo,
  hostelName,
  district,
  area,
  areaRoleLabel,
  approvalDate,
  validityDate,
  qrValue,
  compact,
}: {
  member: MemberAccount;
  membershipNo: string;
  certificateNo: string;
  hostelName: string;
  district: string;
  area: string;
  areaRoleLabel: string;
  approvalDate: string;
  validityDate: string;
  qrValue: string;
  compact: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border-4 border-[#101E32] bg-[#FAF8F4] p-2 shadow-xl">
      <div className="rounded-xl border-2 border-[#D6A94F] bg-[#FAF8F4] overflow-hidden">
        {/* Top Institutional Banner */}
        <div className="flex flex-wrap items-center gap-3 bg-[#101E32] px-4 py-4 text-white sm:gap-4 sm:px-6 sm:py-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
            <SafeImage
              src={associationConfig.logo.src}
              alt={associationConfig.logo.alt}
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
              Regd. Under TN Societies Registration Act, 1975 • Reg No:{" "}
              {associationConfig.registrationNumber}
            </p>
            <h3 className="mt-0.5 font-heading text-base font-extrabold tracking-tight sm:text-xl">
              {associationConfig.fullName}
            </h3>
          </div>
          <div className="hidden items-center gap-1.5 rounded-full border border-[#D6A94F]/40 bg-[#D6A94F]/15 px-3 py-1 text-[11px] font-bold text-[#D6A94F] sm:inline-flex">
            <Award className="h-3.5 w-3.5" />
            <span>{areaRoleLabel}</span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-8">
          <div className="grid gap-6 md:grid-cols-12 md:items-start">
            <div className="md:col-span-9">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#147D78]">
                Certificate of Membership
              </p>
              <h4 className="mt-2 break-words font-heading text-2xl font-extrabold text-[#101E32] sm:text-3xl">
                {member.ownerName}
              </h4>
              <p className="mt-1.5 text-xs text-[#687586] sm:text-sm">
                is hereby recognized as an approved &amp; active member
                representing:
              </p>
              <p className="mt-1.5 break-words font-heading text-lg font-extrabold text-[#101E32] sm:text-xl">
                {hostelName}
              </p>

              <dl className="mt-5 grid gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    {certificateNo !== membershipNo
                      ? "Certificate / Membership No."
                      : "Membership Number"}
                  </dt>
                  <dd className="mt-0.5 break-all font-heading text-sm font-extrabold text-[#147D78]">
                    {certificateNo}
                    {certificateNo !== membershipNo && (
                      <span className="ml-1.5 text-[11px] font-semibold text-[#687586]">
                        (ID: {membershipNo})
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    District &amp; Area
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#101E32]">
                    {district} — {area}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    Approval Date
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#101E32]">
                    {approvalDate}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    Validity Date
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#101E32]">
                    {validityDate}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right: Owner Photo + QR */}
            <div className="flex flex-row flex-wrap items-center justify-around gap-4 md:col-span-3 md:flex-col md:items-end">
              <div className="relative h-28 w-24 overflow-hidden rounded-xl border-2 border-[#D6A94F] bg-white shadow-sm">
                <MemberProfilePhoto
                  member={member}
                  alt={member.ownerName}
                  fill
                  sizes="96px"
                  className="object-cover object-top"
                />
              </div>

              <div className="flex flex-col items-center rounded-xl border border-[#E5E7EB] bg-white p-2.5">
                <QRCodeSVG
                  value={qrValue}
                  size={compact ? 72 : 84}
                  level="M"
                  fgColor="#101E32"
                />
                <span className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[#147D78]">
                  <ShieldCheck className="h-3 w-3" />
                  Verify QR
                </span>
              </div>
            </div>
          </div>

          {/* Authorized Digital Signatures */}
          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#E5E7EB] pt-5 text-xs sm:grid-cols-3">
            <div>
              <div className="flex h-8 w-44 items-end border-b border-dashed border-[#101E32]/40 pb-1">
                <span className="font-serif text-sm italic tracking-wide text-[#101E32]/80">
                  A. Seetharaman
                </span>
              </div>
              <p className="mt-1.5 font-bold text-[#101E32]">
                State President (Authorized Signatory)
              </p>
              <p className="text-[11px] text-[#687586]">
                A. Seetharaman • TNHOA State Office
              </p>
            </div>
            <div>
              <div className="flex h-8 w-44 items-end border-b border-dashed border-[#101E32]/40 pb-1">
                <span className="font-serif text-sm italic tracking-wide text-[#101E32]/80">
                  R. V. Subbaiah
                </span>
              </div>
              <p className="mt-1.5 font-bold text-[#101E32]">
                State Secretary / Verification Seal
              </p>
              <p className="text-[11px] text-[#687586]">
                R. V. Subbaiah • Official Registry
              </p>
            </div>
            <div>
              <div className="flex h-8 w-44 items-end border-b border-dashed border-[#101E32]/40 pb-1">
                <span className="font-serif text-sm italic tracking-wide text-[#101E32]/80">
                  G. Karthick
                </span>
              </div>
              <p className="mt-1.5 font-bold text-[#101E32]">
                State Treasurer (Digital Signature)
              </p>
              <p className="text-[11px] text-[#687586]">
                G. Karthick • Demo Digital Issue
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DigitalCertificate({
  member,
  compact = false,
  areaCredential,
  actionMode = "full",
}: DigitalCertificateProps) {
  const qrCanvasWrapRef = useRef<HTMLDivElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const membershipNo = member.membershipNumber ?? member.applicationRef;
  const certificateNo = areaCredential?.certificateNumber ?? membershipNo;
  const displayHostelName = areaCredential?.branchName ?? member.hostelName;
  const displayDistrict = areaCredential?.district ?? member.district;
  const displayArea = areaCredential?.area ?? member.area;
  const areaRoleLabel = areaCredential
    ? areaCredential.isPrimaryArea
      ? "Primary Area Registration"
      : "Additional Area Branch"
    : "Official Member";
  const approvalDate =
    areaCredential?.issueDate ??
    (member.approvedAt
      ? member.approvedAt.slice(0, 10)
      : new Date().toISOString().slice(0, 10));
  const validityDate =
    areaCredential?.validityDate ??
    getMembershipValidityLabel(member.subscriptionTier, member.validityDate);
  const qrValue = generateMockQrData(member, areaCredential);
  const ownerPhotoSrc = member.ownerPhoto || "/images/user-icon.webp";

  const renderCertificateToPng = async (): Promise<string> => {
    const width = 1400;
    const height = 990;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    // Warm cream parchment background
    ctx.fillStyle = "#FAF8F4";
    ctx.fillRect(0, 0, width, height);

    // Outer navy border + inner gold trim
    ctx.strokeStyle = "#101E32";
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    ctx.strokeStyle = "#D6A94F";
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, width - 92, height - 92);

    // Top navy institutional banner
    ctx.fillStyle = "#101E32";
    ctx.fillRect(48, 48, width - 96, 175);

    const logoImg = await loadImage(associationConfig.logo.src);
    if (logoImg) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(82, 74, 122, 122);
      ctx.drawImage(logoImg, 90, 82, 106, 106);
    }

    ctx.fillStyle = "#D6A94F";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(
      `REGD. UNDER TN SOCIETIES REGISTRATION ACT, 1975 • REG NO: ${associationConfig.registrationNumber}`,
      230,
      106
    );
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(associationConfig.fullName.toUpperCase(), 230, 154);
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "20px sans-serif";
    ctx.fillText(
      "Official Digital Membership Certificate (Frontend Demo Verification)",
      230,
      192
    );

    // Certificate Heading
    ctx.fillStyle = "#147D78";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("CERTIFICATE OF MEMBERSHIP", 86, 290);

    ctx.fillStyle = "#101E32";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(member.ownerName, 86, 355);

    ctx.fillStyle = "#475569";
    ctx.font = "24px sans-serif";
    ctx.fillText(
      "is an officially recognized & approved member representing:",
      86,
      400
    );

    ctx.fillStyle = "#101E32";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(displayHostelName, 86, 452);

    // Owner photo on top-right of body
    const ownerImg = member.ownerPhotoDocumentId
      ? await loadMemberProfileImage(member.ownerPhotoDocumentId)
      : await loadImage(ownerPhotoSrc);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(1080, 270, 220, 250);
    ctx.strokeStyle = "#D6A94F";
    ctx.lineWidth = 4;
    ctx.strokeRect(1080, 270, 220, 250);
    if (ownerImg) {
      ctx.drawImage(ownerImg, 1086, 276, 208, 238);
    }

    // Metadata box
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(86, 510, 940, 200);
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.strokeRect(86, 510, 940, 200);

    const drawMeta = (label: string, val: string, x: number, y: number) => {
      ctx.fillStyle = "#687586";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(label.toUpperCase(), x, y);
      ctx.fillStyle = "#101E32";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(val, x, y + 34);
    };

    drawMeta(
      certificateNo !== membershipNo
        ? "Certificate / Member ID"
        : "Membership Number",
      certificateNo !== membershipNo
        ? `${certificateNo} (${membershipNo})`
        : membershipNo,
      118,
      558
    );
    drawMeta("District & Area", `${displayDistrict} — ${displayArea}`, 480, 558);
    drawMeta("Approval Date", approvalDate, 118, 650);
    drawMeta(
      member.subscriptionTier === "ELITE_LIFETIME" ? "Validity" : "Valid Until",
      validityDate,
      480,
      650
    );

    // QR Code on bottom-right
    const qrCanvas = qrCanvasWrapRef.current?.querySelector("canvas");
    if (qrCanvas) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(1100, 555, 180, 180);
      ctx.strokeStyle = "#101E32";
      ctx.lineWidth = 2;
      ctx.strokeRect(1100, 555, 180, 180);
      ctx.drawImage(qrCanvas, 1112, 567, 156, 156);
    }
    ctx.fillStyle = "#147D78";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("SCAN TO VERIFY", 1122, 760);

    // Signature Area (President, Secretary, Treasurer)
    ctx.fillStyle = "#101E32";
    ctx.font = "italic 24px Georgia, serif";
    ctx.fillText("A. Seetharaman", 96, 848);
    ctx.fillText("R. V. Subbaiah", 486, 848);
    ctx.fillText("G. Karthick", 876, 848);

    ctx.strokeStyle = "#101E32";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 862);
    ctx.lineTo(376, 862);
    ctx.moveTo(486, 862);
    ctx.lineTo(766, 862);
    ctx.moveTo(876, 862);
    ctx.lineTo(1156, 862);
    ctx.stroke();

    ctx.fillStyle = "#101E32";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("State President", 96, 894);
    ctx.fillText("State Secretary", 486, 894);
    ctx.fillText("State Treasurer", 876, 894);
    ctx.fillStyle = "#687586";
    ctx.font = "15px sans-serif";
    ctx.fillText("Authorized Signatory — TNHOA", 96, 920);
    ctx.fillText("Verification Seal — TNHOA", 486, 920);
    ctx.fillText("Digital Signature — TNHOA", 876, 920);

    return canvas.toDataURL("image/png");
  };

  const handleDownload = async () => {
    try {
      setExporting(true);
      const dataUrl = await renderCertificateToPng();
      const link = document.createElement("a");
      link.download = `TNHOA-Certificate-${certificateNo}.png`;
      link.href = dataUrl;
      link.click();
      toast.success(`Certificate downloaded (${certificateNo}).`);
    } catch {
      toast.error("Unable to export certificate PNG.");
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    try {
      setExporting(true);
      const dataUrl = await renderCertificateToPng();
      const win = window.open("", "_blank", "width=1100,height=800");
      if (!win) {
        toast.info("Allow popups to print or save the certificate as PDF.");
        return;
      }
      win.document.write(
        `<!doctype html><html><head><title>TNHOA Certificate - ${membershipNo}</title><style>@page{size:landscape;margin:10mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-width:100%;max-height:95vh;object-fit:contain;}</style></head><body><img src="${dataUrl}" alt="TNHOA Certificate" onload="window.print()" /></body></html>`
      );
      win.document.close();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={actionMode === "row-actions" ? "inline-flex flex-wrap gap-1.5" : "space-y-4"}>
      {/* Hidden QR canvas used for crisp PNG export */}
      <div ref={qrCanvasWrapRef} className="sr-only" aria-hidden="true">
        <QRCodeCanvas value={qrValue} size={180} level="M" fgColor="#101E32" />
      </div>

      {actionMode === "full" && (
        <CertificateSurface
          member={member}
          membershipNo={membershipNo}
          certificateNo={certificateNo}
          hostelName={displayHostelName}
          district={displayDistrict}
          area={displayArea}
          areaRoleLabel={areaRoleLabel}
          approvalDate={approvalDate}
          validityDate={validityDate}
          qrValue={qrValue}
          compact={compact}
        />
      )}

      <div className={actionMode === "row-actions" ? "flex flex-wrap gap-1.5" : "flex flex-wrap gap-2.5"}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreviewOpen(true)}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{actionMode === "row-actions" ? "View Certificate" : "Full Preview"}</span>
        </Button>
        <Button
          type="button"
          variant="gold"
          size="sm"
          disabled={exporting}
          onClick={handleDownload}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{actionMode === "row-actions" ? "Download Cert" : "Download Certificate"}</span>
        </Button>
        {actionMode === "full" && (
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={exporting}
            onClick={handlePrint}
          >
            <Printer className="h-4 w-4" />
            <span>Print Certificate</span>
          </Button>
        )}
      </div>

      <Dialog.Root open={previewOpen} onOpenChange={setPreviewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-3 shadow-2xl sm:w-[95vw] sm:rounded-3xl sm:p-7">
            <div className="mb-3 flex min-w-0 items-start justify-between gap-2">
              <Dialog.Title className="min-w-0 break-words font-heading text-sm font-extrabold text-[#101E32] sm:text-lg">
                Membership Certificate Preview — {certificateNo}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close certificate preview"
                  className="shrink-0 rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>
            <CertificateSurface
              member={member}
              membershipNo={membershipNo}
              certificateNo={certificateNo}
              hostelName={displayHostelName}
              district={displayDistrict}
              area={displayArea}
              areaRoleLabel={areaRoleLabel}
              approvalDate={approvalDate}
              validityDate={validityDate}
              qrValue={qrValue}
              compact={compact}
            />
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <Button
                type="button"
                variant="gold"
                size="sm"
                onClick={handleDownload}
              >
                <Download className="h-4 w-4" />
                <span>Download PNG</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={handlePrint}
              >
                <Printer className="h-4 w-4" />
                <span>Print / Save PDF</span>
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

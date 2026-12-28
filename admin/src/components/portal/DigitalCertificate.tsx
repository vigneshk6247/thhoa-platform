"use client";

import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { Award, Download, Eye, Printer, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { associationConfig } from "@/data/association";
import {
  formatDisplayDate,
  generateMockQrData,
  getMembershipValidityLabel,
} from "@/lib/portalHelpers";
import type { AreaCredentialRecord, MemberAccount } from "@/types/portal";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/shared/SafeImage";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import { loadMemberProfileImage } from "@/services/profile-photo.service";

interface DigitalCertificateProps {
  member: MemberAccount;
  compact?: boolean;
  areaCredential?: AreaCredentialRecord;
  certificateType?: "membership" | "hostel";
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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  value: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let line = "";

  const appendWord = (word: string) => {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      return;
    }

    if (line) {
      lines.push(line);
      line = "";
    }

    if (ctx.measureText(word).width <= maxWidth) {
      line = word;
      return;
    }

    for (const character of Array.from(word)) {
      if (line && ctx.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  };

  for (const word of value.trim().split(/\s+/).filter(Boolean)) {
    appendWord(word);
  }
  if (line) lines.push(line);
  return lines;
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
  certificateType,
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
  certificateType: "membership" | "hostel";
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
            <h3 className="mt-0.5 min-w-0 break-words font-heading text-sm font-extrabold leading-tight tracking-tight sm:text-xl">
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
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-9">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#147D78]">
                {certificateType === "hostel"
                  ? "Certificate of Hostel Registration"
                  : "Certificate of Membership"}
              </p>
              <h4 className="mt-2 break-words font-heading text-2xl font-extrabold text-[#101E32] sm:text-3xl">
                {member.ownerName}
              </h4>
              <p className="mt-1.5 text-xs text-[#687586] sm:text-sm">
                {certificateType === "hostel"
                  ? "is registered with TNHOA for the following hostel:"
                  : "is hereby recognized as an approved & active member representing:"}
              </p>
              <p className="mt-1.5 break-words font-heading text-lg font-extrabold text-[#101E32] sm:text-xl">
                {hostelName}
              </p>

              <dl className="mt-5 grid gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs md:grid-cols-2">
                <div className="min-w-0">
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    {certificateType === "hostel"
                      ? "Hostel Certificate Number"
                      : certificateNo !== membershipNo
                        ? "Certificate / Membership No."
                        : "Membership Number"}
                  </dt>
                  <dd className="mt-0.5 break-words font-heading text-sm font-extrabold text-[#147D78]">
                    {certificateNo}
                    {certificateNo !== membershipNo && (
                      <span className="ml-1.5 text-[11px] font-semibold text-[#687586]">
                        ({certificateType === "hostel" ? "Admin ID" : "ID"}:{" "}
                        {membershipNo})
                      </span>
                    )}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    District &amp; Area
                  </dt>
                  <dd className="mt-0.5 break-words font-semibold text-[#101E32]">
                    {district} — {area}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    {certificateType === "hostel"
                      ? "Registration Date"
                      : "Approval Date"}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#101E32]">
                    {approvalDate}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-bold uppercase tracking-wider text-[#687586]">
                    {certificateType === "hostel" ? "Status" : "Validity Date"}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#101E32]">
                    {validityDate}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right: Owner Photo + QR */}
            <div className="flex flex-row flex-wrap items-center justify-around gap-4 lg:col-span-3 lg:flex-col lg:items-end">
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
  certificateType = "membership",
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
    : certificateType === "hostel"
      ? "Registered Hostel"
      : "Official Member";
  const approvalDate =
    formatDisplayDate(
      areaCredential?.issueDate ??
        member.approvedAt ??
        new Date().toISOString()
    ) || "Unavailable";
  const validityDate =
    certificateType === "hostel"
      ? "Active registration"
      : areaCredential?.validityDate
        ? formatDisplayDate(areaCredential.validityDate) ||
          areaCredential.validityDate
        : getMembershipValidityLabel(
            member.subscriptionTier,
            member.validityDate,
            member.role,
          );
  const qrValue = generateMockQrData(member, areaCredential);
  const ownerPhotoSrc = member.ownerPhoto || "/images/user-icon.webp";

  const renderCertificateToPng = async (): Promise<string> => {
    const width = 1400;
    const measureCanvas = document.createElement("canvas");
    const measureCtx = measureCanvas.getContext("2d");
    if (!measureCtx) throw new Error("Canvas unavailable");

    const certificateNumberText =
      certificateType === "hostel"
        ? certificateNo
        : certificateNo !== membershipNo
          ? `${certificateNo} (${membershipNo})`
          : membershipNo;
    const districtAreaText = `${displayDistrict} — ${displayArea}`;
    const validityLabel =
      certificateType === "hostel"
        ? "Status"
        : member.subscriptionTier === "ELITE_LIFETIME"
          ? "Validity"
          : "Valid Until";

    measureCtx.font = "bold 46px sans-serif";
    const ownerLines = wrapCanvasText(measureCtx, member.ownerName, 930);
    measureCtx.font = "24px sans-serif";
    const introLines = wrapCanvasText(
      measureCtx,
      certificateType === "hostel"
        ? "is registered with TNHOA for the following hostel:"
        : "is an officially recognized & approved member representing:",
      930,
    );
    measureCtx.font = "bold 34px sans-serif";
    const hostelLines = wrapCanvasText(measureCtx, displayHostelName, 930);
    measureCtx.font = "bold 24px sans-serif";
    const certificateNumberLines = wrapCanvasText(
      measureCtx,
      certificateNumberText,
      410,
    );
    const districtAreaLines = wrapCanvasText(measureCtx, districtAreaText, 410);
    const approvalDateLines = wrapCanvasText(measureCtx, approvalDate, 410);
    const validityDateLines = wrapCanvasText(measureCtx, validityDate, 410);

    const ownerY = 355;
    const ownerBottom = ownerY + (ownerLines.length - 1) * 54;
    const introY = ownerBottom + 45;
    const introBottom = introY + (introLines.length - 1) * 32;
    const hostelY = introBottom + 48;
    const hostelBottom = hostelY + (hostelLines.length - 1) * 40;
    const metadataTop = Math.max(510, hostelBottom + 45);
    const firstValueY = metadataTop + 72;
    const firstRowLines = Math.max(
      certificateNumberLines.length,
      districtAreaLines.length,
    );
    const secondLabelY = Math.max(
      metadataTop + 170,
      firstValueY + (firstRowLines - 1) * 28 + 48,
    );
    const secondValueY = secondLabelY + 34;
    const secondRowLines = Math.max(
      approvalDateLines.length,
      validityDateLines.length,
    );
    const metadataBottom = Math.max(
      metadataTop + 290,
      secondValueY + (secondRowLines - 1) * 28 + 30,
    );
    const metadataHeight = metadataBottom - metadataTop;
    const signatureNameY = Math.max(848, metadataBottom + 48);
    const height = signatureNameY + 142;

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
      106,
    );
    ctx.fillStyle = "#FFFFFF";

    const associationTitle = associationConfig.fullName.toUpperCase();
    const titleMaxWidth = width - 230 - 85;

    let titleFontSize = 36;

    ctx.font = `bold ${titleFontSize}px sans-serif`;

    while (
      ctx.measureText(associationTitle).width > titleMaxWidth &&
      titleFontSize > 22
    ) {
      titleFontSize -= 1;
      ctx.font = `bold ${titleFontSize}px sans-serif`;
    }

    ctx.fillText(associationTitle, 230, 154);
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "20px sans-serif";
    ctx.fillText(
      certificateType === "hostel"
        ? "Official Digital Hostel Certificate"
        : "Official Digital Membership Certificate",
      230,
      192,
    );

    // Certificate Heading
    ctx.fillStyle = "#147D78";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(
      certificateType === "hostel"
        ? "CERTIFICATE OF HOSTEL REGISTRATION"
        : "CERTIFICATE OF MEMBERSHIP",
      86,
      290,
    );

    ctx.fillStyle = "#101E32";
    ctx.font = "bold 46px sans-serif";
    ownerLines.forEach((line, index) => {
      ctx.fillText(line, 86, ownerY + index * 54);
    });

    ctx.fillStyle = "#475569";
    ctx.font = "24px sans-serif";
    introLines.forEach((line, index) => {
      ctx.fillText(line, 86, introY + index * 32);
    });

    ctx.fillStyle = "#101E32";
    ctx.font = "bold 34px sans-serif";
    hostelLines.forEach((line, index) => {
      ctx.fillText(line, 86, hostelY + index * 40);
    });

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
    ctx.fillRect(86, metadataTop, 940, metadataHeight);
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 2;
    ctx.strokeRect(86, metadataTop, 940, metadataHeight);

    const drawMeta = (
      label: string,
      val: string,
      x: number,
      y: number,
      maxWidth: number,
    ) => {
      ctx.fillStyle = "#687586";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(label.toUpperCase(), x, y);
      ctx.fillStyle = "#101E32";
      ctx.font = "bold 24px sans-serif";
      wrapCanvasText(ctx, val, maxWidth).forEach((textLine, index) => {
        ctx.fillText(textLine, x, y + 34 + index * 28);
      });
    };

    drawMeta(
      certificateType === "hostel"
        ? "Hostel Certificate Number"
        : certificateNo !== membershipNo
          ? "Certificate / Member ID"
          : "Membership Number",
      certificateNumberText,
      118,
      metadataTop + 38,
      410,
    );
    drawMeta("District & Area", districtAreaText, 570, metadataTop + 38, 410);
    drawMeta(
      certificateType === "hostel" ? "Registration Date" : "Approval Date",
      approvalDate,
      118,
      secondLabelY,
      410,
    );
    drawMeta(validityLabel, validityDate, 570, secondLabelY, 410);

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
    ctx.fillText("A. Seetharaman", 96, signatureNameY);
    ctx.fillText("R. V. Subbaiah", 486, signatureNameY);
    ctx.fillText("G. Karthick", 876, signatureNameY);

    ctx.strokeStyle = "#101E32";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, signatureNameY + 14);
    ctx.lineTo(376, signatureNameY + 14);
    ctx.moveTo(486, signatureNameY + 14);
    ctx.lineTo(766, signatureNameY + 14);
    ctx.moveTo(876, signatureNameY + 14);
    ctx.lineTo(1156, signatureNameY + 14);
    ctx.stroke();

    ctx.fillStyle = "#101E32";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("State President", 96, signatureNameY + 46);
    ctx.fillText("State Secretary", 486, signatureNameY + 46);
    ctx.fillText("State Treasurer", 876, signatureNameY + 46);
    ctx.fillStyle = "#687586";
    ctx.font = "15px sans-serif";
    ctx.fillText("Authorized Signatory — TNHOA", 96, signatureNameY + 72);
    ctx.fillText("Verification Seal — TNHOA", 486, signatureNameY + 72);
    ctx.fillText("Digital Signature — TNHOA", 876, signatureNameY + 72);

    return canvas.toDataURL("image/png");
  };

  const handleDownload = async () => {
    try {
      setExporting(true);
      const dataUrl = await renderCertificateToPng();
      const link = document.createElement("a");
      link.download = `TNHOA-${certificateType === "hostel" ? "Hostel-Certificate" : "Certificate"}-${certificateNo}.png`;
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
        `<!doctype html><html><head><title>TNHOA Certificate - ${certificateNo}</title><style>@page{size:landscape;margin:10mm;}body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-width:100%;max-height:95vh;object-fit:contain;}</style></head><body><img src="${dataUrl}" alt="TNHOA Certificate" onload="window.print()" /></body></html>`,
      );
      win.document.close();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className={
        actionMode === "row-actions"
          ? "inline-flex flex-wrap gap-1.5"
          : "space-y-4"
      }
    >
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
          certificateType={certificateType}
        />
      )}

      <div
        className={
          actionMode === "row-actions"
            ? "flex flex-wrap gap-1.5"
            : "flex flex-wrap gap-2.5"
        }
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreviewOpen(true)}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>
            {actionMode === "row-actions" ? "View Certificate" : "Full Preview"}
          </span>
        </Button>
        <Button
          type="button"
          variant="gold"
          size="sm"
          disabled={exporting}
          onClick={handleDownload}
        >
          <Download className="h-3.5 w-3.5" />
          <span>
            {actionMode === "row-actions"
              ? "Download Cert"
              : "Download Certificate"}
          </span>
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
                {certificateType === "hostel"
                  ? "Hostel Certificate Preview"
                  : "Membership Certificate Preview"}{" "}
                — {certificateNo}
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
              certificateType={certificateType}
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

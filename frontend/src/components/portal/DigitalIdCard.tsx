"use client";

import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import {
  Download,
  Eye,
  Mail,
  MapPin,
  Phone,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { associationConfig } from "@/data/association";
import { generateMockQrData } from "@/lib/portalHelpers";
import type { AreaCredentialRecord, MemberAccount } from "@/types/portal";
import { MembershipStatusBadge } from "./MembershipStatusBadge";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/shared/SafeImage";

interface DigitalIdCardProps {
  member: MemberAccount;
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

function CardBody({
  member,
  side,
  membershipNo,
  cardNo,
  hostelName,
  district,
  area,
  validityDate,
  qrValue,
  ownerPhotoSrc,
}: {
  member: MemberAccount;
  side: "front" | "back";
  membershipNo: string;
  cardNo: string;
  hostelName: string;
  district: string;
  area: string;
  validityDate: string;
  qrValue: string;
  ownerPhotoSrc: string;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#D6A94F]/60 bg-[#101E32] text-white shadow-xl">
      <div className="h-2 bg-[#D6A94F]" />

      {side === "front" ? (
        <div className="p-5 sm:p-6">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1">
                <SafeImage
                  src={associationConfig.logo.src}
                  alt={associationConfig.logo.alt}
                  width={36}
                  height={36}
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
                  Digital Member ID Card
                </p>
                <p className="font-heading text-xs font-extrabold sm:text-sm">
                  {associationConfig.shortName} • Tamil Nadu
                </p>
              </div>
            </div>
            <MembershipStatusBadge status={member.membershipStatus} />
          </div>

          {/* Front Content */}
          <div className="mt-4 rounded-2xl bg-white p-4 text-[#101E32] sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-[#D6A94F] bg-[#F4F2ED]">
                <SafeImage
                  src={ownerPhotoSrc}
                  alt={member.ownerName}
                  fill
                  sizes="80px"
                  className="object-cover object-top"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="truncate font-heading text-lg font-extrabold text-[#101E32]">
                  {member.ownerName}
                </h4>
                <p className="truncate text-xs font-bold text-[#147D78]">
                  {hostelName}
                </p>
                <p className="mt-2 font-heading text-xs font-extrabold text-[#101E32]">
                  ID: {cardNo}
                  {cardNo !== membershipNo && (
                    <span className="ml-1 font-medium text-[#687586]">
                      ({membershipNo})
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-[#687586]">
                  {district} • {area}
                </p>
              </div>

              <div className="shrink-0 self-start rounded-xl border border-[#E5E7EB] bg-white p-2 sm:self-center">
                <QRCodeSVG value={qrValue} size={76} level="M" fgColor="#101E32" />
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>Reg. No: {associationConfig.registrationNumber}</span>
            <span className="text-[#D6A94F]">
              Valid Until: {validityDate}
            </span>
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-6">
          <div className="border-b border-white/15 pb-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
              Cardholder &amp; Association Information (Back)
            </p>
            <h4 className="mt-1 font-heading text-sm font-extrabold text-white">
              {associationConfig.fullName}
            </h4>
          </div>

          <div className="mt-4 space-y-2.5 rounded-2xl bg-white/8 p-4 text-xs text-slate-200">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
              <span>{associationConfig.contact.fullAddress}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#147D78]" />
              <span>Helpline: {associationConfig.contact.phone}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#147D78]" />
              <span>{associationConfig.contact.email}</span>
            </p>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-300">
            This demo digital ID card identifies an approved member under TNHOA
            Rules &amp; Regulations. Scan the QR code on the front side to
            display demo verification metadata.
          </p>
        </div>
      )}
    </div>
  );
}

export function DigitalIdCard({
  member,
  areaCredential,
  actionMode = "full",
}: DigitalIdCardProps) {
  const qrCanvasRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"front" | "back">("front");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const membershipNo = member.membershipNumber ?? member.applicationRef;
  const cardNo = areaCredential?.certificateNumber ?? membershipNo;
  const displayHostelName = areaCredential?.branchName ?? member.hostelName;
  const displayDistrict = areaCredential?.district ?? member.district;
  const displayArea = areaCredential?.area ?? member.area;
  const validityDate =
    areaCredential?.validityDate ?? member.validityDate ?? "2027-12-08";
  const qrValue = generateMockQrData(member, areaCredential);
  const ownerPhotoSrc = member.ownerPhoto || "/images/user-icon.webp";

  const renderIdCardPng = async (): Promise<string> => {
    const width = 1020;
    const height = 640;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    // Card Background
    ctx.fillStyle = "#101E32";
    ctx.fillRect(0, 0, width, height);

    // Gold accent stripe
    ctx.fillStyle = "#D6A94F";
    ctx.fillRect(0, 0, width, 14);

    // Header
    const logoImg = await loadImage(associationConfig.logo.src);
    if (logoImg) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(42, 42, 82, 82);
      ctx.drawImage(logoImg, 48, 48, 70, 70);
    }

    ctx.fillStyle = "#D6A94F";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("TNHOA DIGITAL MEMBER ID CARD", 146, 72);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("Tamil Nadu IT Hostel & PG Owners Welfare Association", 146, 106);

    // Inner light panel
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(36, 150, width - 72, 415);

    // Owner Photo
    const ownerImg = await loadImage(ownerPhotoSrc);
    ctx.fillStyle = "#F4F2ED";
    ctx.fillRect(66, 182, 180, 215);
    ctx.strokeStyle = "#D6A94F";
    ctx.lineWidth = 4;
    ctx.strokeRect(66, 182, 180, 215);
    if (ownerImg) {
      ctx.drawImage(ownerImg, 70, 186, 172, 207);
    }

    // Member Fields
    ctx.fillStyle = "#101E32";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText(member.ownerName, 276, 220);

    ctx.fillStyle = "#147D78";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(displayHostelName, 276, 260);

    const drawField = (label: string, val: string, x: number, y: number) => {
      ctx.fillStyle = "#687586";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(label.toUpperCase(), x, y);
      ctx.fillStyle = "#101E32";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(val, x, y + 28);
    };

    drawField(
      cardNo !== membershipNo ? "Card / Member ID" : "Membership Number",
      cardNo !== membershipNo ? `${cardNo} (${membershipNo})` : membershipNo,
      276,
      315
    );
    drawField("Status", member.membershipStatus, 580, 315);
    drawField("District", displayDistrict, 276, 398);
    drawField("Area", displayArea, 580, 398);
    drawField("Valid Until", validityDate, 276, 480);

    // QR Code
    const qrCanvas = qrCanvasRef.current?.querySelector("canvas");
    if (qrCanvas) {
      ctx.drawImage(qrCanvas, 800, 392, 145, 145);
    }

    // Footer bar
    ctx.fillStyle = "#D6A94F";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(
      `Reg No: ${associationConfig.registrationNumber}   •   Helpline: ${associationConfig.contact.phone}`,
      42,
      606
    );

    return canvas.toDataURL("image/png");
  };

  const handleDownload = async () => {
    try {
      setExporting(true);
      const dataUrl = await renderIdCardPng();
      const link = document.createElement("a");
      link.download = `TNHOA-ID-Card-${cardNo}.png`;
      link.href = dataUrl;
      link.click();
      toast.success(`Digital Member ID Card downloaded (${cardNo}).`);
    } catch {
      toast.error("Unable to export ID card PNG.");
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    try {
      setExporting(true);
      const dataUrl = await renderIdCardPng();
      const win = window.open("", "_blank", "width=900,height=680");
      if (!win) {
        toast.info("Allow popups to print or save the ID card.");
        return;
      }
      win.document.write(
        `<!doctype html><html><head><title>TNHOA ID Card - ${membershipNo}</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-width:95%;object-fit:contain;}</style></head><body><img src="${dataUrl}" alt="TNHOA ID Card" onload="window.print()" /></body></html>`
      );
      win.document.close();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={actionMode === "row-actions" ? "inline-flex flex-wrap gap-1.5" : "space-y-4"}>
      <div ref={qrCanvasRef} className="sr-only" aria-hidden="true">
        <QRCodeCanvas value={qrValue} size={150} level="M" fgColor="#101E32" />
      </div>

      {actionMode === "full" && (
        <CardBody
          member={member}
          side={side}
          membershipNo={membershipNo}
          cardNo={cardNo}
          hostelName={displayHostelName}
          district={displayDistrict}
          area={displayArea}
          validityDate={validityDate}
          qrValue={qrValue}
          ownerPhotoSrc={ownerPhotoSrc}
        />
      )}

      <div className={actionMode === "row-actions" ? "flex flex-wrap gap-1.5" : "flex flex-wrap gap-2"}>
        {actionMode === "full" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSide((s) => (s === "front" ? "back" : "front"))}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{side === "front" ? "View Back Side" : "View Front Side"}</span>
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPreviewOpen(true)}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{actionMode === "row-actions" ? "View ID Card" : "Preview"}</span>
        </Button>
        <Button
          type="button"
          variant="gold"
          size="sm"
          disabled={exporting}
          onClick={handleDownload}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{actionMode === "row-actions" ? "Download ID" : "Download ID Card"}</span>
        </Button>
        {actionMode === "full" && (
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={exporting}
            onClick={handlePrint}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </Button>
        )}
      </div>

      <Dialog.Root open={previewOpen} onOpenChange={setPreviewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94vw] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                Digital Member ID Card — {cardNo}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close ID card preview"
                  className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>
            <CardBody
              member={member}
              side={side}
              membershipNo={membershipNo}
              cardNo={cardNo}
              hostelName={displayHostelName}
              district={displayDistrict}
              area={displayArea}
              validityDate={validityDate}
              qrValue={qrValue}
              ownerPhotoSrc={ownerPhotoSrc}
            />
            <div className="mt-5 flex flex-wrap justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setSide((s) => (s === "front" ? "back" : "front"))
                }
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Flip Card</span>
              </Button>
              <div className="flex gap-2">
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
                  <span>Print</span>
                </Button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

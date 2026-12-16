"use client";

import { useState } from "react";
import { Calendar, Clock, Download, FileDown, MapPin } from "lucide-react";
import { toast } from "sonner";
import { associationConfig } from "@/data/association";
import type { MeetingPosterConfig, PosterTemplateId } from "@/types/portal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MeetingPosterCanvasProps {
  config: MeetingPosterConfig;
  showExportActions?: boolean;
  compact?: boolean;
}

const TEMPLATE_STYLES: Record<
  PosterTemplateId,
  {
    name: string;
    bg: string;
    accent: string;
    text: string;
    muted: string;
    panelBg: string;
    border: string;
    canvasBg: string;
    canvasPanel: string;
    canvasAccent: string;
    canvasText: string;
    canvasMuted: string;
  }
> = {
  "navy-gold": {
    name: "Navy and Gold",
    bg: "bg-[#101E32]",
    accent: "text-[#D6A94F]",
    text: "text-white",
    muted: "text-slate-300",
    panelBg: "bg-[#182C45]/90",
    border: "border-[#D6A94F]/45",
    canvasBg: "#101E32",
    canvasPanel: "#182C45",
    canvasAccent: "#D6A94F",
    canvasText: "#FFFFFF",
    canvasMuted: "#CBD5E1",
  },
  "teal-community": {
    name: "Teal Community",
    bg: "bg-[#147D78]",
    accent: "text-[#FDE68A]",
    text: "text-white",
    muted: "text-teal-50",
    panelBg: "bg-[#0F5E5A]/90",
    border: "border-white/30",
    canvasBg: "#147D78",
    canvasPanel: "#0F5E5A",
    canvasAccent: "#D6A94F",
    canvasText: "#FFFFFF",
    canvasMuted: "#E6FFFA",
  },
  "white-institutional": {
    name: "White Institutional",
    bg: "bg-white",
    accent: "text-[#147D78]",
    text: "text-[#101E32]",
    muted: "text-[#687586]",
    panelBg: "bg-[#F4F2ED]",
    border: "border-[#101E32]/20",
    canvasBg: "#FFFFFF",
    canvasPanel: "#F4F2ED",
    canvasAccent: "#147D78",
    canvasText: "#101E32",
    canvasMuted: "#475569",
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderPosterToDataUrl(
  config: MeetingPosterConfig
): Promise<string> {
  const theme = TEMPLATE_STYLES[config.template];
  const width = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 1350;
  let ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.font = "23px sans-serif";
  const descriptionLines = wrapCanvasText(ctx, config.description ?? "", width - 152);
  const height = 1350 + (descriptionLines.length ? 76 + descriptionLines.length * 34 : 0);
  canvas.height = height;
  ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Background
  ctx.fillStyle = theme.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Outer institutional frame
  ctx.strokeStyle = theme.canvasAccent;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Top header strip
  ctx.fillStyle = theme.canvasPanel;
  ctx.fillRect(36, 36, width - 72, 210);

  // Load logo safely
  const logoUrl = config.customLogoUrl || associationConfig.logo.src;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = logoUrl;
    });
    if (img.naturalWidth > 0) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(76, 72, 136, 136);
      ctx.drawImage(img, 84, 80, 120, 120);
    }
  } catch {
    // Ignore image errors
  }

  ctx.fillStyle = theme.canvasAccent;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("OFFICIAL ASSOCIATION MEETING NOTICE", 242, 114);

  ctx.fillStyle = theme.canvasText;
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("Tamil Nadu IT Hostel & PG Owners", 242, 160);
  ctx.fillText("Welfare Association (TNHOA)", 242, 200);

  // Area Pill
  ctx.fillStyle = theme.canvasAccent;
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(`AREA / ZONE: ${config.area.toUpperCase()}`, 76, 315);

  // Meeting Title
  ctx.fillStyle = theme.canvasText;
  ctx.font = "bold 52px sans-serif";
  const titleLines = wrapCanvasText(
    ctx,
    config.meetingTitle || "TNHOA Association Meeting",
    width - 152
  );
  let y = 380;
  for (const line of titleLines.slice(0, 3)) {
    ctx.fillText(line, 76, y);
    y += 64;
  }

  if (descriptionLines.length) {
    y += 8;
    ctx.fillStyle = theme.canvasAccent;
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("MEETING DESCRIPTION", 76, y);
    y += 38;
    ctx.fillStyle = theme.canvasText;
    ctx.font = "23px sans-serif";
    for (const line of descriptionLines) {
      ctx.fillText(line, 76, y);
      y += 34;
    }
    y += 16;
  }

  // Details Card
  y += 20;
  ctx.fillStyle = theme.canvasPanel;
  ctx.fillRect(76, y, width - 152, 260);
  ctx.strokeStyle = theme.canvasAccent;
  ctx.lineWidth = 2;
  ctx.strokeRect(76, y, width - 152, 260);

  ctx.fillStyle = theme.canvasAccent;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("DATE & TIME", 110, y + 52);
  ctx.fillStyle = theme.canvasText;
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(`${config.date}   |   ${config.time}`, 110, y + 92);

  ctx.fillStyle = theme.canvasAccent;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("VENUE & ADDRESS", 110, y + 150);
  ctx.fillStyle = theme.canvasText;
  ctx.font = "bold 26px sans-serif";
  ctx.fillText(config.venue, 110, y + 188);
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = "22px sans-serif";
  const addrLines = wrapCanvasText(ctx, config.address, width - 220);
  ctx.fillText(addrLines[0] ?? "", 110, y + 225);

  // Agenda
  y += 320;
  ctx.fillStyle = theme.canvasAccent;
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("MEETING AGENDA", 76, y);
  y += 42;
  ctx.fillStyle = theme.canvasText;
  ctx.font = "25px sans-serif";
  for (const item of config.agenda.slice(0, 5)) {
    const lines = wrapCanvasText(ctx, `• ${item}`, width - 160);
    for (const l of lines.slice(0, 2)) {
      ctx.fillText(l, 82, y);
      y += 36;
    }
    y += 8;
  }

  // Additional Details
  if (config.organizerName || config.hostelName) {
    y = Math.max(y + 8, 1080);
    ctx.fillStyle = theme.canvasAccent;
    ctx.font = "bold 22px sans-serif";
    const hostLine = `HOSTED BY: ${config.organizerName ?? ""}${config.hostelName ? ` (${config.hostelName})` : ""}`;
    ctx.fillText(hostLine, 76, y);
    y += 34;
  }

  if (config.additionalDetails) {
    y = Math.max(y + 16, 1130);
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = "italic 22px sans-serif";
    const extraLines = wrapCanvasText(ctx, config.additionalDetails, width - 152);
    ctx.fillText(extraLines[0] ?? "", 76, y);
  }

  // Footer
  ctx.fillStyle = theme.canvasPanel;
  ctx.fillRect(36, height - 120, width - 72, 84);
  ctx.fillStyle = theme.canvasAccent;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(
    `Helpline: ${associationConfig.contact.phone}   •   ${associationConfig.contact.email}`,
    76,
    height - 70
  );

  return canvas.toDataURL("image/png");
}

export function MeetingPosterCanvas({
  config,
  showExportActions = false,
  compact = false,
}: MeetingPosterCanvasProps) {
  const [downloading, setDownloading] = useState(false);
  const theme = TEMPLATE_STYLES[config.template];
  const logoSrc = config.customLogoUrl || associationConfig.logo.src;

  const handleDownloadPng = async () => {
    try {
      setDownloading(true);
      const dataUrl = await renderPosterToDataUrl(config);
      const link = document.createElement("a");
      link.download = `tnhoa-meeting-poster-${config.template}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Meeting poster downloaded as PNG.");
    } catch {
      toast.error("Could not generate PNG poster in this browser.");
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const dataUrl = await renderPosterToDataUrl(config);
      const printWindow = window.open("", "_blank", "width=900,height=1100");
      if (!printWindow) {
        toast.info("Allow popups to export or print the poster as PDF.");
        return;
      }
      printWindow.document.write(
        `<!doctype html><html><head><title>${config.meetingTitle}</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-width:100%;max-height:100vh;object-fit:contain;}</style></head><body><img src="${dataUrl}" alt="Meeting Poster" onload="window.print()" /></body></html>`
      );
      printWindow.document.close();
      toast.success("Poster opened in print dialog — choose 'Save as PDF'.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border-2 shadow-lg transition-colors",
          theme.bg,
          theme.border,
          compact ? "p-4 sm:p-5" : "p-4 sm:p-6 lg:p-8"
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "flex items-center gap-3.5 rounded-xl border p-4",
            theme.panelBg,
            theme.border
          )}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-2xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt="TNHOA Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p
              className={cn(
                "break-words text-[10px] font-bold uppercase tracking-[0.16em]",
                theme.accent
              )}
            >
              Association Meeting Notice • {config.area}
            </p>
            <p
              className={cn(
                "truncate font-heading text-xs font-extrabold sm:text-sm",
                theme.text
              )}
            >
              {associationConfig.fullName}
            </p>
          </div>
        </div>

        {/* Title */}
        <div className="mt-5">
          <h3
            className={cn(
              "break-words font-heading font-extrabold leading-tight",
              theme.text,
              compact ? "text-lg" : "text-2xl sm:text-3xl"
            )}
          >
            {config.meetingTitle || "TNHOA Zonal Meeting"}
          </h3>
          {config.description && (
            <p className={cn("mt-2 whitespace-pre-wrap break-words text-sm", theme.muted)}>
              {config.description}
            </p>
          )}
          {(config.organizerName || config.hostelName) && (
            <p className={cn("mt-1.5 break-words text-xs font-semibold", theme.accent)}>
              Hosted by: {config.organizerName}
              {config.hostelName ? ` • ${config.hostelName}` : ""}
            </p>
          )}
        </div>

        {/* Schedule & Venue Box */}
        <div
          className={cn(
            "mt-5 grid gap-3 rounded-xl border p-4 text-xs",
            theme.panelBg,
            theme.border,
            compact ? "grid-cols-1" : "sm:grid-cols-2"
          )}
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <Calendar className={cn("mt-0.5 h-4 w-4 shrink-0", theme.accent)} />
            <div className="min-w-0">
              <span className={cn("block break-words font-bold", theme.text)}>
                {config.date}
              </span>
              <span className={cn("mt-0.5 inline-flex flex-wrap items-center gap-1 break-words", theme.muted)}>
                <Clock className="h-3 w-3" />
                {config.time}
              </span>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2.5">
            <MapPin className={cn("mt-0.5 h-4 w-4 shrink-0", theme.accent)} />
            <div className="min-w-0">
              <span className={cn("block break-words font-bold", theme.text)}>
                {config.venue}
              </span>
              <span className={cn("mt-0.5 block break-words", theme.muted)}>
                {config.address}
              </span>
            </div>
          </div>
        </div>

        {/* Agenda */}
        <div className="mt-5">
          <p
            className={cn(
              "text-[11px] font-bold uppercase tracking-wider",
              theme.accent
            )}
          >
            Agenda Highlights
          </p>
          <ul className={cn("mt-2 space-y-1.5 text-xs", theme.text)}>
            {config.agenda.slice(0, compact ? 3 : 6).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className={theme.accent}>•</span>
                <span className="break-words">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {config.additionalDetails && (
          <p className={cn("mt-4 text-[11px] italic", theme.muted)}>
            {config.additionalDetails}
          </p>
        )}

        {/* Footer */}
        <div
          className={cn(
            "mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] font-semibold",
            theme.border,
            theme.accent
          )}
        >
          <span>Helpline: {associationConfig.contact.phone}</span>
          <span className="break-all">{associationConfig.contact.email}</span>
        </div>
      </div>

      {showExportActions && (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="gold"
            size="default"
            disabled={downloading}
            onClick={handleDownloadPng}
          >
            <Download className="h-4 w-4" />
            <span>Download PNG</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={downloading}
            onClick={handleDownloadPdf}
          >
            <FileDown className="h-4 w-4" />
            <span>Export / Print PDF</span>
          </Button>
        </div>
      )}
    </div>
  );
}

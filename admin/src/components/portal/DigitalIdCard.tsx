"use client";

import { useEffect, useRef, useState } from "react";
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
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { associationConfig } from "@/data/association";
import {
  formatMemberAssociationRole,
  getMembershipValidityLabel,
  generateCommonIdCardQrData,
  resolveMemberAssociationRole,
} from "@/lib/portalHelpers";
import type {
  AdminUser,
  MemberAccount,
  MembershipStatus,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { MembershipStatusBadge } from "./MembershipStatusBadge";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/shared/SafeImage";
import { MemberProfilePhoto } from "@/components/portal/MemberProfilePhoto";
import {
  adminProfilePhotoEndpoint,
  loadAdminProfileImage,
  loadMemberProfileImage,
} from "@/services/profile-photo.service";
import { apiDownload } from "@/services/api-client";

interface IdCardSubject {
  idNumber: string;
  name: string;
  roleLabel: string;
  roleTone: "super" | "admin" | "area-admin" | "member";
  phone: string;
  photo: string;
  photoDocumentId?: string;
  photoUserId?: string;
  photoIsCurrentUser?: boolean;
  validityLabel: string;
  status?: MembershipStatus;
  qrValue: string;
}

interface DigitalIdCardProps {
  member?: MemberAccount;
  admin?: AdminUser;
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignTop = true
) {
  const srcRatio = img.width / img.height;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstRatio;
    sy = alignTop ? 0 : (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function PortraitCardBody({
  subject,
  side,
}: {
  subject: IdCardSubject;
  side: "front" | "back";
}) {
  const isGoldRole =
    subject.roleTone === "super" ||
    subject.roleTone === "admin" ||
    subject.roleTone === "area-admin";

  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[28px] border-2 border-[#D6A94F]/75 bg-gradient-to-b from-[#101E32] via-[#0E1B2E] to-[#0A1423] text-white shadow-2xl">
      {/* Top Gold-to-Teal Accent Bar */}
      <div className="h-2.5 bg-gradient-to-r from-[#D6A94F] via-[#F2D184] to-[#147D78]" />

      {side === "front" ? (
        <div className="relative flex flex-col items-center px-4 pt-5 pb-5 text-center sm:px-6">
          {/* Top Association Header */}
          <div className="flex w-full items-center gap-3 border-b border-white/12 pb-4 text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-[#D6A94F]/50">
              <SafeImage
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                width={42}
                height={42}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D6A94F] sm:tracking-[0.2em]">
                  {associationConfig.shortName} Official ID
                </p>
                {subject.status ? (
                  <MembershipStatusBadge status={subject.status} />
                ) : (
                  <span className="rounded-full bg-[#D6A94F]/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#D6A94F]">
                    Official
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] font-bold leading-snug text-white">
                {associationConfig.fullName}
              </p>
            </div>
          </div>

          {/* UPPER SECTION: Centered QR Code with Profile Photo at Center */}
          <div className="mt-5 inline-flex flex-col items-center rounded-2xl bg-white p-3.5 shadow-lg ring-2 ring-[#D6A94F]/45">
            <div className="relative flex items-center justify-center">
              <QRCodeSVG
                value={subject.qrValue}
                size={146}
                level="H"
                bgColor="#FFFFFF"
                fgColor="#101E32"
              />
              {/* Centered Circular Profile Photograph with Crisp White Border */}
              <div className="pointer-events-none absolute top-1/2 left-1/2 h-25 w-25 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-[3px] border-white bg-[#F4F2ED] shadow-sm ring-1 ring-[#D6A94F]/60">
                {subject.photoUserId ? (
                  <AdminProfilePhoto
                    userId={subject.photoUserId}
                    isCurrentUser={Boolean(subject.photoIsCurrentUser)}
                    src={subject.photo}
                    alt={subject.name}
                    className="object-cover object-top"
                  />
                ) : (
                  <MemberProfilePhoto
                    member={{
                      ownerPhoto: subject.photo,
                      ownerPhotoDocumentId: subject.photoDocumentId,
                    }}
                    alt={subject.name}
                    fill
                    sizes="48px"
                    className="object-cover object-top"
                  />
                )}
              </div>
            </div>
            <p className="mt-2 break-all text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#101E32] sm:tracking-[0.2em]">
              Scan to Verify • {subject.idNumber}
            </p>
          </div>

          {/* BELOW QR CODE: Owner Name, Member ID, Role & Phone Number */}
          <div className="mt-4 w-full space-y-2.5">
            <div>
              {/* <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Owner / Bearer Name
              </p> */}
              <h4 className="mt-0.5 truncate font-heading text-xl font-extrabold tracking-tight text-white">
                {subject.name}
              </h4>
            </div>

            <div className="space-y-2 rounded-2xl border border-white/12 bg-white/[0.05] p-3.5 text-left text-xs">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Member ID
                </span>
                <span className="break-all text-right font-heading text-sm font-extrabold tracking-wider text-[#D6A94F]">
                  {subject.idNumber}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Role
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] ${
                    isGoldRole
                      ? "bg-[#D6A94F] text-[#101E32]"
                      : "border border-[#1FA19B]/60 bg-[#147D78]/25 text-[#5EEAD4]"
                  }`}
                >
                  {isGoldRole ? (
                    <ShieldCheck className="h-3 w-3" />
                  ) : (
                    <UserCheck className="h-3 w-3" />
                  )}
                  <span>{subject.roleLabel}</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Phone Number
                </span>
                <span className="inline-flex min-w-0 items-center gap-1.5 break-all text-right font-semibold text-slate-100">
                  <Phone className="h-3 w-3 text-[#2FD1C8]" />
                  <span>{subject.phone}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Institutional Footer */}
          <div className="mt-4 flex w-full items-center justify-between border-t border-white/12 pt-3 text-[10px] font-semibold text-slate-300">
            <span>Reg. No: {associationConfig.registrationNumber}</span>
            <span className="text-[#D6A94F]">{subject.validityLabel}</span>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[490px] flex-col justify-between p-4 text-left sm:p-6">
          <div>
            <div className="border-b border-white/15 pb-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
                Official Association Identity (Back)
              </p>
              <h4 className="mt-1.5 font-heading text-sm font-extrabold leading-snug text-white">
                {associationConfig.fullName}
              </h4>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-xs text-slate-200">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
                <span>{associationConfig.contact.fullAddress}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#2FD1C8]" />
                <span>Helpline: {associationConfig.contact.phone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#2FD1C8]" />
                <span className="break-all">{associationConfig.contact.email}</span>
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-[#D6A94F]/30 bg-[#D6A94F]/10 p-4 text-[11px] leading-relaxed text-slate-200">
              <p className="font-bold text-[#D6A94F]">Common Association Card</p>
              <p className="mt-1 text-slate-300">
                Issued to <strong className="text-white">{subject.name}</strong> (
                <strong className="text-white">{subject.idNumber}</strong>) in the
                capacity of{" "}
                <strong className="text-white">{subject.roleLabel}</strong>. Role
                updates reflect automatically without re-issuing this card.
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-white/15 pt-3 text-[10px] leading-relaxed text-slate-400">
            Scan the front QR code to verify identity details for {subject.idNumber}.
            Registered under {associationConfig.registrationAct} (Reg. No:{" "}
            {associationConfig.registrationNumber}).
          </div>
        </div>
      )}
    </div>
  );
}

function AdminProfilePhoto({
  userId,
  isCurrentUser,
  src,
  alt,
  className,
}: {
  userId: string;
  isCurrentUser: boolean;
  src: string;
  alt: string;
  className: string;
}) {
  const [photo, setPhoto] = useState<{ key: string; url: string } | null>(null);
  const cacheKey = `${userId}:${isCurrentUser}:${src}`;

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    const endpoint = adminProfilePhotoEndpoint(userId, isCurrentUser, src);
    void apiDownload(endpoint)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setPhoto({ key: cacheKey, url: objectUrl });
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [cacheKey, isCurrentUser, src, userId]);

  return (
    <SafeImage
      key={photo?.key === cacheKey ? cacheKey : `${cacheKey}:fallback`}
      src={photo?.key === cacheKey ? photo.url : src}
      alt={alt}
      fill
      sizes="48px"
      className={className}
    />
  );
}

export function DigitalIdCard({
  member,
  admin,
  actionMode = "full",
}: DigitalIdCardProps) {
  const { activeAdmin, activeMember, areaAdmins } = usePortal();
  const qrCanvasRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"front" | "back">("front");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const subject: IdCardSubject | null = (() => {
    if (admin) {
      const idNumber = admin.memberIdNumber ?? "TNHOA-001";
      const roleLabel =
        admin.designation ??
        (admin.role === "SUPER_ADMIN"
          ? "Treasurer"
          : admin.role === "AREA_ADMIN"
            ? "Area Admin"
            : "Admin");
      const phone = admin.phone ?? associationConfig.contact.phone;
      const roleTone =
        admin.role === "SUPER_ADMIN"
          ? "super"
          : admin.role === "AREA_ADMIN"
            ? "area-admin"
            : "admin";
      return {
        idNumber,
        name: admin.name,
        roleLabel,
        roleTone,
        phone,
        photo: admin.photo || "/images/user-icon.webp",
        photoUserId: admin.id,
        photoIsCurrentUser: admin.id === activeAdmin?.id,
        validityLabel: "Official Office Bearer",
        qrValue: `https://tnhoa.in/verify?id=${encodeURIComponent(idNumber)}&name=${encodeURIComponent(admin.name)}&role=${encodeURIComponent(roleLabel)}&phone=${encodeURIComponent(phone)}`,
      };
    }

    if (member) {
      const currentRole = resolveMemberAssociationRole(member, areaAdmins);
      const memberUserId = member.backendUserId ?? member.id;
      const normalizedEmail = member.email.trim().toLowerCase();
      const assignedAreaAdmin =
        currentRole === "AREA_ADMIN"
          ? activeAdmin?.role === "AREA_ADMIN" &&
            (activeAdmin.id === memberUserId ||
              activeAdmin.email.trim().toLowerCase() === normalizedEmail)
            ? activeAdmin
            : areaAdmins.find(
                (assignment) =>
                  assignment.active &&
                  ((assignment.memberId &&
                    assignment.memberId === memberUserId) ||
                    assignment.email.trim().toLowerCase() === normalizedEmail)
              )
          : undefined;
      const adminPhoto = assignedAreaAdmin?.photo;
      const roleLabel = formatMemberAssociationRole(
        currentRole,
        member.customRoleLabel
      );
      const idNumber =
        member.memberIdNumber ?? member.membershipNumber ?? member.applicationRef;
      const hasProfilePhoto = Boolean(
        member.profilePhotoDocumentId || member.profilePhotoUrl
      );
      const isCurrentMember =
        memberUserId === (activeMember?.backendUserId ?? activeMember?.id);
      return {
        idNumber,
        name: member.ownerName,
        roleLabel,
        roleTone: currentRole === "AREA_ADMIN" ? "area-admin" : "member",
        phone: member.phone,
        photo:
          adminPhoto ||
          (hasProfilePhoto ? member.profilePhotoUrl : undefined) ||
          member.ownerPhoto ||
          "/images/user-icon.webp",
        photoDocumentId:
          adminPhoto || hasProfilePhoto
            ? undefined
            : member.ownerPhotoDocumentId,
        photoUserId: adminPhoto
          ? assignedAreaAdmin?.id
          : hasProfilePhoto
            ? memberUserId
            : undefined,
        photoIsCurrentUser: adminPhoto
          ? assignedAreaAdmin?.id === activeAdmin?.id
          : hasProfilePhoto
            ? isCurrentMember || memberUserId === activeAdmin?.id
            : undefined,
        validityLabel: getMembershipValidityLabel(
          member.subscriptionTier,
          member.validityDate
        ),
        status: member.membershipStatus,
        qrValue: generateCommonIdCardQrData(member, currentRole),
      };
    }

    return null;
  })();

  if (!subject) return null;

  const isGoldRole =
    subject.roleTone === "super" ||
    subject.roleTone === "admin" ||
    subject.roleTone === "area-admin";

  const renderIdCardPng = async (): Promise<string> => {
    const width = 720;
    const height = 1060;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    // Card Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, "#101E32");
    bgGrad.addColorStop(0.6, "#0E1B2E");
    bgGrad.addColorStop(1, "#0A1423");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#D6A94F";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, width - 6, height - 6);

    // Top Accent Bar
    const barGrad = ctx.createLinearGradient(0, 0, width, 0);
    barGrad.addColorStop(0, "#D6A94F");
    barGrad.addColorStop(0.55, "#F2D184");
    barGrad.addColorStop(1, "#147D78");
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 0, width, 16);

    // Header Logo & Association Name
    const logoImg = await loadImage(associationConfig.logo.src);
    if (logoImg) {
      drawRoundedRect(ctx, 48, 46, 86, 86, 16);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.drawImage(logoImg, 56, 54, 70, 70);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#D6A94F";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("TNHOA OFFICIAL ID CARD", 156, 78);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("Tamil Nadu IT Hostel & PG Owners", 156, 110);
    ctx.fillText("Welfare Association", 156, 136);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 162);
    ctx.lineTo(width - 48, 162);
    ctx.stroke();

    // UPPER SECTION: Centered QR Code Card with Circular Center Profile Photo
    const qrBoxW = 350;
    const qrBoxH = 382;
    const qrBoxX = (width - qrBoxW) / 2;
    const qrBoxY = 196;
    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 28);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "rgba(214, 169, 79, 0.55)";
    ctx.lineWidth = 3;
    ctx.stroke();

    const qrSize = 290;
    const qrX = (width - qrSize) / 2;
    const qrY = qrBoxY + 26;
    const qrCanvas = qrCanvasRef.current?.querySelector("canvas");
    if (qrCanvas) {
      ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
    }

    const ownerImg = subject.photoUserId
      ? await loadAdminProfileImage(
          subject.photoUserId,
          Boolean(subject.photoIsCurrentUser),
          subject.photo
        )
      : subject.photoDocumentId
        ? await loadMemberProfileImage(subject.photoDocumentId)
        : await loadImage(subject.photo);
    if (ownerImg) {
      const qrCenterX = width / 2;
      const qrCenterY = qrY + qrSize / 2;
      const photoRadius = 47; // ~32% of QR width diameter (~8% area), safely within Level H tolerance

      ctx.beginPath();
      ctx.arc(qrCenterX, qrCenterY, photoRadius + 6, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(qrCenterX, qrCenterY, photoRadius, 0, Math.PI * 2);
      ctx.clip();
      drawCoverImage(
        ctx,
        ownerImg,
        qrCenterX - photoRadius,
        qrCenterY - photoRadius,
        photoRadius * 2,
        photoRadius * 2,
        true
      );
      ctx.restore();

      ctx.beginPath();
      ctx.arc(qrCenterX, qrCenterY, photoRadius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(214, 169, 79, 0.75)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#101E32";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(`SCAN TO VERIFY • ${subject.idNumber}`, width / 2, qrBoxY + qrBoxH - 22);

    // BELOW QR CODE: Owner Name
    ctx.fillStyle = "#94A3B8";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("OWNER / BEARER NAME", width / 2, 628);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(subject.name, width / 2, 674);

    // Structured Info Panel: Member ID, Role, Phone Number
    const panelX = 64;
    const panelY = 710;
    const panelW = width - 128;
    const panelH = 232;
    drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 24);
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const drawInfoRow = (
      label: string,
      value: string,
      yPos: number,
      highlightGold = false
    ) => {
      ctx.textAlign = "left";
      ctx.fillStyle = "#94A3B8";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(label.toUpperCase(), panelX + 28, yPos);

      ctx.textAlign = "right";
      ctx.fillStyle = highlightGold ? "#D6A94F" : "#FFFFFF";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(value, panelX + panelW - 28, yPos);
    };

    drawInfoRow("Member ID", subject.idNumber, panelY + 56, true);

    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(panelX + 28, panelY + 86);
    ctx.lineTo(panelX + panelW - 28, panelY + 86);
    ctx.stroke();

    // Role Row with Pill Badge
    ctx.textAlign = "left";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("ROLE", panelX + 28, panelY + 134);

    const roleText = subject.roleLabel.toUpperCase();
    ctx.font = "bold 19px sans-serif";
    const textMetrics = ctx.measureText(roleText);
    const pillW = Math.max(150, textMetrics.width + 44);
    const pillH = 38;
    const pillX = panelX + panelW - 28 - pillW;
    const pillY = panelY + 106;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 19);
    if (isGoldRole) {
      ctx.fillStyle = "#D6A94F";
      ctx.fill();
      ctx.fillStyle = "#101E32";
    } else {
      ctx.fillStyle = "rgba(20, 125, 120, 0.3)";
      ctx.fill();
      ctx.strokeStyle = "#2FD1C8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#5EEAD4";
    }
    ctx.textAlign = "center";
    ctx.fillText(roleText, pillX + pillW / 2, pillY + 26);

    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.moveTo(panelX + 28, panelY + 162);
    ctx.lineTo(panelX + panelW - 28, panelY + 162);
    ctx.stroke();

    drawInfoRow("Phone Number", subject.phone, panelY + 206, false);

    // Footer Institutional Strip
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 982);
    ctx.lineTo(width - 48, 982);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(`REG. NO: ${associationConfig.registrationNumber}`, 48, 1020);

    ctx.textAlign = "right";
    ctx.fillStyle = "#D6A94F";
    ctx.fillText(subject.validityLabel.toUpperCase(), width - 48, 1020);

    return canvas.toDataURL("image/png");
  };

  const handleDownload = async () => {
    try {
      setExporting(true);
      const dataUrl = await renderIdCardPng();
      const link = document.createElement("a");
      link.download = `TNHOA-ID-Card-${subject.idNumber}.png`;
      link.href = dataUrl;
      link.click();
      toast.success(
        `Digital ID Card downloaded (${subject.idNumber} • ${subject.roleLabel}).`
      );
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
      const win = window.open("", "_blank", "width=820,height=920");
      if (!win) {
        toast.info("Allow popups to print or save the ID card.");
        return;
      }
      win.document.write(
        `<!doctype html><html><head><title>TNHOA ID Card - ${subject.idNumber}</title><style>body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;}img{max-height:92vh;object-fit:contain;}</style></head><body><img src="${dataUrl}" alt="TNHOA ID Card" onload="window.print()" /></body></html>`
      );
      win.document.close();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className={
        actionMode === "row-actions" ? "inline-flex min-w-0 flex-wrap gap-1.5" : "min-w-0 space-y-3 sm:space-y-4"
      }
    >
      <div ref={qrCanvasRef} className="sr-only" aria-hidden="true">
        <QRCodeCanvas
          value={subject.qrValue}
          size={290}
          level="H"
          bgColor="#FFFFFF"
          fgColor="#101E32"
        />
      </div>

      {actionMode === "full" && (
        <PortraitCardBody subject={subject} side={side} />
      )}

      <div
        className={
          actionMode === "row-actions"
            ? "grid w-full grid-cols-1 gap-1.5 sm:flex sm:flex-wrap"
            : "grid w-full grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-center"
        }
      >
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
          <span>View ID Card</span>
        </Button>
        <Button
          type="button"
          variant="gold"
          size="sm"
          disabled={exporting}
          onClick={handleDownload}
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download ID Card</span>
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
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-3 shadow-2xl sm:w-[94vw] sm:rounded-3xl sm:p-6">
            <div className="mb-3 flex min-w-0 items-start justify-between gap-2">
              <Dialog.Title className="min-w-0 break-words font-heading text-sm font-extrabold text-[#101E32] sm:text-lg">
                TNHOA ID Card — {subject.idNumber}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close ID card preview"
                  className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED]"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>
            <PortraitCardBody subject={subject} side={side} />
            <div className="mt-5 flex flex-wrap justify-between gap-2">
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
              <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:flex">
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  disabled={exporting}
                  onClick={handleDownload}
                >
                  <Download className="h-4 w-4" />
                  <span>Download PNG</span>
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  disabled={exporting}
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

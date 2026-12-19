"use client";

import { useRef, useState } from "react";
import { Award, RotateCw, ShieldCheck } from "lucide-react";
import { CommitteeMember } from "@/types";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";

interface CommitteeFlipCardProps {
  member: CommitteeMember;
}

export function CommitteeFlipCard({ member }: CommitteeFlipCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const lastPointerTypeRef = useRef<string>("mouse");

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = e.pointerType;
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Keyboard activation (detail === 0) or touch/pen tap toggles reverse card
    if (e.detail === 0 || lastPointerTypeRef.current !== "mouse") {
      setIsFlipped((prev) => !prev);
    }
  };

  const handleBlur = () => {
    setIsFlipped(false);
  };

  return (
    <article className="group h-full rounded-3xl border border-[#E5E7EB] bg-white shadow-sm transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-[#147D78]/45 hover:shadow-2xl hover:shadow-[#101E32]/12">
      <button
        type="button"
        data-flipped={isFlipped ? "true" : "false"}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onBlur={handleBlur}
        aria-pressed={isFlipped}
        aria-label={`${member.name}, ${member.designation}. ${
          isFlipped
            ? "Showing reverse details; activate to return to photograph"
            : "Hover or tap to view committee profile details"
        }`}
        className="committee-flip-stage relative block aspect-[4/4.3] w-full cursor-pointer rounded-t-[23px] text-left touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] focus-visible:ring-offset-2"
      >
        <div className="committee-flip-inner">
          {/* FRONT FACE: Preserved Executive Portrait Card */}
          <div className="committee-flip-face overflow-hidden rounded-t-[23px] bg-[#182C45]">
            <SafeImage
              src={member.image}
              alt={`${member.name} — ${member.designation}`}
              fill
              loading={
                member.image === "/images/Seetharaman.png" ? "eager" : undefined
              }
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="committee-flip-front-img object-cover object-top"
            />

            {/* Lighting Specular Sweep on Hover */}
            <div
              aria-hidden="true"
              className="committee-flip-sheen pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />

            {/* Editorial Bottom Scrim */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101E32]/75 via-transparent to-transparent transition-opacity duration-300 group-hover:from-[#101E32]/85"
              aria-hidden="true"
            />

            {member.isFoundingMember && (
              <div className="pointer-events-none absolute top-3.5 left-3.5">
                <Badge variant="goldSolid" className="text-[10px]">
                  <Award className="h-3 w-3" />
                  <span>Founding Member</span>
                </Badge>
              </div>
            )}

            {/* Subtle Touch Hint on Coarse Pointers */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-[#101E32]/70 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-xs md:hidden"
            >
              <RotateCw className="h-2.5 w-2.5 text-[#D6A94F]" />
              <span>Tap</span>
            </div>
          </div>

          {/* REVERSE FACE: Institutional Executive Credential Card */}
          <div className="committee-flip-face committee-flip-back flex flex-col justify-between overflow-hidden rounded-t-[23px] bg-gradient-to-br from-[#101E32] via-[#152942] to-[#0B1728] p-5 text-white ring-1 ring-inset ring-[#D6A94F]/40">
            {/* Ambient Corner Radial Lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(214, 169, 79, 0.22) 0%, transparent 70%)",
              }}
            />

            {/* Header Row: Mini Avatar + Official Role Order */}
            <div className="relative flex items-center justify-between gap-2">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[#D6A94F]/70 bg-[#182C45]">
                <SafeImage
                  src={member.image}
                  alt=""
                  fill
                  sizes="44px"
                  className="object-cover object-top"
                />
              </div>

              {member.isFoundingMember && (
                <Badge variant="goldSolid" className="text-[10px]">
                  <Award className="h-3 w-3" />
                  <span>Founding Member</span>
                </Badge>
              )}
            </div>

            {/* Member Role & Institutional Info */}
            <div className="relative my-auto py-3">
              <div className="mb-2.5 h-0.5 w-8 rounded-full bg-[#D6A94F]" />
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2FD1C8]">
                {member.designation}
              </p>
              <p className="mt-1 font-heading text-lg font-extrabold leading-snug text-white">
                {member.name}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {member.verifiedNotes
                  ? `${member.verifiedNotes} — Executive Committee`
                  : "TNHOA Executive Committee"}
              </p>
            </div>

            {/* Footer Seal Strip */}
            <div className="relative flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] font-semibold tracking-wider text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D6A94F]" />
                <span>TNHOA • Reg. 404/2020</span>
              </span>
              <RotateCw className="h-3 w-3 text-[#2FD1C8]" aria-hidden="true" />
            </div>
          </div>
        </div>
      </button>

      {/* Preserved Card Footer */}
      <div className="rounded-b-3xl bg-white p-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#147D78]">
          {member.designation}
        </p>
        <h3 className="mt-1.5 font-heading text-lg font-extrabold text-[#101E32] transition-colors duration-200 group-hover:text-[#147D78]">
          {member.name}
        </h3>
      </div>
    </article>
  );
}

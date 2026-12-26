"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { committeeMembers } from "@/data/committee";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import {
  HOME_EASE,
  HOME_VIEWPORT,
  MagneticWrap,
  MaskedTextLine,
} from "@/components/home/HomeMotion";

/**
 * Shortest circular offset around activeIndex for N items.
 * For 7 items, returns -3, -2, -1, 0, +1, +2, +3.
 */
function getCircularOffset(
  index: number,
  activeIndex: number,
  total: number,
): number {
  const raw = (index - activeIndex + total) % total;
  return raw > total / 2 ? raw - total : raw;
}

export function CommitteeSection() {
  const ordered = [...committeeMembers].sort(
    (a, b) => a.roleOrder - b.roleOrder,
  );
  const total = ordered.length;
  const reducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isCompact, setIsCompact] = useState(false);
  const wheelLockUntilRef = useRef(0);
  const dragOffsetX = useMotionValue(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const updateCompact = () => setIsCompact(window.innerWidth < 640);
    updateCompact();
    window.addEventListener("resize", updateCompact);
    return () => window.removeEventListener("resize", updateCompact);
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Automatic scrolling with hover pause
  useEffect(() => {
    if (reducedMotion || total <= 1 || isHovered) return;

    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4000);

    return () => window.clearInterval(interval);
  }, [reducedMotion, total, isHovered]);

  const goToIndex = useCallback(
    (idx: number) => {
      setActiveIndex(((idx % total) + total) % total);
    },
    [total],
  );

  // Smooth pan / drag / swipe gesture handler (preserves side-card clicks & vertical scroll)
  const handlePan = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (reducedMotion) return;
    const clamped = Math.max(-80, Math.min(80, info.offset.x * 0.25));
    dragOffsetX.set(clamped);
  };

  const handlePanEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    dragOffsetX.set(0);
    if (info.offset.x < -45 || info.velocity.x < -300) {
      goNext();
    } else if (info.offset.x > 45 || info.velocity.x > 300) {
      goPrev();
    }
  };

  // Trackpad horizontal scroll gesture support on carousel stage
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) {
      return;
    }
    e.preventDefault();
    const now = Date.now();
    if (now < wheelLockUntilRef.current) return;
    wheelLockUntilRef.current = now + 420;

    if (e.deltaX > 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    }
  };

  useEffect(() => {
    if (reducedMotion) {
      dragOffsetX.set(0);
    }
  }, [dragOffsetX, reducedMotion]);

  return (
    <section className="relative overflow-hidden bg-[#F4F2ED] py-14 sm:py-20">
      {/* Subtle luxury editorial ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 58%, rgba(255, 255, 255, 0.82) 0%, rgba(244, 242, 237, 0) 76%), radial-gradient(35% 35% at 15% 20%, rgba(20, 125, 120, 0.05) 0%, rgba(20, 125, 120, 0) 70%), radial-gradient(35% 35% at 85% 20%, rgba(214, 169, 79, 0.08) 0%, rgba(214, 169, 79, 0) 70%)",
        }}
      />

      {/* Section Heading + Top Editorial Counter & Controls */}
      <Container className="relative z-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <MaskedTextLine>
              <SectionHeading
                eyebrow="Executive Committee"
                title="Leadership Representing Hostel & PG Owners Across Tamil Nadu"
                description="Committed office bearers and founding members safeguarding owners' interests and guiding regulatory engagement."
              />
            </MaskedTextLine>
          </div>
        </div>
      </Container>

      {/* Full-Section Edge-to-Edge Centre-Focused Carousel */}
      <div className="relative z-10 mx-auto mt-10 max-w-[1480px] px-3 sm:mt-12 sm:px-6 lg:px-10">
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="TNHOA Executive Committee Leadership Portraits"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="relative overflow-hidden rounded-3xl border border-[#101E32]/8 bg-gradient-to-b from-white/80 via-white/45 to-[#EAE6DC]/75 px-2 pt-8 pb-7 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] sm:pt-12 sm:pb-9"
        >
          {/* Soft Left/Right Edge Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-30 w-10 bg-gradient-to-r from-[#F4F2ED] to-transparent sm:w-28"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-30 w-10 bg-gradient-to-l from-[#F4F2ED] to-transparent sm:w-28"
          />

          {/* Interactive Draggable / Swipeable Portrait Track */}
          <motion.div
            style={{ x: dragOffsetX }}
            onPan={handlePan}
            onPanEnd={handlePanEnd}
            className="relative mx-auto flex h-[280px] min-w-0 items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing sm:h-[490px] lg:h-[560px]"
          >
            {ordered.map((member, idx) => {
              const offset = getCircularOffset(idx, activeIndex, total);
              const absOffset = Math.abs(offset);
              const isCenter = offset === 0;

              // Generous full-section spacing around active center portrait
              const xPercent =
                offset === 0
                  ? 0
                  : Math.sign(offset) *
                    (isCompact
                      ? absOffset === 1
                        ? 46
                        : absOffset === 2
                          ? 82
                          : 116
                      : absOffset === 1
                        ? 72
                        : absOffset === 2
                          ? 132
                          : 180);

              const scale =
                absOffset === 0
                  ? 1
                  : absOffset === 1
                    ? 0.83
                    : absOffset === 2
                      ? 0.68
                      : 0.55;

              const opacity =
                absOffset === 0
                  ? 1
                  : absOffset === 1
                    ? 0.8
                    : absOffset === 2
                      ? 0.46
                      : 0.2;

              const blurPx =
                reducedMotion || absOffset === 0
                  ? 0
                  : absOffset === 1
                    ? 1.5
                    : absOffset === 2
                      ? 3
                      : 4.5;

              const zIndex = 30 - absOffset * 8;
              const portraitSrc = member.fullImage ?? member.image;

              return (
                <motion.button
                  key={member.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  aria-label={`Select ${member.name}, ${member.designation}`}
                  aria-pressed={isCenter}
                  initial={false}
                  animate={{
                    x: `${xPercent}%`,
                    scale,
                    opacity,
                    filter: `blur(${blurPx}px)`,
                  }}
                  transition={
                    reducedMotion
                      ? { duration: 0.15 }
                      : {
                          type: "spring",
                          stiffness: 220,
                          damping: 26,
                          mass: 0.9,
                        }
                  }
                  style={{ zIndex }}
                  className={`group absolute aspect-[3/4] h-[240px] origin-center overflow-hidden rounded-2xl border bg-[#FAF8F4] transition-shadow duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] sm:h-[465px] sm:rounded-3xl lg:h-[530px] ${
                    isCenter
                      ? "border-[#D6A94F]/85 shadow-2xl shadow-[#101E32]/22 cursor-default"
                      : "border-[#E5E7EB] shadow-md cursor-pointer hover:border-[#147D78]/50"
                  }`}
                >
                  <SafeImage
                    src={portraitSrc}
                    alt={`${member.name} — ${member.designation}`}
                    fill
                    priority={idx < 3}
                    sizes="(max-width: 640px) 285px, (max-width: 1024px) 350px, 410px"
                    className={`pointer-events-none object-cover object-top transition-transform duration-700 ease-out ${
                      isCenter ? "scale-[1.01]" : "group-hover:scale-[1.03]"
                    }`}
                  />

                  {/* Deep Editorial Scrim Covering Bottom Area for High-Contrast Nameplate */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-300 ${
                      isCenter
                        ? "h-44 bg-gradient-to-t from-[#091220] via-[#101E32]/85 to-transparent opacity-100 sm:h-48"
                        : "h-28 bg-gradient-to-t from-[#091220]/80 via-[#101E32]/40 to-transparent opacity-90"
                    }`}
                  />

                  {/* Attractive Bottom Identity Plate */}
                  {isCenter ? (
                    <motion.div
                      key={`cover-${member.id}`}
                      initial={
                        reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: HOME_EASE }}
                      className="pointer-events-none absolute inset-x-3 bottom-3 overflow-hidden rounded-2xl border border-[#D6A94F]/45 bg-[#101E32]/85 text-left text-white shadow-xl backdrop-blur-md sm:inset-x-4 sm:bottom-4"
                    >
                      {/* Top Gold-to-Teal Hairline */}
                      <div
                        aria-hidden="true"
                        className="h-[2.5px] w-full bg-gradient-to-r from-[#D6A94F] via-[#F4D58D] to-[#147D78]"
                      />
                      <div className="px-4 py-3 sm:px-5 sm:py-3.5">
                        <div className="flex items-center justify-between gap-2">
                          {/* <span className="inline-flex items-center gap-1 rounded-full border border-[#D6A94F]/40 bg-[#D6A94F]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#F2D184]">
                            {member.isFoundingMember ? (
                              <>
                                <Award className="h-3 w-3 shrink-0" />
                                <span>
                                  {member.verifiedNotes || "Founding Member"}
                                </span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3 w-3 shrink-0" />
                                <span>Executive Committee</span>
                              </>
                            )}
                          </span> */}
                          {/* <span className="font-mono text-[10px] font-bold tracking-widest text-slate-300">
                            {String(activeIndex + 1).padStart(2, "0")}/
                            {String(total).padStart(2, "0")}
                          </span> */}
                        </div>

                        <h3 className="mt-2 truncate font-heading text-lg font-extrabold tracking-tight text-white sm:text-xl">
                          {member.name}
                        </h3>

                        <div className="mt-1 flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-[#1FA19B]"
                          />
                          <p className="truncate text-[11px] font-bold uppercase tracking-[0.2em] text-[#D6A94F] sm:text-xs">
                            {member.designation}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    absOffset === 1 && (
                      <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-[#101E32]/65 px-3 py-2 text-left text-white backdrop-blur-xs">
                        <p className="truncate text-[9px] font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                          {member.designation}
                        </p>
                        <p className="mt-0.5 truncate font-heading text-xs font-bold text-white/95">
                          {member.name}
                        </p>
                      </div>
                    )
                  )}
                </motion.button>
              );
            })}
          </motion.div>

          {/* Floating Side Stage Navigation Arrows */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous executive member"
            className="absolute top-1/2 left-3 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#101E32]/15 bg-white/95 text-[#101E32] shadow-lg backdrop-blur-xs transition-all duration-200 hover:-translate-x-0.5 hover:border-[#147D78] hover:text-[#147D78] active:scale-95 cursor-pointer sm:left-6 sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next executive member"
            className="absolute top-1/2 right-3 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#101E32]/15 bg-white/95 text-[#101E32] shadow-lg backdrop-blur-xs transition-all duration-200 hover:translate-x-0.5 hover:border-[#147D78] hover:text-[#147D78] active:scale-95 cursor-pointer sm:right-6 sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Centered Quick-Select Office Bearers Strip Below Portraits */}
          <div className="relative z-40 mt-4 flex flex-wrap items-center justify-center gap-2 px-3">
            {ordered.map((m, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-[#101E32] text-[#D6A94F] shadow-md ring-1 ring-[#D6A94F]/40"
                      : "border border-[#E5E7EB] bg-white/85 text-[#172B43] hover:border-[#147D78] hover:text-[#147D78]"
                  }`}
                >
                  {/* <span className="font-mono text-[10px] opacity-75">
                    {String(idx + 1).padStart(2, "0")}
                  </span> */}
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section Footer */}
      <Container className="relative z-10 mt-10 sm:mt-12">
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={HOME_VIEWPORT}
          transition={{ duration: 0.5, ease: HOME_EASE }}
          className="flex flex-col items-start justify-between gap-5 border-t border-[#101E32]/12 pt-8 sm:flex-row sm:items-center"
        >
          <p className="font-heading text-base font-bold text-[#101E32] sm:text-lg">
            Representing and Strengthening Hostel &amp; PG Owners Across Tamil
            Nadu.
          </p>
          <MagneticWrap>
            <Button
              asChild
              variant="outline"
              size="default"
              className="group bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78] active:scale-[0.98]"
            >
              <Link href="/committee">
                <span>View All Committee Members</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
          </MagneticWrap>
        </motion.div>
      </Container>
    </section>
  );
}

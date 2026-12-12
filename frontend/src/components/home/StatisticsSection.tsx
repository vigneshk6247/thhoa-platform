"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  Award,
  Building2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { associationConfig, associationStats } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { HOME_EASE } from "@/components/home/HomeMotion";
import { cn } from "@/lib/utils";

interface StatSlideItem {
  id: string;
  value: number;
  suffix?: string;
  formatAsYear?: boolean;
  label: string;
  sublabel: string;
  tag: string;
  icon: LucideIcon;
  bgColor: string;
  glowColor: string;
  accentHex: string;
  ringAccent: string;
  badgeClass: string;
}

const QUICK_HUB_NAMES = [
  "Chennai HQ",
  "Chengalpattu",
  "Kanchipuram",
  "Thiruvallur",
  "Coimbatore",
  "Madurai",
];

const BOTTOM_STRIP_ITEMS = [
  `ESTABLISHED ${associationConfig.establishedYear}`,
  associationConfig.registrationAct.toUpperCase(),
  `REG. NO: ${associationConfig.registrationNumber}`,
  "1,600+ MEMBERS ACROSS TAMIL NADU",
  "10,000+ HOSTELS & PGs",
];

const STAT_THEMES: Record<
  string,
  {
    icon: LucideIcon;
    tag: string;
    bgColor: string;
    glowColor: string;
    accentHex: string;
    ringAccent: string;
    badgeClass: string;
  }
> = {
  established: {
    icon: Award,
    tag: "Registered Heritage",
    bgColor: "#F8F7F3",
    glowColor: "rgba(16, 30, 50, 0.10)",
    accentHex: "#101E32",
    ringAccent: "#101E32",
    badgeClass: "bg-[#101E32]/[0.06] text-[#101E32] border-[#101E32]/25",
  },
  members: {
    icon: Users,
    tag: "Owner Network",
    bgColor: "#EBF4F1",
    glowColor: "rgba(20, 125, 120, 0.20)",
    accentHex: "#147D78",
    ringAccent: "#147D78",
    badgeClass: "bg-[#147D78]/15 text-[#0F635F] border-[#147D78]/35",
  },
  hostels: {
    icon: Building2,
    tag: "IT Corridors",
    bgColor: "#F4EDE4",
    glowColor: "rgba(184, 134, 59, 0.20)",
    accentHex: "#8B5E1A",
    ringAccent: "#C79542",
    badgeClass: "bg-[#D6A94F]/18 text-[#7C5412] border-[#D6A94F]/40",
  },
};

const STAT_IMAGES: Record<string, string> = {
  established: "/images/established.png",
  hostels: "/images/hostels&pgs.png",
  members: "/images/members.png",
};

const CAROUSEL_STATS: StatSlideItem[] = [
  ...associationStats.map((stat) => {
    const theme = STAT_THEMES[stat.id] ?? STAT_THEMES.members;
    return {
      id: stat.id,
      value: stat.value,
      suffix: stat.suffix,
      formatAsYear: stat.formatAsYear,
      label: stat.label,
      sublabel: stat.sublabel,
      ...theme,
    };
  }),
];

function CounterNumber({
  target,
  suffix = "",
  formatAsYear = false,
  startTrigger,
}: {
  target: number;
  suffix?: string;
  formatAsYear?: boolean;
  startTrigger: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(formatAsYear ? target : 0);

  useEffect(() => {
    if (!startTrigger) return;

    if (formatAsYear || reducedMotion) {
      setDisplay(target);
      return;
    }

    setDisplay(0);

    const duration = 1250;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setDisplay(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [startTrigger, target, formatAsYear, reducedMotion]);

  return (
    <span className="tabular-nums">
      {formatAsYear ? display : display.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

const AUTO_ROTATE_MS = 4200;
const STEP_ANGLE_DEG = 360 / CAROUSEL_STATS.length; // 72 deg for 5 items

export function StatisticsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const inView = useInView(sectionRef, { once: true, amount: 0.15 });
  const reducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(1); // Start on 1,600+ Members
  const [rotationSteps, setRotationSteps] = useState(1);
  const [isHovering, setIsHovering] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [stageWidth, setStageWidth] = useState(560);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isPaused = Boolean(
    reducedMotion || isHovering || manualPaused || !inView,
  );

  const goToIndex = useCallback(
    (targetIdx: number) => {
      const total = CAROUSEL_STATS.length;
      const normalized = ((targetIdx % total) + total) % total;
      const current = ((activeIndex % total) + total) % total;
      let delta = normalized - current;
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;
      setActiveIndex(normalized);
      setRotationSteps((prev) => prev + delta);
    },
    [activeIndex],
  );

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % CAROUSEL_STATS.length);
    setRotationSteps((prev) => prev + 1);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex(
      (prev) => (prev - 1 + CAROUSEL_STATS.length) % CAROUSEL_STATS.length,
    );
    setRotationSteps((prev) => prev - 1);
  }, []);

  // Measure circular stage width for crisp responsive ring radius
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setStageWidth(w);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance interval
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      goNext();
    }, AUTO_ROTATE_MS);
    return () => clearInterval(timer);
  }, [isPaused, goNext]);

  const activeStat = CAROUSEL_STATS[activeIndex];
  const ActiveIcon = activeStat.icon;

  // Responsive ring geometry
  const isCompact = stageWidth < 400;
  const isTablet = stageWidth >= 400 && stageWidth < 540;
  const orbitRadius = isCompact ? 115 : isTablet ? 155 : 185;
  const ringDiameter = isCompact ? 230 : isTablet ? 310 : 370;
  const carouselRotationDeg = -rotationSteps * STEP_ANGLE_DEG;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || isCompact) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: nx * 8, y: ny * 8 });
  };

  const handlePointerLeave = () => {
    setIsHovering(false);
    setParallax({ x: 0, y: 0 });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsHovering(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    setIsHovering(false);

    if (startX === null || startY === null) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const endY = e.changedTouches[0]?.clientY ?? startY;
    const dx = endX - startX;
    const dy = endY - startY;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Tamil Nadu Association Key Statistics Showcase"
      className="relative z-20 -mt-8 pb-3 sm:-mt-10"
    >
      <Container>
        <div
          className="relative overflow-hidden rounded-[2rem] border border-[#101E32]/12 shadow-2xl shadow-[#101E32]/12 transition-colors duration-700 ease-out"
          style={{ backgroundColor: activeStat.bgColor }}
          onMouseLeave={handlePointerLeave}
          onPointerMove={handlePointerMove}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              goNext();
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              goPrev();
            }
          }}
        >
          {/* Subtle Paper Grid & Dynamic Pastel Radial Aura */}
          <div
            aria-hidden="true"
            className="bg-paper-grid pointer-events-none absolute inset-0 opacity-65"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-all duration-700"
            style={{
              background: `radial-gradient(circle at 50% 54%, ${activeStat.glowColor} 0%, rgba(255,255,255,0.45) 45%, transparent 74%)`,
            }}
          />

          {/* Top Editorial Heading & Controls */}
          <div className="relative z-10 flex flex-col items-center justify-between gap-4 px-6 pt-5 text-center sm:px-10 sm:pt-6 lg:flex-row lg:text-left">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#101E32]/12 bg-white/75 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#147D78] backdrop-blur-xs">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#D6A94F]"
                />
                <span>
                  TNHOA Impact • Reg. No: {associationConfig.registrationNumber}
                </span>
              </div>

              <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-[#101E32] sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                United Strength Across{" "}
                <span className="text-[#147D78]">Tamil Nadu</span>
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#526071] sm:text-sm">
                Explore the milestones, registered owner network, and regional
                reach powering Tamil Nadu&apos;s hostel &amp; PG community.
              </p>
            </div>
          </div>

          {/* ===============================================================
              GELATO LAB-INSPIRED CIRCULAR MARBLE CAROUSEL STAGE
              =============================================================== */}
          <div className="relative z-10 px-4 pt-6 pb-8 sm:px-8 sm:pt-8 sm:pb-10">
            <div
              ref={stageRef}
              className="relative mx-auto flex h-[320px] w-full max-w-[760px] items-center justify-center sm:h-[400px] lg:h-[440px]"
            >
              {/* Outer Decorative Dashed Orbit Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full border border-dashed border-[#101E32]/15 transition-transform duration-500 ease-out"
                style={{
                  width: ringDiameter + 54,
                  height: ringDiameter + 54,
                  transform: `translate3d(${parallax.x * 0.45}px, ${parallax.y * 0.45}px, 0)`,
                }}
              />

              {/* Central Marble-Style Circular Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none relative flex items-center justify-center rounded-full border border-white/80 shadow-[0_24px_60px_rgba(16,30,50,0.12),inset_0_2px_18px_rgba(255,255,255,0.9)] transition-all duration-700"
                style={{
                  width: ringDiameter,
                  height: ringDiameter,
                  transform: `translate3d(${parallax.x * 0.25}px, ${parallax.y * 0.25}px, 0)`,
                  background: `
                    url('/images/tamilnadu-outline.png') center / auto 80% no-repeat,
                    radial-gradient(circle, white, #e8e2d6)
                  `,
                }}
              >
                {/* Inner Marble Hairline Ring */}
                <div
                  className="rounded-full border transition-colors duration-700"
                  style={{
                    width: ringDiameter - 36,
                    height: ringDiameter - 36,
                    borderColor: `${activeStat.ringAccent}33`,
                    background:
                      "radial-gradient(circle at 68% 74%, rgba(255,255,255,0.65) 0%, rgba(244,242,237,0.35) 60%, transparent 100%)",
                  }}
                />
              </div>

              {/* Center Spotlight Content (Active Statistic) */}
              <div
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                className="pointer-events-auto absolute z-40 flex w-[190px] flex-col items-center justify-center text-center sm:w-[240px] lg:w-[270px]"
                style={{
                  transform: `translate3d(${parallax.x * -0.2}px, ${parallax.y * -0.2}px, 0)`,
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStat.id}
                    initial={
                      reducedMotion
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 0, y: 10, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      reducedMotion
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 0, y: -10, scale: 0.96 }
                    }
                    transition={{ duration: 0.38, ease: HOME_EASE }}
                    className="flex flex-col items-center"
                  >
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] sm:px-3 sm:py-1 sm:text-[10px]",
                        activeStat.badgeClass,
                      )}
                    >
                      <ActiveIcon className="h-3 w-3" />
                      <span>{activeStat.tag}</span>
                    </span>

                    <div
                      className="mt-2 font-heading text-4xl font-extrabold tracking-tight sm:mt-3 sm:text-5xl lg:text-6xl"
                      style={{ color: activeStat.accentHex }}
                    >
                      <CounterNumber
                        target={activeStat.value}
                        suffix={activeStat.suffix}
                        formatAsYear={activeStat.formatAsYear}
                        startTrigger={inView}
                      />
                    </div>

                    <h3 className="mt-1 font-heading text-base font-extrabold text-[#101E32] sm:text-xl lg:text-2xl">
                      {activeStat.label}
                    </h3>

                    {/* <p className="mt-1.5 max-w-[190px] text-[10px] leading-relaxed text-[#526071] sm:max-w-[240px] sm:text-xs">
                      {activeStat.sublabel}
                    </p> */}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Rotating Carrier Ring with 5 Floating Circular Statistic Elements */}
              <motion.div
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                animate={{ rotate: carouselRotationDeg }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.72, ease: HOME_EASE }
                }
              >
                {CAROUSEL_STATS.map((stat, idx) => {
                  const isActive = idx === activeIndex;

                  // Place item 0 at top (-90 deg) when rotation is 0
                  const angleRad =
                    ((-90 + idx * STEP_ANGLE_DEG) * Math.PI) / 180;
                  const x = Math.cos(angleRad) * orbitRadius;
                  const y = Math.sin(angleRad) * orbitRadius;

                  return (
                    <div
                      key={stat.id}
                      className="pointer-events-auto absolute"
                      style={{
                        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
                      }}
                    >
                      {/* Counter-rotate so circular badges always stay upright */}
                      <motion.div
                        animate={{ rotate: -carouselRotationDeg }}
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { duration: 0.72, ease: HOME_EASE }
                        }
                      >
                        <motion.button
                          type="button"
                          onClick={() => goToIndex(idx)}
                          aria-pressed={isActive}
                          aria-label={`${stat.label}: ${stat.formatAsYear ? stat.value : `${stat.value}${stat.suffix ?? ""}`}`}
                          animate={
                            reducedMotion
                              ? { scale: 1, opacity: 1 }
                              : {
                                  scale: 1,
                                  opacity: 1,
                                  y: isActive ? [0, -4, 0] : 0,
                                }
                          }
                          transition={
                            isActive && !reducedMotion
                              ? {
                                  scale: { duration: 0.45, ease: HOME_EASE },
                                  opacity: { duration: 0.35 },
                                  y: {
                                    duration: 3.2,
                                    repeat: Infinity,
                                    ease: "easeInOut",
                                  },
                                }
                              : { duration: 0.45, ease: HOME_EASE }
                          }
                          whileHover={
                            reducedMotion
                              ? undefined
                              : { scale: isActive ? 1.17 : 0.96, opacity: 1 }
                          }
                          className={cn(
                            "group relative block cursor-pointer overflow-hidden rounded-full border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]",
                            isCompact
                              ? "h-[82px] w-[82px]"
                              : isTablet
                                ? "h-[112px] w-[112px]"
                                : "h-[132px] w-[132px]",
                            "shadow-[0_10px_24px_rgba(16,30,50,0.10)]",
                          )}
                          style={{
                            border: "none",
                          }}
                        >
                          <img
                            src={STAT_IMAGES[stat.id]}
                            alt={stat.label}
                            draggable={false}
                            className="absolute inset-0 block h-full w-full rounded-full object-cover"
                          />
                        </motion.button>
                      </motion.div>
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </div>

          {/* Bottom Infinite Association Information Marquee Strip */}
          <div className="marquee-group overflow-hidden border-t border-[#101E32]/10 bg-[#101E32] py-3.5 text-white">
            <div className="flex w-max animate-marquee">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1}
                  className="flex shrink-0 items-center gap-8 px-4"
                >
                  {BOTTOM_STRIP_ITEMS.map((text, itemIdx) => (
                    <span
                      key={`${dup}-${itemIdx}`}
                      className="inline-flex items-center gap-3.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200 transition-colors hover:text-[#D6A94F]"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rotate-45 bg-[#D6A94F]"
                      />
                      <span>{text}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

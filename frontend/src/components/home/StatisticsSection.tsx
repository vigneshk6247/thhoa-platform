"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  Award,
  Building2,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Users,
} from "lucide-react";
import { associationConfig, associationStats } from "@/data/association";
import tnMapData from "@/data/tamilNaduMap.json";
import { Container } from "@/components/shared/Container";
import { HOME_EASE } from "@/components/home/HomeMotion";
import {
  TAMIL_NADU_HUBS,
  TamilNaduImpactMap,
  type StatHighlightId,
  type TamilNaduHub,
} from "@/components/home/TamilNaduImpactMap";

const BOTTOM_STRIP_ITEMS = [
  `ESTABLISHED ${associationConfig.establishedYear}`,
  associationConfig.registrationAct.toUpperCase(),
  `REG. NO: ${associationConfig.registrationNumber}`,
  "2,000+ MEMBERS ACROSS TAMIL NADU",
  "10,000+ HOSTELS & PGs",
];

const QUICK_HUB_CHIPS = [
  { id: "chennai-hq", label: "Chennai HQ" },
  { id: "chengalpattu", label: "Chengalpattu" },
  { id: "kanchipuram", label: "Kanchipuram" },
  { id: "thiruvallur", label: "Thiruvallur" },
  { id: "coimbatore", label: "Coimbatore" },
  { id: "madurai", label: "Madurai" },
];

const HUB_POINT_LOOKUP = new Map<string, [number, number]>(
  tnMapData.hubs.map((h) => [h.id, [h.point[0], h.point[1]]])
);

interface OrbitConfig {
  statId: StatHighlightId;
  rxScale: number;
  ryScale: number;
  tiltDeg: number;
  baseAngleDeg: number;
  anchorHubId: string;
  strokeColor: string;
  particleColor: string;
}

const ORBIT_CONFIGS: OrbitConfig[] = [
  {
    statId: "members",
    rxScale: 0.96,
    ryScale: 0.93,
    tiltDeg: -10,
    baseAngleDeg: -148,
    anchorHubId: "chengalpattu",
    strokeColor: "#1FA19B",
    particleColor: "#5EEAD4",
  },
  {
    statId: "hostels",
    rxScale: 1.0,
    ryScale: 0.96,
    tiltDeg: 11,
    baseAngleDeg: -28,
    anchorHubId: "coimbatore",
    strokeColor: "#2FD1C8",
    particleColor: "#D6A94F",
  },
  {
    statId: "established",
    rxScale: 0.92,
    ryScale: 0.99,
    tiltDeg: 2,
    baseAngleDeg: 92,
    anchorHubId: "chennai-hq",
    strokeColor: "#D6A94F",
    particleColor: "#F6D588",
  },
];

// Full orbit takes ~40s so panels drift majestically while remaining easy to read
const ORBIT_ANGULAR_SPEED = (Math.PI * 2) / 40;
const SPOTLIGHT_ANGLE_RAD = (-32 * Math.PI) / 180;

function computeEllipsePoint(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiltRad: number,
  theta: number
): [number, number] {
  const lx = rx * Math.cos(theta);
  const ly = ry * Math.sin(theta);
  const cosA = Math.cos(tiltRad);
  const sinA = Math.sin(tiltRad);
  return [cx + lx * cosA - ly * sinA, cy + lx * sinA + ly * cosA];
}

function normalizeAngleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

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
  const hasAnimatedRef = useRef(false);
  const [display, setDisplay] = useState(formatAsYear ? target : 0);

  useEffect(() => {
    if (!startTrigger || formatAsYear || hasAnimatedRef.current) return;
    if (reducedMotion) {
      hasAnimatedRef.current = true;
      Promise.resolve().then(() => setDisplay(target));
      return;
    }

    hasAnimatedRef.current = true;
    const duration = 1350;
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

const STAT_VISUAL_CONFIG: Record<
  StatHighlightId,
  {
    icon: typeof Users;
    tag: string;
    accentText: string;
    iconBg: string;
    footerNote: string;
  }
> = {
  members: {
    icon: Users,
    tag: "01 / Owner Network",
    accentText: "text-[#1FA19B]",
    iconBg: "bg-[#147D78]/20 text-[#2FD1C8] border-[#147D78]/45",
    footerNote: "Chennai • Kanchipuram • Chengalpattu • Thiruvallur",
  },
  hostels: {
    icon: Building2,
    tag: "02 / IT Corridors",
    accentText: "text-[#D6A94F]",
    iconBg: "bg-[#D6A94F]/18 text-[#D6A94F] border-[#D6A94F]/45",
    footerNote: "Men's & Women's Hostels & PGs Statewide",
  },
  established: {
    icon: Award,
    tag: "03 / Registered Seal",
    accentText: "text-[#D6A94F]",
    iconBg: "bg-[#D6A94F] text-[#101E32] border-[#D6A94F]",
    footerNote: `Reg. No: ${associationConfig.registrationNumber} • State Office`,
  },
};

export function StatisticsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const inView = useInView(sectionRef, { once: true, amount: 0.14 });
  const reducedMotion = useReducedMotion();

  const [hoveredStat, setHoveredStat] = useState<StatHighlightId | null>(null);
  const [lockedStat, setLockedStat] = useState<StatHighlightId | null>(null);
  const [selectedHub, setSelectedHub] = useState<TamilNaduHub | null>(null);
  const [manualPaused, setManualPaused] = useState(false);
  const [orbitalActiveStat, setOrbitalActiveStat] =
    useState<StatHighlightId>("members");
  const [stageSize, setStageSize] = useState({ w: 1080, h: 720 });

  // DOM refs mutated directly at 60fps inside rAF for silky orbital motion
  const cardRefs = useRef<Record<StatHighlightId, HTMLDivElement | null>>({
    members: null,
    hostels: null,
    established: null,
  });
  const baseLineRefs = useRef<Record<StatHighlightId, SVGPathElement | null>>({
    members: null,
    hostels: null,
    established: null,
  });
  const pulseLineRefs = useRef<Record<StatHighlightId, SVGPathElement | null>>({
    members: null,
    hostels: null,
    established: null,
  });
  const cardDotRefs = useRef<Record<StatHighlightId, SVGCircleElement | null>>({
    members: null,
    hostels: null,
    established: null,
  });
  const hubNodeRefs = useRef<Record<StatHighlightId, SVGCircleElement | null>>({
    members: null,
    hostels: null,
    established: null,
  });
  const particleRefs = useRef<Array<SVGCircleElement | null>>([]);
  const particleHaloRefs = useRef<Array<SVGCircleElement | null>>([]);

  // Mutable animation simulation state (not read during render)
  const orbitPhaseRef = useRef(0);
  const particlePhaseRef = useRef(0);
  const speedScaleRef = useRef(1);
  const activeOrbitStatRef = useRef<StatHighlightId>("members");
  const isPausedRef = useRef(false);

  const isOrbitPaused = Boolean(
    manualPaused || hoveredStat || lockedStat || selectedHub
  );

  useEffect(() => {
    isPausedRef.current = isOrbitPaused;
  }, [isOrbitPaused]);

  // Track exact orbital stage dimensions (Desktop & Tablet only; 0 when hidden on mobile)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Main 60fps orbital kinematics + dynamic tether SVG path solver
  useEffect(() => {
    const w = stageSize.w;
    const h = stageSize.h;
    if (w <= 0 || h <= 0) return;

    const cx = w / 2;
    const cy = h / 2;
    const isTablet = w < 1024;
    const isDesktop = w >= 1200;

    const cardHalfW = isTablet ? 104 : isDesktop ? 136 : 122;
    const cardHalfH = isTablet ? 68 : 76;
    const safePadding = isTablet ? 10 : 14;

    const maxRx = Math.max(175, cx - cardHalfW - safePadding);
    const maxRy = Math.max(165, cy - cardHalfH - safePadding);

    const mapW = isTablet ? 205 : isDesktop ? 292 : 258;
    const mapH = (mapW * 540) / 440;
    const mapLeft = cx - mapW / 2;
    const mapTop = cy - mapH / 2;

    const applyPositions = (orbitAngle: number, particleAngle: number) => {
      let bestStat: StatHighlightId = "members";
      let bestCos = -Infinity;

      ORBIT_CONFIGS.forEach((cfg, idx) => {
        const rx = maxRx * cfg.rxScale;
        const ry = maxRy * cfg.ryScale;
        const tiltRad = (cfg.tiltDeg * Math.PI) / 180;
        const theta = (cfg.baseAngleDeg * Math.PI) / 180 + orbitAngle;

        const [cardX, cardY] = computeEllipsePoint(
          cx,
          cy,
          rx,
          ry,
          tiltRad,
          theta
        );

        // Closest satellite to telemetry spotlight illuminates its corresponding map region
        const closeness = Math.cos(
          normalizeAngleDiff(theta, SPOTLIGHT_ANGLE_RAD)
        );
        if (closeness > bestCos) {
          bestCos = closeness;
          bestStat = cfg.statId;
        }

        // Update floating upright statistic panel transform
        const cardEl = cardRefs.current[cfg.statId];
        if (cardEl) {
          cardEl.style.transform = `translate3d(${cardX.toFixed(1)}px, ${cardY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }

        // Anchor point inside the centered Tamil Nadu SVG map
        const hubPt = HUB_POINT_LOOKUP.get(cfg.anchorHubId) ?? [220, 270];
        const hx = mapLeft + (hubPt[0] / 440) * mapW;
        const hy = mapTop + (hubPt[1] / 540) * mapH;

        // Dock tether at card's inner edge facing center Tamil Nadu map
        const dx = cardX - cx;
        const dy = cardY - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const edgeInset = Math.min(
          dist * 0.34,
          Math.abs(dx) > Math.abs(dy) ? cardHalfW * 0.72 : cardHalfH * 0.78
        );
        const anchorX = cardX - (dx / dist) * edgeInset;
        const anchorY = cardY - (dy / dist) * edgeInset;

        // Graceful curved Bezier bow away from the state center
        const midX = (hx + anchorX) / 2;
        const midY = (hy + anchorY) / 2;
        const perpX = -(anchorY - hy);
        const perpY = anchorX - hx;
        const perpLen = Math.hypot(perpX, perpY) || 1;
        const bend = idx % 2 === 0 ? 34 : -34;
        const ctrlX = midX + (perpX / perpLen) * bend;
        const ctrlY = midY + (perpY / perpLen) * bend;

        const pathD = `M${hx.toFixed(1)},${hy.toFixed(1)} Q${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${anchorX.toFixed(1)},${anchorY.toFixed(1)}`;

        baseLineRefs.current[cfg.statId]?.setAttribute("d", pathD);
        pulseLineRefs.current[cfg.statId]?.setAttribute("d", pathD);

        const dotEl = cardDotRefs.current[cfg.statId];
        if (dotEl) {
          dotEl.setAttribute("cx", anchorX.toFixed(1));
          dotEl.setAttribute("cy", anchorY.toFixed(1));
        }

        const hubNodeEl = hubNodeRefs.current[cfg.statId];
        if (hubNodeEl) {
          hubNodeEl.setAttribute("cx", hx.toFixed(1));
          hubNodeEl.setAttribute("cy", hy.toFixed(1));
        }

        // Two orbital telemetry particles gliding along this tilted ellipse
        for (let p = 0; p < 2; p++) {
          const pIdx = idx * 2 + p;
          const pTheta =
            theta + (p === 0 ? Math.PI * 0.55 : -Math.PI * 0.45) + particleAngle * (p === 0 ? 1.35 : -0.95);
          const [px, py] = computeEllipsePoint(
            cx,
            cy,
            rx,
            ry,
            tiltRad,
            pTheta
          );

          const core = particleRefs.current[pIdx];
          if (core) {
            core.setAttribute("cx", px.toFixed(1));
            core.setAttribute("cy", py.toFixed(1));
          }
          const halo = particleHaloRefs.current[pIdx];
          if (halo) {
            halo.setAttribute("cx", px.toFixed(1));
            halo.setAttribute("cy", py.toFixed(1));
          }
        }
      });

      if (bestStat !== activeOrbitStatRef.current) {
        activeOrbitStatRef.current = bestStat;
        setOrbitalActiveStat(bestStat);
      }
    };

    // Place everything immediately in initial constellation on mount/resize
    applyPositions(orbitPhaseRef.current, particlePhaseRef.current);

    if (reducedMotion || !inView) return;

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Smooth inertial braking when hovered/paused, smooth spin-up when released
      const targetScale = isPausedRef.current ? 0 : 1;
      speedScaleRef.current +=
        (targetScale - speedScaleRef.current) * Math.min(dt * 6, 1);

      orbitPhaseRef.current += ORBIT_ANGULAR_SPEED * speedScaleRef.current * dt;
      // Orbital particles keep drifting gently even when card revolution pauses
      particlePhaseRef.current += ORBIT_ANGULAR_SPEED * 0.85 * dt;

      applyPositions(orbitPhaseRef.current, particlePhaseRef.current);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [stageSize, inView, reducedMotion]);

  const effectiveStat: StatHighlightId | null =
    hoveredStat ??
    lockedStat ??
    selectedHub?.statGroup ??
    (inView ? orbitalActiveStat : null);

  const stageCx = stageSize.w / 2;
  const stageCy = stageSize.h / 2;
  const stageIsTablet = stageSize.w < 1024;
  const stageIsDesktop = stageSize.w >= 1200;
  const stageCardHalfW = stageIsTablet ? 104 : stageIsDesktop ? 136 : 122;
  const stageCardHalfH = stageIsTablet ? 68 : 76;
  const stagePad = stageIsTablet ? 10 : 14;
  const stageMaxRx = Math.max(175, stageCx - stageCardHalfW - stagePad);
  const stageMaxRy = Math.max(165, stageCy - stageCardHalfH - stagePad);

  return (
    <section
      ref={sectionRef}
      aria-label="Tamil Nadu Association Orbital Impact Map and Key Statistics"
      className="relative z-20 -mt-8 pb-6 sm:-mt-10"
    >
      <Container>
        <div className="overflow-hidden rounded-3xl border border-[#1E334D] bg-[#07111F] shadow-2xl shadow-[#07111F]/35">
          {/* Top Editorial Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D1A2D]/90 px-6 py-4 sm:px-9">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#147D78]/45 bg-[#147D78]/20 text-[#2FD1C8]">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
                  Tamil Nadu Association Impact Map
                </p>
                <p className="text-xs font-medium text-slate-300 sm:text-sm">
                  Statewide member network orbiting Tamil Nadu&apos;s central
                  hostel &amp; PG ecosystem.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setManualPaused((p) => !p)}
                  className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-[#D6A94F]/60 hover:text-white md:inline-flex"
                  aria-pressed={manualPaused}
                >
                  {manualPaused || hoveredStat || lockedStat ? (
                    <>
                      <Play className="h-3 w-3 text-[#D6A94F]" />
                      <span>
                        {hoveredStat || lockedStat
                          ? "Inspecting Orbit"
                          : "Resume Orbit"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3 text-[#1FA19B]" />
                      <span>Live Orbit</span>
                    </>
                  )}
                </button>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-[#147D78]" />
                <span>Reg. No: {associationConfig.registrationNumber}</span>
              </span>
            </div>
          </div>

          {/* ===============================================================
              DESKTOP & TABLET: Centered Tamil Nadu Earth + Orbital Satellites
              =============================================================== */}
          <div
            ref={stageRef}
            className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_center,#10253F_0%,#091627_58%,#060E1A_100%)] md:block md:h-[600px] lg:h-[700px] xl:h-[760px]"
          >
            {/* Subtle Cosmic Depth Grid & Ambient Radial Horizon */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 50%, rgba(20, 125, 120, 0.22) 0%, rgba(214, 169, 79, 0.08) 28%, transparent 62%)",
              }}
            />

            {/* Planetary Degree Telemetry Rings rotating around Center Map */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="animate-orbit-ring h-[340px] w-[340px] rounded-full border border-dashed border-[#1FA19B]/22 lg:h-[430px] lg:w-[430px] xl:h-[470px] xl:w-[470px]" />
              <div className="animate-orbit-ring-reverse absolute h-[290px] w-[290px] rounded-full border border-[#D6A94F]/16 lg:h-[365px] lg:w-[365px] xl:h-[400px] xl:w-[400px]" />
            </div>

            {/* SVG Layer: Elliptical Orbits + Travelling Particles + Dynamic Tethers */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
            >
              <defs>
                <filter
                  id="orbit-particle-glow"
                  x="-100%"
                  y="-100%"
                  width="300%"
                  height="300%"
                >
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Elliptical Orbit Tracks */}
              {ORBIT_CONFIGS.map((cfg, idx) => {
                const rx = stageMaxRx * cfg.rxScale;
                const ry = stageMaxRy * cfg.ryScale;
                const isActive = effectiveStat === cfg.statId;

                return (
                  <g key={`track-${cfg.statId}`}>
                    {/* Outer Soft Track */}
                    <motion.ellipse
                      cx={stageCx}
                      cy={stageCy}
                      rx={rx}
                      ry={ry}
                      transform={`rotate(${cfg.tiltDeg} ${stageCx} ${stageCy})`}
                      fill="none"
                      stroke={cfg.strokeColor}
                      strokeWidth={isActive ? 1.7 : 1.05}
                      strokeOpacity={isActive ? 0.52 : 0.2}
                      strokeDasharray="6 8"
                      initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                      animate={inView ? { opacity: 1 } : undefined}
                      transition={{
                        duration: 0.9,
                        delay: 0.25 + idx * 0.14,
                        ease: HOME_EASE,
                      }}
                    />
                    {/* Fine Continuous Equatorial Highlight Ring */}
                    <ellipse
                      cx={stageCx}
                      cy={stageCy}
                      rx={rx}
                      ry={ry}
                      transform={`rotate(${cfg.tiltDeg} ${stageCx} ${stageCy})`}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="0.6"
                      strokeOpacity={isActive ? 0.16 : 0.06}
                    />
                  </g>
                );
              })}

              {/* Dynamic Connecting Tethers: Tamil Nadu City <-> Orbiting Satellite */}
              {ORBIT_CONFIGS.map((cfg) => {
                const isActive = effectiveStat === cfg.statId;
                return (
                  <g key={`tether-${cfg.statId}`}>
                    <path
                      ref={(el) => {
                        baseLineRefs.current[cfg.statId] = el;
                      }}
                      fill="none"
                      stroke={cfg.strokeColor}
                      strokeWidth={isActive ? 2.1 : 1.1}
                      strokeOpacity={isActive ? 0.9 : 0.34}
                      strokeLinecap="round"
                    />
                    {!reducedMotion && inView && (
                      <path
                        ref={(el) => {
                          pulseLineRefs.current[cfg.statId] = el;
                        }}
                        fill="none"
                        stroke={isActive ? "#FFFFFF" : cfg.particleColor}
                        strokeWidth={isActive ? 1.8 : 1.2}
                        strokeOpacity={isActive ? 0.9 : 0.4}
                        strokeDasharray="5 22"
                        className="animate-tn-beam"
                      />
                    )}
                    <circle
                      ref={(el) => {
                        hubNodeRefs.current[cfg.statId] = el;
                      }}
                      r={isActive ? 4.5 : 3}
                      fill={cfg.particleColor}
                      fillOpacity={isActive ? 0.95 : 0.5}
                    />
                    <circle
                      ref={(el) => {
                        cardDotRefs.current[cfg.statId] = el;
                      }}
                      r={isActive ? 4.5 : 3}
                      fill={cfg.strokeColor}
                      stroke="#07111F"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}

              {/* 6 Animated Glowing Particles Travelling Along Orbits */}
              {!reducedMotion &&
                inView &&
                ORBIT_CONFIGS.flatMap((cfg, idx) =>
                  [0, 1].map((p) => {
                    const pIdx = idx * 2 + p;
                    return (
                      <g key={`particle-${cfg.statId}-${p}`}>
                        <circle
                          ref={(el) => {
                            particleHaloRefs.current[pIdx] = el;
                          }}
                          r={p === 0 ? 6.5 : 4.5}
                          fill={cfg.particleColor}
                          fillOpacity="0.24"
                        />
                        <circle
                          ref={(el) => {
                            particleRefs.current[pIdx] = el;
                          }}
                          r={p === 0 ? 2.8 : 2}
                          fill={p === 0 ? "#FFFFFF" : cfg.particleColor}
                          filter="url(#orbit-particle-glow)"
                        />
                      </g>
                    );
                  })
                )}
            </svg>

            {/* CENTER PLANETARY EARTH: Large Tamil Nadu SVG Map */}
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 0.88 }
              }
              animate={inView ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.85, ease: HOME_EASE }}
              className="pointer-events-auto absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
            >
              <TamilNaduImpactMap
                variant="orbital"
                isInView={inView}
                activeStat={effectiveStat}
                activeHubId={selectedHub?.id ?? null}
                onSelectHub={setSelectedHub}
              />
            </motion.div>

            {/* THREE ORBITING SATELLITE STATISTIC PANELS */}
            {associationStats.map((stat, idx) => {
              const statId = stat.id as StatHighlightId;
              const cfg = STAT_VISUAL_CONFIG[statId];
              const Icon = cfg.icon;
              const isHighlighted = effectiveStat === statId;
              const isEstablished = statId === "established";

              return (
                <div
                  key={stat.id}
                  ref={(el) => {
                    cardRefs.current[statId] = el;
                  }}
                  style={{
                    left: 0,
                    top: 0,
                    willChange: "transform",
                  }}
                  className={`absolute w-[204px] lg:w-[238px] xl:w-[264px] ${
                    isHighlighted ? "z-30" : "z-20"
                  }`}
                >
                  <motion.div
                    initial={
                      reducedMotion
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 0, scale: 0.9 }
                    }
                    animate={inView ? { opacity: 1, scale: 1 } : undefined}
                    transition={{
                      duration: 0.65,
                      delay: reducedMotion ? 0 : 0.4 + idx * 0.14,
                      ease: HOME_EASE,
                    }}
                    onMouseEnter={() => setHoveredStat(statId)}
                    onMouseLeave={() => setHoveredStat(null)}
                    onFocus={() => setHoveredStat(statId)}
                    onBlur={() => setHoveredStat(null)}
                    onClick={() =>
                      setLockedStat((prev) =>
                        prev === statId ? null : statId
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setLockedStat((prev) =>
                          prev === statId ? null : statId
                        );
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-pressed={lockedStat === statId}
                    className={`group relative cursor-pointer rounded-2xl border p-3.5 backdrop-blur-md transition-all duration-300 lg:p-4 ${
                      isHighlighted
                        ? isEstablished
                          ? "scale-[1.03] border-[#D6A94F] bg-[#162943]/95 shadow-[0_14px_34px_rgba(214,169,79,0.22)]"
                          : "scale-[1.03] border-[#1FA19B] bg-[#132944]/95 shadow-[0_14px_34px_rgba(31,161,155,0.24)]"
                        : isEstablished
                          ? "border-[#D6A94F]/45 bg-[#101F35]/90 hover:border-[#D6A94F]"
                          : "border-white/15 bg-[#0D1B2E]/90 hover:border-[#1FA19B]/75"
                    }`}
                  >
                    {/* Satellite Indicator Beacon */}
                    <span
                      aria-hidden="true"
                      className={`absolute -top-1.5 right-4 h-2.5 w-2.5 rounded-full border border-[#07111F] transition-transform duration-300 ${
                        isEstablished ? "bg-[#D6A94F]" : "bg-[#2FD1C8]"
                      } ${isHighlighted ? "scale-125" : "scale-100"}`}
                    />

                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-[0.15em] ${cfg.accentText}`}
                        >
                          {cfg.tag}
                        </span>

                        <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                          <span
                            className={`font-heading text-2xl font-extrabold tracking-tight lg:text-[28px] xl:text-3xl ${
                              isEstablished ? "text-[#D6A94F]" : "text-white"
                            }`}
                          >
                            <CounterNumber
                              target={stat.value}
                              suffix={stat.suffix}
                              formatAsYear={stat.formatAsYear}
                              startTrigger={inView}
                            />
                          </span>
                          <span className="font-heading text-sm font-bold text-slate-100 lg:text-base">
                            {stat.label}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 lg:h-10 lg:w-10 ${cfg.iconBg}`}
                      >
                        <Icon className="h-4 w-4 lg:h-4.5 lg:w-4.5" />
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px] leading-snug text-slate-300 lg:text-xs">
                      {stat.sublabel}
                    </p>
                    <p className="mt-2 truncate text-[10px] font-semibold text-slate-400">
                      {cfg.footerNote}
                    </p>
                  </motion.div>
                </div>
              );
            })}
          </div>

          {/* ===============================================================
              MOBILE (<768px): Centered Tamil Nadu Map + Orbital Rings + Clean Cards
              =============================================================== */}
          <div className="relative bg-[radial-gradient(ellipse_at_top,#10253F_0%,#081423_75%)] px-5 py-7 md:hidden">
            <div className="relative flex flex-col items-center">
              {/* Centered Orbital Halo behind Map */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#1FA19B]/30"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[290px] w-[290px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D6A94F]/18"
              />

              <TamilNaduImpactMap
                variant="orbital"
                isInView={inView}
                activeStat={effectiveStat}
                activeHubId={selectedHub?.id ?? null}
                onSelectHub={setSelectedHub}
              />
            </div>

            {/* Vertical Telemetry Connector Stem */}
            <div
              aria-hidden="true"
              className="mx-auto my-2 flex h-7 w-px flex-col items-center justify-between bg-gradient-to-b from-[#1FA19B] to-[#D6A94F]/60"
            >
              <span className="h-2 w-2 rounded-full bg-[#2FD1C8]" />
              <span className="h-2 w-2 rounded-full bg-[#D6A94F]" />
            </div>

            {/* Readable Non-Overlapping Mobile Stat Cards */}
            <div className="space-y-3">
              {associationStats.map((stat, idx) => {
                const statId = stat.id as StatHighlightId;
                const cfg = STAT_VISUAL_CONFIG[statId];
                const Icon = cfg.icon;
                const isHighlighted = effectiveStat === statId;
                const isEstablished = statId === "established";

                return (
                  <motion.div
                    key={stat.id}
                    initial={
                      reducedMotion
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0.9, y: 12 }
                    }
                    animate={inView ? { opacity: 1, y: 0 } : undefined}
                    transition={{
                      duration: 0.45,
                      delay: reducedMotion ? 0 : 0.25 + idx * 0.1,
                      ease: HOME_EASE,
                    }}
                    onClick={() =>
                      setLockedStat((prev) =>
                        prev === statId ? null : statId
                      )
                    }
                    className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                      isHighlighted
                        ? isEstablished
                          ? "border-[#D6A94F] bg-[#162943]"
                          : "border-[#1FA19B] bg-[#132944]"
                        : "border-white/12 bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-[0.15em] ${cfg.accentText}`}
                        >
                          {cfg.tag}
                        </span>
                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <span
                            className={`font-heading text-2xl font-extrabold ${
                              isEstablished ? "text-[#D6A94F]" : "text-white"
                            }`}
                          >
                            <CounterNumber
                              target={stat.value}
                              suffix={stat.suffix}
                              formatAsYear={stat.formatAsYear}
                              startTrigger={inView}
                            />
                          </span>
                          <span className="font-heading text-base font-bold text-slate-100">
                            {stat.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {stat.sublabel}
                        </p>
                      </div>
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${cfg.iconBg}`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Hub Quick-Inspect & Active Satellite Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0B1728] px-5 py-3 sm:px-9">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Key Hubs:
              </span>
              {QUICK_HUB_CHIPS.map((chip) => {
                const hub = TAMIL_NADU_HUBS.find((h) => h.id === chip.id);
                if (!hub) return null;
                const active = selectedHub?.id === hub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onMouseEnter={() => setSelectedHub(hub)}
                    onMouseLeave={() => setSelectedHub(null)}
                    onClick={() => setSelectedHub(active ? null : hub)}
                    className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                      active
                        ? "border-[#D6A94F] bg-[#D6A94F] text-[#101E32]"
                        : "border-white/15 bg-white/5 text-slate-300 hover:border-[#147D78] hover:text-white"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <p className="text-[10px] font-medium text-slate-400">
              {selectedHub
                ? `${selectedHub.name} — ${selectedHub.role}`
                : "Hover any orbiting satellite or map node to pause & inspect."}
            </p>
          </div>

          {/* Bottom Infinite Association Information Marquee Strip */}
          <div className="marquee-group overflow-hidden border-t border-white/10 bg-[#08111E] py-3.5 text-white">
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

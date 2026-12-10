"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import tnMapData from "@/data/tamilNaduMap.json";
import { HOME_EASE } from "@/components/home/HomeMotion";

export type StatHighlightId = "members" | "hostels" | "established";

export interface TamilNaduHub {
  id: string;
  name: string;
  point: [number, number];
  statGroup: StatHighlightId;
  role: string;
  tone: "gold" | "teal";
  isHeadquarters?: boolean;
}

const HUB_METADATA: Record<
  string,
  Pick<TamilNaduHub, "statGroup" | "role" | "tone" | "isHeadquarters">
> = {
  "chennai-hq": {
    statGroup: "established",
    role: "State Office • Reg. No: 404/2020 (Est. 2020)",
    tone: "gold",
    isHeadquarters: true,
  },
  thiruvallur: {
    statGroup: "members",
    role: "Active Founding District • Owner Network",
    tone: "teal",
  },
  kanchipuram: {
    statGroup: "members",
    role: "Active Founding District • Owner Network",
    tone: "teal",
  },
  chengalpattu: {
    statGroup: "members",
    role: "OMR / GST IT Corridor • Member Hubs",
    tone: "teal",
  },
  vellore: {
    statGroup: "hostels",
    role: "Northern Corridor • Hostel & PG Chapter",
    tone: "teal",
  },
  salem: {
    statGroup: "hostels",
    role: "Western Belt • Urban PG & Hostel Presence",
    tone: "teal",
  },
  coimbatore: {
    statGroup: "hostels",
    role: "Western IT & Education Hub • Hostels & PGs",
    tone: "gold",
  },
  trichy: {
    statGroup: "hostels",
    role: "Central Urban Hub • Hostel Representation",
    tone: "teal",
  },
  madurai: {
    statGroup: "hostels",
    role: "Southern IT & Urban Hub • Hostels & PGs",
    tone: "gold",
  },
  tirunelveli: {
    statGroup: "hostels",
    role: "South Tamil Nadu • Regional Presence",
    tone: "teal",
  },
  kanyakumari: {
    statGroup: "hostels",
    role: "Southern Tip • Statewide Reach",
    tone: "teal",
  },
};

export const TAMIL_NADU_HUBS: TamilNaduHub[] = tnMapData.hubs.map((h) => {
  const meta = HUB_METADATA[h.id] ?? {
    statGroup: "hostels",
    role: "Tamil Nadu Association Presence",
    tone: "teal" as const,
  };
  return {
    id: h.id,
    name: h.name,
    point: [h.point[0], h.point[1]],
    ...meta,
  };
});

interface CorridorLink {
  id: string;
  from: string;
  to: string;
  group: StatHighlightId;
  curveOffset: [number, number];
}

const CORRIDOR_LINKS: CorridorLink[] = [
  {
    id: "link-hq-thiruvallur",
    from: "chennai-hq",
    to: "thiruvallur",
    group: "members",
    curveOffset: [-6, -14],
  },
  {
    id: "link-hq-kanchipuram",
    from: "chennai-hq",
    to: "kanchipuram",
    group: "members",
    curveOffset: [-14, -12],
  },
  {
    id: "link-hq-chengalpattu",
    from: "chennai-hq",
    to: "chengalpattu",
    group: "members",
    curveOffset: [10, 6],
  },
  {
    id: "link-hq-vellore",
    from: "chennai-hq",
    to: "vellore",
    group: "hostels",
    curveOffset: [-16, -24],
  },
  {
    id: "link-vellore-salem",
    from: "vellore",
    to: "salem",
    group: "hostels",
    curveOffset: [-22, -6],
  },
  {
    id: "link-salem-coimbatore",
    from: "salem",
    to: "coimbatore",
    group: "hostels",
    curveOffset: [-14, -18],
  },
  {
    id: "link-hq-trichy",
    from: "chennai-hq",
    to: "trichy",
    group: "hostels",
    curveOffset: [22, 10],
  },
  {
    id: "link-trichy-madurai",
    from: "trichy",
    to: "madurai",
    group: "hostels",
    curveOffset: [16, 10],
  },
  {
    id: "link-madurai-tirunelveli",
    from: "madurai",
    to: "tirunelveli",
    group: "hostels",
    curveOffset: [12, 8],
  },
  {
    id: "link-tirunelveli-kanyakumari",
    from: "tirunelveli",
    to: "kanyakumari",
    group: "hostels",
    curveOffset: [6, 6],
  },
];

interface TamilNaduImpactMapProps {
  isInView: boolean;
  activeStat: StatHighlightId | null;
  activeHubId: string | null;
  onSelectHub: (hub: TamilNaduHub | null) => void;
  variant?: "default" | "orbital";
}

export function TamilNaduImpactMap({
  isInView,
  activeStat,
  activeHubId,
  onSelectHub,
  variant = "default",
}: TamilNaduImpactMapProps) {
  const isOrbital = variant === "orbital";
  const reducedMotion = useReducedMotion();

  const hubMap = useMemo(
    () => new Map(TAMIL_NADU_HUBS.map((h) => [h.id, h])),
    []
  );

  const selectedHub = activeHubId ? hubMap.get(activeHubId) ?? null : null;

  const isHubHighlighted = (hub: TamilNaduHub) => {
    if (activeHubId === hub.id) return true;
    if (!activeStat) return hub.isHeadquarters;
    if (activeStat === "established") return Boolean(hub.isHeadquarters);
    if (activeStat === "members") {
      return hub.statGroup === "members" || Boolean(hub.isHeadquarters);
    }
    return true;
  };

  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Background Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full opacity-75"
        style={{
          background:
            "radial-gradient(circle at 55% 42%, rgba(20, 125, 120, 0.24) 0%, rgba(214, 169, 79, 0.08) 38%, transparent 72%)",
        }}
      />

      {/* Geographic Coordinate Header Tag */}
      {!isOrbital && (
        <div className="mb-2 flex w-full items-center justify-between px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-[#D6A94F]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#147D78]" />
            Tamil Nadu Geographic Footprint
          </span>
          <span className="hidden sm:inline">8.1°N–13.5°N • 76.2°E–80.3°E</span>
        </div>
      )}

      {/* Main Interactive SVG Map */}
      <div
        className={`relative w-full ${
          isOrbital
            ? "max-w-[215px] md:max-w-[205px] lg:max-w-[258px] xl:max-w-[292px]"
            : "max-w-[330px] sm:max-w-[390px] lg:max-w-[430px]"
        }`}
      >
        <svg
          viewBox="0 0 440 540"
          className="h-auto w-full overflow-visible drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
          role="img"
          aria-label="Interactive map of Tamil Nadu showing TNHOA registered headquarters in Chennai and statewide presence"
        >
          <defs>
            <linearGradient
              id="tn-outline-grad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#1FA19B" />
              <stop offset="55%" stopColor="#147D78" />
              <stop offset="100%" stopColor="#D6A94F" />
            </linearGradient>

            <linearGradient
              id="tn-fill-grad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#152E4A" stopOpacity="0.96" />
              <stop offset="65%" stopColor="#102238" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#0D1B2E" stopOpacity="0.98" />
            </linearGradient>

            <linearGradient
              id="tn-corridor-grad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#D6A94F" />
              <stop offset="100%" stopColor="#1FA19B" />
            </linearGradient>
          </defs>

          {/* Subtle Latitude/Longitude Reference Lines */}
          <g stroke="#ffffff" strokeOpacity="0.05" strokeWidth="1">
            <line x1="20" y1="110" x2="420" y2="110" strokeDasharray="3 6" />
            <line x1="20" y1="240" x2="420" y2="240" strokeDasharray="3 6" />
            <line x1="20" y1="370" x2="420" y2="370" strokeDasharray="3 6" />
            <line x1="160" y1="16" x2="160" y2="524" strokeDasharray="3 6" />
            <line x1="300" y1="16" x2="300" y2="524" strokeDasharray="3 6" />
          </g>

          {/* Stage 1: Tamil Nadu Interior Fill & Depth */}
          <motion.path
            d={tnMapData.statePath}
            fill="url(#tn-fill-grad)"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={isInView ? { opacity: 1 } : undefined}
            transition={{ duration: 0.9, delay: 0.15, ease: HOME_EASE }}
          />

          {/* Subtle District Boundary Lines */}
          <motion.g
            initial={reducedMotion ? { opacity: 0.2 } : { opacity: 0 }}
            animate={isInView ? { opacity: 0.22 } : undefined}
            transition={{ duration: 1, delay: 0.35, ease: HOME_EASE }}
          >
            {tnMapData.districtPaths.map((dist) => (
              <path
                key={dist.name}
                d={dist.d}
                fill="none"
                stroke="#38B2AC"
                strokeWidth="0.65"
              />
            ))}
          </motion.g>

          {/* Stage 1: Animated Tamil Nadu Geographic Border Draw */}
          <motion.path
            d={tnMapData.statePath}
            fill="none"
            stroke="url(#tn-outline-grad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={
              reducedMotion
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0.3 }
            }
            animate={
              isInView ? { pathLength: 1, opacity: 1 } : undefined
            }
            transition={{ duration: 1.35, ease: HOME_EASE }}
          />

          {/* Stage 2: Curved Network Corridor Connections + Travelling Pulse */}
          {CORRIDOR_LINKS.map((link, idx) => {
            const fromHub = hubMap.get(link.from);
            const toHub = hubMap.get(link.to);
            if (!fromHub || !toHub) return null;

            const [x1, y1] = fromHub.point;
            const [x2, y2] = toHub.point;
            const cx = (x1 + x2) / 2 + link.curveOffset[0];
            const cy = (y1 + y2) / 2 + link.curveOffset[1];
            const pathD = `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
            const isHighlighted =
              activeStat === link.group ||
              activeStat === "hostels" ||
              activeHubId === link.from ||
              activeHubId === link.to;

            return (
              <g key={link.id}>
                <motion.path
                  d={pathD}
                  fill="none"
                  stroke={
                    isHighlighted
                      ? "url(#tn-corridor-grad)"
                      : "rgba(31, 161, 155, 0.36)"
                  }
                  strokeWidth={isHighlighted ? 1.9 : 1.15}
                  initial={
                    reducedMotion
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0 }
                  }
                  animate={
                    isInView
                      ? { pathLength: 1, opacity: isHighlighted ? 0.95 : 0.65 }
                      : undefined
                  }
                  transition={{
                    duration: 0.75,
                    delay: 0.45 + idx * 0.05,
                    ease: HOME_EASE,
                  }}
                />
                {!reducedMotion && isInView && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#D6A94F"
                    strokeWidth={isHighlighted ? 2.1 : 1.3}
                    strokeOpacity={isHighlighted ? 0.95 : 0.45}
                    strokeDasharray="6 26"
                    className="animate-tn-beam"
                    style={{ animationDelay: `${idx * 0.25}s` }}
                  />
                )}
              </g>
            );
          })}

          {/* Stage 2+: Interactive Glowing Location Markers */}
          {TAMIL_NADU_HUBS.map((hub, idx) => {
            const [x, y] = hub.point;
            const highlighted = isHubHighlighted(hub);
            const isSelected = activeHubId === hub.id;
            const dotColor = hub.tone === "gold" ? "#D6A94F" : "#1FA19B";

            return (
              <motion.g
                key={hub.id}
                initial={
                  reducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.4 }
                }
                animate={isInView ? { opacity: 1, scale: 1 } : undefined}
                transition={{
                  duration: 0.4,
                  delay: 0.5 + idx * 0.04,
                  ease: HOME_EASE,
                }}
                onMouseEnter={() => onSelectHub(hub)}
                onMouseLeave={() => onSelectHub(null)}
                onClick={() => onSelectHub(isSelected ? null : hub)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${hub.name}: ${hub.role}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectHub(isSelected ? null : hub);
                  }
                }}
              >
                {/* Invisible touch hit-target */}
                <circle cx={x} cy={y} r={14} fill="transparent" />

                {/* Pulsing Beacon Ring */}
                {(hub.isHeadquarters || highlighted) && !reducedMotion && (
                  <circle
                    cx={x}
                    cy={y}
                    r={hub.isHeadquarters ? 9 : 6.5}
                    fill="none"
                    stroke={dotColor}
                    strokeWidth="1.5"
                    className="animate-tn-beacon"
                    style={{ animationDelay: `${(idx % 4) * 0.45}s` }}
                  />
                )}

                {/* Glow Halo */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 10 : highlighted ? 7.5 : 5}
                  fill={dotColor}
                  fillOpacity={isSelected ? 0.32 : highlighted ? 0.22 : 0.14}
                />

                {/* Marker Core */}
                <circle
                  cx={x}
                  cy={y}
                  r={
                    hub.isHeadquarters
                      ? isSelected
                        ? 6
                        : 5
                      : isSelected
                        ? 5
                        : highlighted
                          ? 4.2
                          : 3.3
                  }
                  fill={dotColor}
                  stroke="#0B1728"
                  strokeWidth="1.6"
                />

                {/* Key Hub Labels (uncluttered) */}
                {(hub.isHeadquarters ||
                  hub.id === "coimbatore" ||
                  hub.id === "madurai" ||
                  isSelected) && (
                  <text
                    x={
                      hub.id === "coimbatore"
                        ? x + 10
                        : hub.isHeadquarters
                          ? x - 10
                          : x + 9
                    }
                    y={y + 3.5}
                    textAnchor={hub.isHeadquarters ? "end" : "start"}
                    className="pointer-events-none select-none fill-slate-100 text-[10px] font-bold tracking-wide"
                    style={{
                      paintOrder: "stroke",
                      stroke: "#0B1728",
                      strokeWidth: "3px",
                      strokeLinejoin: "round",
                    }}
                  >
                    {hub.id === "chennai-hq"
                      ? "Chennai HQ"
                      : hub.name.split(" ")[0]}
                  </text>
                )}
              </motion.g>
            );
          })}
        </svg>

        {/* Interactive Floating Tooltip Overlay */}
        {selectedHub && (
          <div
            role="status"
            className="pointer-events-none absolute right-2 bottom-2 left-2 z-20 rounded-2xl border border-[#D6A94F]/45 bg-[#101E32]/95 px-4 py-3 text-white shadow-xl sm:left-auto sm:max-w-[260px]"
          >
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  selectedHub.tone === "gold" ? "bg-[#D6A94F]" : "bg-[#1FA19B]"
                }`}
              />
              <p className="font-heading text-xs font-extrabold text-white">
                {selectedHub.name}
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-300">
              {selectedHub.role}
            </p>
          </div>
        )}
      </div>

      {/* Interactive Hub Quick-Inspect Chips (Mobile & Keyboard friendly) */}
      {!isOrbital && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {[
            { id: "chennai-hq", label: "Chennai HQ" },
            { id: "chengalpattu", label: "Chengalpattu" },
            { id: "kanchipuram", label: "Kanchipuram" },
            { id: "thiruvallur", label: "Thiruvallur" },
            { id: "coimbatore", label: "Coimbatore" },
            { id: "madurai", label: "Madurai" },
          ].map((chip) => {
            const hub = hubMap.get(chip.id);
            if (!hub) return null;
            const active = activeHubId === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onMouseEnter={() => onSelectHub(hub)}
                onMouseLeave={() => onSelectHub(null)}
                onClick={() => onSelectHub(active ? null : hub)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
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
      )}
    </div>
  );
}

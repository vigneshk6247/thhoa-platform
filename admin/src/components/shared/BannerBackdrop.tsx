import { cn } from "@/lib/utils";

type BannerVariant = "hero" | "page" | "cta" | "article" | "comingSoon" | "band";

interface BannerBackdropProps {
  variant?: BannerVariant;
  className?: string;
}

export function BannerBackdrop({
  variant = "page",
  className,
}: BannerBackdropProps) {
  const showSkyline =
    variant === "page" || variant === "hero" || variant === "article";
  const showCrest = variant !== "band";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1728]",
        className
      )}
    >
      {/* 1. Architectural Diagonal Facet Planes */}
      <div
        className="absolute inset-0 bg-[#101E32]"
        style={{
          clipPath:
            variant === "cta"
              ? "polygon(0 0, 74% 0, 56% 100%, 0 100%)"
              : "polygon(0 0, 66% 0, 48% 100%, 0 100%)",
        }}
      />
      <div
        className="absolute inset-0 bg-[#152842]/75"
        style={{
          clipPath:
            variant === "cta"
              ? "polygon(74% 0, 100% 0, 100% 100%, 56% 100%)"
              : "polygon(66% 0, 100% 0, 100% 100%, 48% 100%)",
        }}
      />

      {/* 2. Subtle Precision Micro-Dot Matrix */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(rgba(214, 169, 79, 0.28) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          maskImage:
            "linear-gradient(115deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.85) 65%, rgba(0,0,0,0.45) 100%)",
          WebkitMaskImage:
            "linear-gradient(115deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.85) 65%, rgba(0,0,0,0.45) 100%)",
        }}
      />

      {/* 3. Subtle Teal Ambient Wash on Upper Right (Restrained, Non-Blob) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(62% 85% at 88% 18%, rgba(20, 125, 120, 0.22) 0%, rgba(20, 125, 120, 0) 70%), radial-gradient(45% 65% at 12% 95%, rgba(214, 169, 79, 0.1) 0%, rgba(214, 169, 79, 0) 70%)",
        }}
      />

      {/* 4. Bespoke Institutional Vector Geometry & Architectural Skyline */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 480"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Crisp Diagonal Gold Seam */}
        <line
          x1={variant === "cta" ? "1065" : "950"}
          y1="0"
          x2={variant === "cta" ? "806" : "691"}
          y2="480"
          stroke="#D6A94F"
          strokeOpacity="0.24"
          strokeWidth="1"
        />
        <line
          x1={variant === "cta" ? "1089" : "974"}
          y1="0"
          x2={variant === "cta" ? "830" : "715"}
          y2="480"
          stroke="#147D78"
          strokeOpacity="0.3"
          strokeWidth="1"
        />

        {/* Institutional Compass / Seal Meridian Arcs */}
        {showCrest && (
          <g transform="translate(1190, 215)">
            <circle
              r="210"
              stroke="#D6A94F"
              strokeOpacity="0.14"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            <circle
              r="160"
              stroke="#147D78"
              strokeOpacity="0.28"
              strokeWidth="1"
            />
            <circle
              r="112"
              stroke="#D6A94F"
              strokeOpacity="0.2"
              strokeWidth="1"
            />
            <circle
              r="58"
              stroke="#FFFFFF"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
            {/* Cardinal Alignment Ticks */}
            <line
              x1="-230"
              y1="0"
              x2="-175"
              y2="0"
              stroke="#D6A94F"
              strokeOpacity="0.32"
              strokeWidth="1"
            />
            <line
              x1="175"
              y1="0"
              x2="230"
              y2="0"
              stroke="#D6A94F"
              strokeOpacity="0.32"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="-230"
              x2="0"
              y2="-175"
              stroke="#147D78"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="175"
              x2="0"
              y2="230"
              stroke="#147D78"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </g>
        )}

        {/* Minimalist Architectural Hostel & IT Corridor Linework */}
        {showSkyline && (
          <g
            stroke="#D6A94F"
            strokeOpacity="0.16"
            strokeWidth="1.1"
            strokeLinejoin="round"
          >
            <path d="M860 480 V360 H920 V480" />
            <path d="M936 480 V310 H1008 V480" />
            <path d="M1022 480 V255 L1066 232 L1110 255 V480" />
            <path d="M1126 480 V290 H1210 V480" />
            <path d="M1226 480 V340 H1295 V480" />
            <path d="M1310 480 V275 H1390 V480" />
            {/* Subtle Floor/Window Datum Lines */}
            <line x1="948" y1="345" x2="996" y2="345" strokeOpacity="0.2" />
            <line x1="948" y1="378" x2="996" y2="378" strokeOpacity="0.2" />
            <line x1="1038" y1="286" x2="1094" y2="286" stroke="#147D78" strokeOpacity="0.38" />
            <line x1="1038" y1="322" x2="1094" y2="322" stroke="#147D78" strokeOpacity="0.38" />
            <line x1="1038" y1="358" x2="1094" y2="358" stroke="#147D78" strokeOpacity="0.38" />
            <line x1="1142" y1="328" x2="1194" y2="328" strokeOpacity="0.2" />
            <line x1="1142" y1="364" x2="1194" y2="364" strokeOpacity="0.2" />
            <line x1="1326" y1="312" x2="1374" y2="312" stroke="#147D78" strokeOpacity="0.35" />
            <line x1="1326" y1="348" x2="1374" y2="348" stroke="#147D78" strokeOpacity="0.35" />
          </g>
        )}

        {/* Precision Left Framing Mark */}
        <path
          d="M28 52 V28 H52"
          stroke="#D6A94F"
          strokeOpacity="0.35"
          strokeWidth="1.25"
        />
      </svg>

      {/* 5. Crisp Bottom Gold-to-Teal Hairline Accent */}
      <div
        className="absolute inset-x-0 bottom-0 h-[2px]"
        style={{
          background:
            "linear-gradient(90deg, rgba(214, 169, 79, 0.7) 0%, rgba(20, 125, 120, 0.6) 45%, rgba(255, 255, 255, 0.08) 100%)",
        }}
      />
    </div>
  );
}

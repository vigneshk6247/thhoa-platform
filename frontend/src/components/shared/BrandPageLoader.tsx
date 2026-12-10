"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { associationConfig } from "@/data/association";
import { HOME_EASE } from "@/components/home/HomeMotion";

const LOADER_TAGLINE =
  "INDIA'S LARGEST ASSOCIATION FOR HOSTEL & PG OWNERS  ✦  ";

const AMBIENT_PARTICLES = [
  { id: "p1", cx: 180, cy: 14, r: 2.6, color: "#D6A94F", delay: 0 },
  { id: "p2", cx: 342, cy: 142, r: 2.1, color: "#2FD1C8", delay: 0.4 },
  { id: "p3", cx: 304, cy: 302, r: 2.4, color: "#F6D588", delay: 0.8 },
  { id: "p4", cx: 68, cy: 312, r: 2.0, color: "#2FD1C8", delay: 1.1 },
  { id: "p5", cx: 22, cy: 156, r: 2.5, color: "#D6A94F", delay: 0.6 },
  { id: "p6", cx: 88, cy: 44, r: 1.9, color: "#F6D588", delay: 1.4 },
];

export function BrandPageLoader() {
  const pathname = usePathname();
  const reducedMotion = Boolean(useReducedMotion());

  const [isVisible, setIsVisible] = useState(true);
  const [animateEnter, setAnimateEnter] = useState(false);

  const reducedMotionRef = useRef(reducedMotion);
  const prevPathnameRef = useRef(pathname);
  const navStartTimeRef = useRef(0);
  const hideTimerRef = useRef<number | null>(null);
  const failsafeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (failsafeTimerRef.current !== null) {
      window.clearTimeout(failsafeTimerRef.current);
      failsafeTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback((delayMs: number) => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setIsVisible(false);
      hideTimerRef.current = null;
    }, delayMs);
  }, []);

  const beginRouteTransition = useCallback(() => {
    clearTimers();
    navStartTimeRef.current = performance.now();
    setAnimateEnter(true);
    setIsVisible(true);
  }, [clearTimers]);

  // 1. Initial website entry loader (runs once on initial page load)
  useEffect(() => {
    navStartTimeRef.current = performance.now();
    const minInitialShow = reducedMotionRef.current ? 240 : 1400;

    const finishInitial = () => {
      const elapsed = performance.now() - navStartTimeRef.current;
      const remaining = Math.max(0, minInitialShow - elapsed);
      scheduleHide(remaining);
    };

    if (document.readyState === "complete") {
      finishInitial();
    } else {
      window.addEventListener("load", finishInitial, { once: true });
      failsafeTimerRef.current = window.setTimeout(
        finishInitial,
        minInitialShow + 900
      );
    }

    return () => {
      window.removeEventListener("load", finishInitial);
      clearTimers();
    };
  }, [clearTimers, scheduleHide]);

  // 2. Trigger loader when clicking internal navigation links or using browser history
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor || !anchor.href) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      let destUrl: URL;
      try {
        destUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (destUrl.origin !== window.location.origin) return;

      // Skip same-page links or hash jumps (#about-association, etc.)
      if (destUrl.pathname === window.location.pathname) return;

      beginRouteTransition();
    };

    const handlePopState = () => {
      beginRouteTransition();
    };

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [beginRouteTransition]);

  // 3. Dismiss loader cleanly when Next.js App Router commits a genuine route change
  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    const minNavShow = reducedMotionRef.current ? 160 : 560;
    const elapsed = performance.now() - navStartTimeRef.current;
    const remaining = Math.max(0, minNavShow - elapsed);
    scheduleHide(remaining);
  }, [pathname, scheduleHide]);

  // 4. Hard safety ceiling so aborted or redirected navigations never trap users
  useEffect(() => {
    if (!isVisible) return;
    const guard = window.setTimeout(() => {
      setIsVisible(false);
    }, 4200);
    return () => window.clearTimeout(guard);
  }, [isVisible]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="tnhoa-circular-brand-loader"
          role="status"
          aria-live="polite"
          aria-label="Loading TNHOA page"
          initial={animateEnter ? { opacity: 0 } : { opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: reducedMotion ? 1 : 1.025,
            transition: {
              duration: reducedMotion ? 0.16 : 0.38,
              ease: HOME_EASE,
            },
          }}
          transition={{ duration: reducedMotion ? 0.12 : 0.22, ease: HOME_EASE }}
          className="pointer-events-auto fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#101F35] px-4 select-none"
        >
          {/* Deep Institutional Navy & Teal Radial Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(20, 125, 120, 0.22) 0%, rgba(16, 31, 53, 0.96) 52%, #091322 100%)",
            }}
          />

          {/* Centered Circular Emblem Stage */}
          <div className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[340px] sm:w-[340px] md:h-[372px] md:w-[372px]">
            {/* Pulsing Golden & Teal Aura Behind Crest */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(214, 169, 79, 0.22) 0%, rgba(20, 125, 120, 0.14) 48%, transparent 74%)",
              }}
              animate={
                reducedMotion
                  ? { opacity: 0.7, scale: 1 }
                  : { opacity: [0.55, 0.95, 0.55], scale: [0.96, 1.05, 0.96] }
              }
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />

            {/* Precision Rotating Rings, Glowing Particles & Curved Circular Tagline */}
            <svg
              viewBox="0 0 360 360"
              aria-hidden="true"
              className="h-full w-full overflow-visible"
            >
              <defs>
                {/* Circular baseline for rotating tagline text */}
                <path
                  id="tnhoa-tagline-orbit"
                  d="M 180,180 m -114,0 a 114,114 0 1,1 228,0 a 114,114 0 1,1 -228,0"
                />
                <linearGradient
                  id="tnhoa-loader-ring-grad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#D6A94F" stopOpacity="1" />
                  <stop offset="50%" stopColor="#2FD1C8" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#D6A94F" stopOpacity="0" />
                </linearGradient>
                <filter
                  id="tnhoa-loader-spark-glow"
                  x="-120%"
                  y="-120%"
                  width="340%"
                  height="340%"
                >
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle Outer Guide Ring */}
              <circle
                cx="180"
                cy="180"
                r="160"
                fill="none"
                stroke="#D6A94F"
                strokeOpacity="0.16"
                strokeWidth="1"
              />

              {/* Rotating Gold & Teal Arc Ring */}
              <motion.g
                style={{
                  transformBox: "view-box",
                  transformOrigin: "180px 180px",
                }}
                animate={reducedMotion ? undefined : { rotate: 360 }}
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                <circle
                  cx="180"
                  cy="180"
                  r="160"
                  fill="none"
                  stroke="url(#tnhoa-loader-ring-grad)"
                  strokeWidth="2.4"
                  strokeDasharray="195 820"
                  strokeLinecap="round"
                />
                <circle
                  cx="180"
                  cy="20"
                  r="3.2"
                  fill="#F6D588"
                  filter="url(#tnhoa-loader-spark-glow)"
                />
              </motion.g>

              {/* Counter-Rotating Dashed Teal Orbit Track + Glowing Particles */}
              <motion.g
                style={{
                  transformBox: "view-box",
                  transformOrigin: "180px 180px",
                }}
                animate={reducedMotion ? undefined : { rotate: -360 }}
                transition={{
                  duration: 16,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                <circle
                  cx="180"
                  cy="180"
                  r="144"
                  fill="none"
                  stroke="#1FA19B"
                  strokeOpacity="0.34"
                  strokeWidth="1"
                  strokeDasharray="3 10"
                />
                {AMBIENT_PARTICLES.map((pt) => (
                  <motion.circle
                    key={pt.id}
                    cx={pt.cx}
                    cy={pt.cy}
                    r={pt.r}
                    fill={pt.color}
                    filter="url(#tnhoa-loader-spark-glow)"
                    animate={
                      reducedMotion
                        ? { opacity: 0.7 }
                        : { opacity: [0.35, 1, 0.35] }
                    }
                    transition={{
                      duration: 2.2,
                      delay: pt.delay,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </motion.g>

              {/* Rotating Curved Circular Tagline */}
              <motion.g
                style={{
                  transformBox: "view-box",
                  transformOrigin: "180px 180px",
                }}
                animate={reducedMotion ? undefined : { rotate: 360 }}
                transition={{
                  duration: 20,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                <text
                  fill="#F2CB77"
                  fontSize="11.2"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  className="font-heading uppercase"
                >
                  <textPath
                    href="#tnhoa-tagline-orbit"
                    startOffset="0%"
                    textLength="698"
                    lengthAdjust="spacing"
                  >
                    {LOADER_TAGLINE}
                  </textPath>
                </text>
              </motion.g>

              {/* Inner Gold Framing Ring Around Logo */}
              <circle
                cx="180"
                cy="180"
                r="82"
                fill="none"
                stroke="#D6A94F"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            </svg>

            {/* Center Sharp Official TNHOA Logo Crest */}
            <div className="absolute top-1/2 left-1/2 z-10 flex h-[112px] w-[112px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white p-2 ring-2 ring-[#D6A94F]/75 shadow-[0_0_40px_rgba(214,169,79,0.28)] sm:h-[136px] sm:w-[136px] md:h-[146px] md:w-[146px]">
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                width={136}
                height={136}
                priority
                className="h-full w-full object-contain"
              />
            </div>
          </div>

          {/* Subtle Brand Footer Identification */}
          {/* <div className="relative z-10 mt-5 flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#D6A94F]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2FD1C8]" />
            <span>
              {associationConfig.shortName} • Est.{" "}
              {associationConfig.establishedYear}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#2FD1C8]" />
          </div> */}
          <p className="sr-only">
            India&apos;s Largest Association for Hostel &amp; PG Owners —{" "}
            {associationConfig.fullName}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

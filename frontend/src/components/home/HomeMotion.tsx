"use client";

import { useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export const HOME_EASE = [0.22, 1, 0.36, 1] as const;

export const HOME_VIEWPORT = {
  once: true,
  amount: "some",
} as const;

function subscribeDesktopWidth(callback: () => void) {
  const mql = window.matchMedia("(min-width: 1024px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getDesktopWidthSnapshot() {
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getServerFalse() {
  return false;
}

export function useIsDesktopWidth() {
  return useSyncExternalStore(
    subscribeDesktopWidth,
    getDesktopWidthSnapshot,
    getServerFalse
  );
}

export type RevealVariant =
  | "fade-up"
  | "fade"
  | "slide-left"
  | "slide-right"
  | "scale-in"
  | "image-reveal";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  immediate?: boolean;
}

export function Reveal({
  children,
  className,
  variant = "fade-up",
  delay = 0,
  duration = 0.5,
  immediate = false,
}: RevealProps) {
  const reducedMotion = useReducedMotion();

  const initialState = reducedMotion
    ? { opacity: 1 }
    : variant === "fade"
      ? { opacity: immediate ? 0 : 0.85 }
      : variant === "slide-left"
        ? { opacity: immediate ? 0 : 0.9, x: -16 }
        : variant === "slide-right"
          ? { opacity: immediate ? 0 : 0.9, x: 16 }
          : variant === "scale-in"
            ? { opacity: immediate ? 0 : 0.92, scale: 0.98, y: 8 }
            : variant === "image-reveal"
              ? { opacity: immediate ? 0 : 0.92, scale: 1.03 }
              : { opacity: immediate ? 0 : 0.9, y: 14 };

  const targetState = reducedMotion
    ? { opacity: 1 }
    : { opacity: 1, x: 0, y: 0, scale: 1 };

  if (immediate) {
    return (
      <motion.div
        initial={initialState}
        animate={targetState}
        transition={{
          duration: reducedMotion ? 0.15 : duration,
          delay: reducedMotion ? 0 : delay,
          ease: HOME_EASE,
        }}
        className={cn(className)}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initialState}
      whileInView={targetState}
      viewport={HOME_VIEWPORT}
      transition={{
        duration: reducedMotion ? 0.15 : duration,
        delay: reducedMotion ? 0 : delay,
        ease: HOME_EASE,
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Reliable upward text reveal for editorial & hero headlines (never clipped invisible).
 */
export function MaskedTextLine({
  children,
  className,
  delay = 0,
  duration = 0.55,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  immediate?: boolean;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ y: immediate ? 22 : 12, opacity: immediate ? 0 : 0.92 }}
      animate={immediate ? { y: 0, opacity: 1 } : undefined}
      whileInView={immediate ? undefined : { y: 0, opacity: 1 }}
      viewport={immediate ? undefined : HOME_VIEWPORT}
      transition={{
        duration,
        delay,
        ease: HOME_EASE,
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Reliable image reveal wrapper (zero clip-path hiding so images never stay blank).
 */
export function ClipReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  direction?: "bottom" | "left" | "right" | "center";
  delay?: number;
  duration?: number;
  className?: string;
}) {
  return <div className={cn("w-full", className)}>{children}</div>;
}

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  delayChildren?: number;
}

export function StaggerGroup({
  children,
  className,
  staggerDelay = 0.05,
  delayChildren = 0.02,
}: StaggerGroupProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={HOME_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reducedMotion ? 0 : staggerDelay,
            delayChildren: reducedMotion ? 0 : delayChildren,
          },
        },
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
  direction?: "up" | "left" | "right";
}

export function StaggerItem({
  children,
  className,
  direction = "up",
}: StaggerItemProps) {
  const reducedMotion = useReducedMotion();

  const hiddenVariant = reducedMotion
    ? { opacity: 1 }
    : direction === "left"
      ? { opacity: 0.9, x: -12 }
      : direction === "right"
        ? { opacity: 0.9, x: 12 }
        : { opacity: 0.9, y: 12 };

  return (
    <motion.div
      variants={{
        hidden: hiddenVariant,
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: {
            duration: reducedMotion ? 0.15 : 0.45,
            ease: HOME_EASE,
          },
        },
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Lightweight parallax container (static wrapper to avoid scroll-frame overhang alongside Lenis).
 */
export function ParallaxLayer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  distance?: number;
}) {
  return <div className={cn(className)}>{children}</div>;
}

/**
 * Lightweight section band entrance without scroll-frame scaling lag.
 */
export function ScrollScaleBand({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Reveal variant="scale-in" duration={0.55} className={className}>
      {children}
    </Reveal>
  );
}

/**
 * Animated architectural hairline divider between sections.
 */
export function ScrollDivider({ dark = false }: { dark?: boolean }) {
  const reducedMotion = useReducedMotion();
  return (
    <div
      aria-hidden="true"
      className={cn("w-full overflow-hidden", dark ? "bg-[#0B1728]" : "bg-transparent")}
    >
      <motion.div
        initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.7, ease: HOME_EASE }}
        className={cn(
          "mx-auto h-px max-w-[1320px] origin-left",
          dark
            ? "bg-gradient-to-r from-[#D6A94F]/55 via-[#147D78]/45 to-transparent"
            : "bg-gradient-to-r from-[#147D78]/40 via-[#D6A94F]/45 to-transparent"
        )}
      />
    </div>
  );
}

/**
 * Lightweight GPU-CSS elevation card wrapper (zero per-frame JS mouse springs).
 */
export function TiltGlowCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  maxTilt?: number;
}) {
  return (
    <div
      className={cn(
        "relative transition-transform duration-300 ease-out hover:-translate-y-1",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Pure CSS GPU image zoom frame with relative positioning for Next/Image fill.
 */
export function InteractiveMediaFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  shiftPx?: number;
  hoverScale?: number;
}) {
  const isAbsolute = Boolean(className?.includes("absolute"));
  return (
    <div
      className={cn(
        "group/media overflow-hidden",
        isAbsolute ? "" : "relative",
        className
      )}
    >
      <div className="relative h-full w-full transition-transform duration-500 ease-out group-hover/media:scale-[1.06]">
        {children}
      </div>
    </div>
  );
}

/**
 * Lightweight interactive button wrapper with subtle GPU hover lift & press feedback.
 */
export function MagneticWrap({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  return (
    <div
      className={cn(
        "inline-block transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98]",
        className
      )}
    >
      {children}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  FileCheck2,
  HandHeart,
  Megaphone,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { associationServices } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { MaskedTextLine, Reveal } from "@/components/home/HomeMotion";
import { cn } from "@/lib/utils";

const serviceIcons: Record<string, LucideIcon> = {
  BadgeCheck,
  HandHeart,
  FileCheck2,
  Building2,
  Megaphone,
  Shield,
};

const SERVICE_IMAGES: Record<string, string> = {
  "membership-services": "/images/og/membership2.png",
  "owner-support-welfare": "/images/og/owner-support-welfare3.png",
  "compliance-legal-guidance": "/images/og/compliance-legal-guidance3.png",
  "government-representation": "/images/govt.jpg",
  "industry-awareness": "/images/og/industry-awareness2.png",
  "collective-protection": "/images/og/collective-protection2.png",
};

const AUTO_SCROLL_PX_PER_SEC = 34;

export function ServicesSection() {
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);

  const offsetRef = useRef(0);
  const velocityRef = useRef(0);
  const isDraggingRef = useRef(false);
  const isHoveringRef = useRef(false);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const dragDistanceRef = useRef(0);

  const slides = [...associationServices, ...associationServices];

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let frameId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const halfWidth = track.scrollWidth / 2;

      if (!isDraggingRef.current && halfWidth > 0) {
        if (Math.abs(velocityRef.current) > 12) {
          offsetRef.current += velocityRef.current * dt;
          velocityRef.current *= Math.pow(0.05, dt);
        } else {
          velocityRef.current = 0;
          if (!reducedMotion && !isHoveringRef.current) {
            offsetRef.current -= AUTO_SCROLL_PX_PER_SEC * dt;
          }
        }

        if (offsetRef.current <= -halfWidth) {
          offsetRef.current += halfWidth;
        } else if (offsetRef.current > 0) {
          offsetRef.current -= halfWidth;
        }

        track.style.transform = `translate3d(${offsetRef.current.toFixed(2)}px, 0, 0)`;
      }

      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow links and other interactive elements to receive normal clicks.
    if (
      (e.target as HTMLElement).closest("a, button, input, textarea, select")
    ) {
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    isDraggingRef.current = true;
    setIsDragging(true);

    velocityRef.current = 0;
    startXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    lastMoveTimeRef.current = performance.now();
    dragDistanceRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const track = trackRef.current;
    if (!track) return;

    const now = performance.now();
    const dx = e.clientX - lastXRef.current;
    const dt = Math.max((now - lastMoveTimeRef.current) / 1000, 0.004);

    dragDistanceRef.current += Math.abs(dx);
    offsetRef.current += dx;

    const halfWidth = track.scrollWidth / 2;
    if (halfWidth > 0) {
      if (offsetRef.current <= -halfWidth) {
        offsetRef.current += halfWidth;
      } else if (offsetRef.current > 0) {
        offsetRef.current -= halfWidth;
      }
    }

    track.style.transform = `translate3d(${offsetRef.current.toFixed(2)}px, 0, 0)`;

    const instantVel = dx / dt;
    velocityRef.current = velocityRef.current * 0.4 + instantVel * 0.6;
    lastXRef.current = e.clientX;
    lastMoveTimeRef.current = now;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    isDraggingRef.current = false;
    setIsDragging(false);
  };

  return (
    <section
      aria-label="TNHOA Member Services"
      className="overflow-x-clip bg-[#FFFFFF] pt-12 pb-10 sm:pt-14 sm:pb-12 lg:pt-16 lg:pb-14"
    >
      {/* A. Centered Top Heading */}
      <Container>
        <div className="mx-auto max-w-5xl text-center">
          <MaskedTextLine>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#737373]">
              What We Do
            </p>
            <h2 className="mt-2 text-2xl font-semibold leading-[1.1] tracking-tight text-[#171717] sm:text-3xl md:text-4xl lg:text-5xl">
              Comprehensive Member Support, Compliance &amp; Protection
            </h2>
          </MaskedTextLine>

          <Reveal variant="fade" delay={0.08}>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-neutral-700 sm:text-sm">
              From licensing guidance and uniform rent benchmarks to collective
              protection against unlawful local pressures.
            </p>
          </Reveal>
        </div>
      </Container>

      {/* B & C. Wide Horizontal Showcase with Curved White Masks & rAF Drag/Inertia */}
      <div
        className={cn(
          "relative mt-8 w-full overflow-hidden select-none sm:mt-10 lg:mt-12",
          isDragging ? "cursor-grabbing" : "cursor-grab",
        )}
        onMouseEnter={() => {
          isHoveringRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveringRef.current = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        {/* Top Curved White Mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[60px] w-full sm:h-[75px]"
        >
          <svg
            viewBox="0 0 1440 100"
            fill="none"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path
              d="M0 0H1440V50C1440 50 1200 100 720 100C240 100 0 50 0 50V0Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        {/* Continuous Horizontal Track */}
        <div
          ref={trackRef}
          className="flex w-max items-stretch gap-4 sm:gap-5 lg:gap-6"
          style={{ willChange: "transform" }}
        >
          {slides.map((service, idx) => {
            const Icon = serviceIcons[service.iconName] ?? Shield;
            const imageSrc = SERVICE_IMAGES[service.id];
            const isDuplicate = idx >= associationServices.length;

            return (
              <div
                key={`${service.id}-${idx}`}
                aria-hidden={isDuplicate}
                className="group relative h-[280px] w-[220px] flex-shrink-0 overflow-hidden bg-neutral-100 sm:h-[320px] sm:w-[260px] lg:h-[360px] lg:w-[290px]"
              >
                {imageSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageSrc}
                    alt={service.title}
                    draggable={false}
                    className="h-full w-full object-cover grayscale-[20%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-center border border-[#E5E5E5] bg-white p-8">
                    <Icon
                      className="h-6 w-6 text-[#171717]"
                      strokeWidth={1.6}
                    />
                    <p className="mt-4 text-lg font-semibold text-[#171717]">
                      {service.title}
                    </p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent transition-opacity duration-300 group-hover:from-black/85 group-hover:via-black/40"
                />

                <div className="absolute inset-x-0 bottom-[92px] z-10 px-5 sm:bottom-[114px] sm:px-6">
                  <div className="pointer-events-none flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.18em] text-white/85">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon
                        className="h-3.5 w-3.5 text-white"
                        strokeWidth={1.75}
                      />
                      <span>{service.number}</span>
                    </span>
                  </div>
                  <p className="pointer-events-none mt-1.5 text-base font-semibold tracking-tight text-white sm:text-lg">
                    {service.title}
                  </p>

                  {service.href && (
                    <div className="mt-2.5 translate-y-1.5 opacity-100 transition-all duration-300 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
                      <Link
                        href={service.href}
                        tabIndex={isDuplicate ? -1 : 0}
                        draggable={false}
                        className="inline-flex items-center gap-1 border-b border-white/60 pb-0.5 text-xs font-medium text-white transition-colors hover:border-white"
                      >
                        <span>Learn more</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Curved White Mask */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[80px] w-full sm:h-[100px]"
        >
          <svg
            viewBox="0 0 1440 100"
            fill="none"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path
              d="M0 100H1440V50C1440 50 1200 0 720 0C240 0 0 50 0 50V100Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      </div>

      {/* E. Centered Supporting Content & Primary Bylaws Link */}
      <Container>
        <Reveal variant="fade-up" delay={0.08}>
          <div className="mx-auto mt-4 max-w-xl text-center sm:mt-6">
            <p className="text-sm leading-relaxed text-[#737373] sm:text-base">
              Structured membership tiers, statutory licensing guidance, and
              collective representation protecting compliant hostel and PG
              owners across Tamil Nadu.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
              <Link
                href="/regulations"
                className="group inline-flex items-center gap-1 text-sm font-medium text-[#171717] underline decoration-[#A3A3A3] underline-offset-4 transition-colors duration-200 hover:decoration-[#171717]"
              >
                <span>Explore Association Bylaws</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

"use client";

import { useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";

const GIANT_WORDS = ["ASSOCIATION", "HOSTEL", "UNITY", "OWNERS"];

export function KineticTaglineBackdrop() {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.08 });
  const reducedMotion = useReducedMotion();

  const isRunning = Boolean(inView && !reducedMotion);
  const playState: "running" | "paused" = isRunning ? "running" : "paused";

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden select-none"
      style={{
        maskImage:
          "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.96) 6%, rgba(0,0,0,0.96) 94%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.96) 6%, rgba(0,0,0,0.96) 94%, transparent 100%)",
      }}
    >
      {/* Layer 1: Monumental Deep Diagonal Anchors (Slow Parallax Depth) */}
      <div className="absolute -inset-x-10 inset-y-0 flex items-center justify-center -rotate-[3deg]">
        <div
          className="animate-marquee flex w-max items-center"
          style={{
            animationPlayState: playState,
            animationDuration: "5000s",
          }}
        >
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="flex shrink-0 items-center gap-14 px-7 sm:gap-20 sm:px-10"
            >
              {GIANT_WORDS.map((word, idx) => (
                <span
                  key={`${dup}-${word}`}
                  className="font-heading text-[5.2rem] font-black uppercase leading-none tracking-[-0.03em] whitespace-nowrap sm:text-[7.5rem] lg:text-[9.8rem]"
                  style={{
                    color: "transparent",
                    WebkitTextStroke:
                      idx % 2 === 0
                        ? "1.15px rgba(214, 169, 79, 0.15)"
                        : "1.15px rgba(47, 209, 200, 0.16)",
                  }}
                >
                  {word}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Layer 2: Multi-Speed Continuous Right-to-Left Rolling Brand Taglines */}
      <div className="relative flex h-full w-full flex-col justify-between py-4 sm:py-6">
        {/* Row 1 (Upper Band): Fast Gold Gradient Sweep + Teal Outline */}
        <div className="overflow-hidden">
          <div
            className="animate-marquee flex w-max"
            style={{
              animationPlayState: playState,
              animationDuration: "100s",
            }}
          >
            {[0, 1].map((dup) => (
              <div
                key={`r1-${dup}`}
                className="flex shrink-0 items-center gap-8 px-4 sm:gap-10 sm:px-5"
              >
                {[0, 1].map((rep) => (
                  <span
                    key={`r1-${dup}-${rep}`}
                    className="inline-flex items-center gap-8 whitespace-nowrap font-heading text-[2rem] font-extrabold uppercase tracking-[0.11em] sm:gap-10 sm:text-5xl lg:text-[3.6rem]"
                  >
                    <span
                      className="kinetic-gold-text"
                      style={{ animationPlayState: playState }}
                    >
                      INDIA&apos;S LARGEST ASSOCIATION FOR HOSTEL &amp; PG
                      OWNERS
                    </span>
                    <span className="text-base text-[#2FD1C8]/50">◆</span>
                    <span
                      style={{
                        color: "transparent",
                        WebkitTextStroke: "1.25px rgba(47, 209, 200, 0.36)",
                      }}
                    >
                      INDIA&apos;S LARGEST ASSOCIATION FOR HOSTEL &amp; PG
                      OWNERS
                    </span>
                    <span className="text-base text-[#D6A94F]/50">◆</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Row 2 (Mid Band): Oversized Parallax Teal Outlines + Highlighted Gold Words */}
        <div className="overflow-hidden">
          <div
            className="animate-marquee flex w-max"
            style={{
              animationPlayState: playState,
              animationDuration: "44s",
            }}
          >
            {[0, 1].map((dup) => (
              <div
                key={`r2-${dup}`}
                className="flex shrink-0 items-center gap-10 px-5 sm:gap-14 sm:px-7"
              >
                {[0, 1].map((rep) => (
                  <span
                    key={`r2-${dup}-${rep}`}
                    className="inline-flex items-center gap-10 whitespace-nowrap font-heading text-[2.45rem] font-black uppercase tracking-[0.09em] sm:gap-14 sm:text-6xl lg:text-[4.55rem]"
                  >
                    <span className="inline-flex items-baseline gap-[0.28em]">
                      <span
                        style={{
                          color: "transparent",
                          WebkitTextStroke: "1.35px rgba(47, 209, 200, 0.38)",
                        }}
                      >
                        INDIA&apos;S LARGEST
                      </span>
                      <span
                        className="kinetic-gold-text"
                        style={{ animationPlayState: playState }}
                      >
                        ASSOCIATION
                      </span>
                      <span
                        style={{
                          color: "transparent",
                          WebkitTextStroke: "1.35px rgba(214, 169, 79, 0.32)",
                        }}
                      >
                        FOR
                      </span>
                      <span className="text-[#2FD1C8]/[0.24]">
                        HOSTEL &amp; PG OWNERS
                      </span>
                    </span>
                    <span className="text-lg text-[#D6A94F]/45">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Row 3 (Lower Band): Slower Grounded Gold Outline + Muted Teal Fill */}
        <div className="overflow-hidden">
          <div
            className="animate-marquee flex w-max"
            style={{
              animationPlayState: playState,
              animationDuration: "56s",
            }}
          >
            {[0, 1].map((dup) => (
              <div
                key={`r3-${dup}`}
                className="flex shrink-0 items-center gap-8 px-4 sm:gap-10 sm:px-5"
              >
                {[0, 1].map((rep) => (
                  <span
                    key={`r3-${dup}-${rep}`}
                    className="inline-flex items-center gap-8 whitespace-nowrap font-heading text-[1.75rem] font-extrabold uppercase tracking-[0.13em] sm:gap-10 sm:text-4xl lg:text-[2.95rem]"
                  >
                    <span
                      style={{
                        color: "transparent",
                        WebkitTextStroke: "1.2px rgba(214, 169, 79, 0.36)",
                      }}
                    >
                      INDIA&apos;S LARGEST ASSOCIATION FOR HOSTEL &amp; PG
                      OWNERS
                    </span>
                    <span className="text-sm text-[#2FD1C8]/45">◆</span>
                    <span className="text-[#2FD1C8]/[0.22]">
                      INDIA&apos;S LARGEST ASSOCIATION FOR HOSTEL &amp; PG
                      OWNERS
                    </span>
                    <span className="text-sm text-[#D6A94F]/45">◆</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Layer 3: Localized Protective Softness ONLY Behind Left Headline Block */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 58% at 24% 48%, rgba(11, 23, 40, 0.56) 0%, rgba(11, 23, 40, 0.14) 68%, transparent 100%)",
        }}
      />
    </div>
  );
}

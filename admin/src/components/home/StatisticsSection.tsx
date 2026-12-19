"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { HOME_EASE } from "@/components/home/HomeMotion";

const VIDUTHII_URL = "https://viduthii.com/";
const VIEWPORT_CONFIG = { once: true, amount: "some" } as const;

export function StatisticsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(sectionRef, { amount: 0.1 });
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reducedMotion) {
      video.pause();
      if (video.readyState >= 1) {
        video.currentTime = 1.5;
      }
      return;
    }

    if (inView) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay may be deferred until user interaction
        });
      }
    } else {
      video.pause();
    }
  }, [inView, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-label="Official Digital Partner — TNHOA and Viduthii"
      className="relative z-20 overflow-hidden border-y border-[#D6A94F]/30 bg-[#0B1728] py-10 sm:py-12 lg:py-14"
    >
      {/* Full-Bleed Handshake Background Video */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <video
          ref={videoRef}
          src="/images/handshake.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full scale-[1.03] object-cover object-center opacity-35 saturate-[0.9] contrast-[1.06]"
        />

        {/* Editorial Dark Navy Veil: Deep navy flanks + clear center handshake window */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(11,23,40,0.96) 0%, rgba(11,23,40,0.84) 26%, rgba(11,23,40,0.45) 50%, rgba(11,23,40,0.84) 74%, rgba(11,23,40,0.96) 100%)",
          }}
        />

        {/* Subtle Top & Bottom Dark Navy Edge Blend */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(11,23,40,0.82) 0%, rgba(11,23,40,0.16) 30%, rgba(11,23,40,0.16) 70%, rgba(11,23,40,0.86) 100%)",
          }}
        />

        {/* Animated Ambient Gold & Teal Radial Shimmer */}
        {!reducedMotion && (
          <motion.div
            className="absolute top-1/2 left-1/2 h-64 w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(214, 169, 79, 0.24) 0%, rgba(47, 209, 200, 0.14) 50%, transparent 74%)",
            }}
            animate={{
              opacity: [0.35, 0.85, 0.35],
              scale: [0.94, 1.08, 0.94],
            }}
            transition={{
              duration: 4.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}
      </div>

      <Container className="relative z-10">
        <div className="flex flex-col items-center justify-between gap-7 md:flex-row md:gap-4 lg:min-h-[148px] lg:gap-8">
          {/* Left Side — TNHOA Official Logo & Animated Identity */}
          <motion.div
          
            initial={
              reducedMotion
                ? { opacity: 1, x: 0, scale: 1 }
                : { opacity: 0, x: -36, scale: 0.92 }
            }
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={VIEWPORT_CONFIG}
            transition={{ duration: 0.65, ease: HOME_EASE }}
            className="flex shrink-0 items-center gap-4 lg:translate-x-16"
          >
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -3.5, 0] }}
              transition={
                reducedMotion
                  ? undefined
                  : { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
              }
              className="relative h-16 w-16 shrink-0 sm:h-20 sm:w-20 lg:h-44 lg:w-44"
            >
              {!reducedMotion && (
                <>
                  <motion.div
                    aria-hidden="true"
                    animate={{
                      opacity: [0.35, 0.75, 0.35],
                      scale: [0.94, 1.06, 0.94],
                    }}
                    transition={{
                      duration: 3.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="absolute -inset-2.5 rounded-full border border-[#D6A94F]/45 bg-[#D6A94F]/5 shadow-[0_0_28px_rgba(214,169,79,0.28)]"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 18,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="absolute -inset-1 rounded-full border border-transparent border-t-[#D6A94F]/80 border-r-[#2FD1C8]/35"
                  />
                </>
              )}
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                fill
                sizes="(max-width: 640px) 64px, (max-width: 1024px) 80px, 176px"
                className="relative z-10 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)]"
                priority
              />
            </motion.div>
          </motion.div>

          {/* Center — Luminous Partnership Connecting Beam Over Live Video */}
          <div
            aria-hidden="true"
            className="relative flex w-full max-w-[220px] shrink-0 items-center justify-center py-1 md:max-w-[260px] lg:max-w-[340px]"
          >
            <motion.div
              className="h-px w-full bg-gradient-to-r from-white/15 via-[#D6A94F] to-[#2FD1C8]/45"
              initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={VIEWPORT_CONFIG}
              transition={{ duration: 0.75, delay: 0.18, ease: HOME_EASE }}
            />

            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1, scale: 1 }
                  : { opacity: 0, scale: 0.75 }
              }
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={VIEWPORT_CONFIG}
              transition={{ duration: 0.5, delay: 0.3, ease: HOME_EASE }}
              className="absolute inline-flex items-center gap-2 rounded-full border border-[#D6A94F]/55 bg-[#101E32]/90 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white shadow-lg backdrop-blur-md"
            >
              <span className="relative flex h-2 w-2">
                {!reducedMotion && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D6A94F] opacity-75" />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D6A94F]" />
              </span>
              <span>Our Official Digital Partner</span>
            </motion.div>
          </div>

          {/* Right Side — Official Viduthii Logo */}
          <motion.a
            href={VIDUTHII_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Viduthii, Official Digital Partner of TNHOA (opens in a new tab)"
            initial={
              reducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: 36 }
            }
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_CONFIG}
            transition={{ duration: 0.65, ease: HOME_EASE }}
            className="group flex shrink-0 items-center justify-center lg:-translate-x-16"
          >
            {/* Matching TNHOA Logo Animation */}
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -3.5, 0] }}
              transition={
                reducedMotion
                  ? undefined
                  : { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
              }
              whileHover={reducedMotion ? undefined : { scale: 1.045 }}
              className="relative flex h-16 w-16 shrink-0 items-center justify-center sm:h-20 sm:w-20 lg:h-34 lg:w-44"
            >
              {/* White Circular Background */}
              <div className="absolute inset-0 rounded-none bg-white shadow-[0_0_28px_rgba(255,255,255,0.22)]" />

              {!reducedMotion && (
                <>
                  {/* Pulsating Gold Circle */}
                  <motion.div
                    aria-hidden="true"
                    animate={{
                      opacity: [0.35, 0.75, 0.35],
                      scale: [0.94, 1.06, 0.94],
                    }}
                    transition={{
                      duration: 3.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="absolute -inset-2.5 rounded-2xl border border-[#D6A94F]/60 bg-[#D6A94F]/5 shadow-[0_0_28px_rgba(214,169,79,0.28)]"
                  />
                </>
              )}

              {/* Viduthii Logo */}
              <div className="relative z-10 h-20 w-[280px] sm:h-24 sm:w-[340px] lg:h-128 lg:w-[420px]">
                <Image
                  src="/images/viduthii-logo1.png"
                  alt="Viduthii Official Logo"
                  fill
                  priority
                  sizes="(max-width: 640px) 280px, (max-width: 1024px) 340px, 420px"
                  className="object-contain"
                />
              </div>
            </motion.div>
          </motion.a>
        </div>
      </Container>
    </section>
  );
}

"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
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
            className="flex shrink-0 items-center gap-4"
          >
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -3.5, 0] }}
              transition={
                reducedMotion
                  ? undefined
                  : { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
              }
              className="relative h-16 w-16 shrink-0 drop-shadow-sm sm:h-20 sm:w-20 lg:h-24 lg:w-24"
            >
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                fill
                sizes="(max-width: 640px) 64px, (max-width: 1024px) 80px, 96px"
                className="object-contain"
                priority
              />
            </motion.div>

            <div className="overflow-hidden text-left">
              <motion.span
                initial={
                  reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.5, delay: 0.14, ease: HOME_EASE }}
                className="block font-heading text-xl font-extrabold tracking-tight text-white sm:text-2xl"
              >
                {associationConfig.shortName}
              </motion.span>
              <motion.span
                initial={
                  reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.5, delay: 0.24, ease: HOME_EASE }}
                className="mt-0.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6A94F]"
              >
                Est. {associationConfig.establishedYear} • Reg.{" "}
                {associationConfig.registrationNumber}
              </motion.span>
            </div>
          </motion.div>

          {/* Center — Luminous Partnership Connecting Beam Over Live Video */}
          <div
            aria-hidden="true"
            className="relative flex w-full max-w-[220px] shrink-0 items-center justify-center py-1 md:max-w-[160px] lg:max-w-[240px]"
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
              <span>Partnership</span>
            </motion.div>
          </div>

          {/* Right Side — Official Viduthii Logo + Animated Messaging + Clickable CTA */}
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
            className="group flex flex-col items-center text-center md:items-end md:text-right lg:flex-row lg:items-center lg:gap-6 lg:text-left"
          >
            {/* Official Viduthii Brand Logo (cropped & zoomed to remove square PNG padding) */}
            <motion.div
              whileHover={reducedMotion ? undefined : { scale: 1.04 }}
              transition={{ duration: 0.25, ease: HOME_EASE }}
              className="flex h-16 w-44 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-[#D6A94F]/35 sm:h-20 sm:w-52 lg:h-20 lg:w-56"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/viduthii-logo1.png"
                alt="Viduthii Official Logo"
                width={240}
                height={240}
                className="h-full w-full scale-[1.32] object-cover object-[50%_46%] transition-transform duration-300 group-hover:scale-[1.38]"
              />
            </motion.div>

            {/* Staggered Kinetic Typography & CTA */}
            <div className="mt-2.5 max-w-sm lg:mt-0">
              <motion.p
                initial={
                  reducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 10, letterSpacing: "0.28em" }
                }
                whileInView={{ opacity: 1, y: 0, letterSpacing: "0.2em" }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.55, delay: 0.14, ease: HOME_EASE }}
                className="text-[10px] font-bold uppercase text-[#2FD1C8] sm:text-[11px]"
              >
                Our Official Digital Partner
              </motion.p>

              <motion.div
                initial={
                  reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.55, delay: 0.22, ease: HOME_EASE }}
                className="mt-1 flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 md:justify-end lg:justify-start"
              >
                <span className="font-heading text-base font-extrabold tracking-tight text-white sm:text-lg">
                  VIDUTHII
                </span>
                <span className="inline-flex items-center rounded-full border border-[#D6A94F]/55 bg-[#D6A94F]/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F6D588]">
                  10,000+ Hostels
                </span>
              </motion.div>

              <motion.p
                initial={
                  reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.55, delay: 0.3, ease: HOME_EASE }}
                className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]"
              >
                Supporting digital transformation and connectivity for hostels
                across Tamil Nadu.
              </motion.p>

              <motion.div
                initial={
                  reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_CONFIG}
                transition={{ duration: 0.55, delay: 0.38, ease: HOME_EASE }}
                className="mt-2.5 inline-flex"
              >
                <span className="relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border border-[#D6A94F]/60 bg-[#D6A94F] px-4 py-1.5 text-xs font-bold text-[#101E32] shadow-md transition-all duration-300 group-hover:border-white group-hover:bg-white sm:text-sm">
                  {!reducedMotion && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-24deg] bg-gradient-to-r from-transparent via-[#D6A94F]/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[360%]"
                    />
                  )}
                  <span className="relative z-10">Explore</span>
                  <motion.span
                    className="relative z-10 inline-flex"
                    animate={reducedMotion ? undefined : { x: [0, 3, 0] }}
                    transition={
                      reducedMotion
                        ? undefined
                        : {
                            duration: 2.2,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }
                    }
                  >
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </motion.span>
                </span>
              </motion.div>
            </div>
          </motion.a>
        </div>
      </Container>
    </section>
  );
}

"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { BECOME_A_MEMBER_HREF } from "@/data/navigation";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";
import {
  HOME_EASE,
  MagneticWrap,
  MaskedTextLine,
  Reveal,
} from "@/components/home/HomeMotion";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(sectionRef, { amount: 0.05 });
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Enforce silent playback
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;

    if (reducedMotion) {
      video.pause();
      return;
    }

    if (inView) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay may be deferred by browser policy until interaction
        });
      }
    } else {
      video.pause();
    }
  }, [inView, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[540px] items-center overflow-hidden bg-[#0B1728] py-16 text-white sm:min-h-[600px] sm:py-20 lg:min-h-[640px] lg:py-24"
    >
      {/* Responsive Silent Looping Background Video */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1728]"
      >
        <video
          ref={videoRef}
          src="/images/banner-bg.mp4"
          autoPlay={!reducedMotion}
          loop
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          onLoadedMetadata={(e) => {
            e.currentTarget.muted = true;
            e.currentTarget.volume = 0;
          }}
          className="h-full w-full object-cover object-center opacity-75 sm:opacity-80 lg:opacity-95"
        />
        {/* Readability Gradient Scrims (Balanced Center Contrast + Smooth Edges) */}
        <div className="absolute inset-0 bg-[#0B1728]/50" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1728]/65 via-[#0B1728]/45 to-[#0B1728]" />
      </div>

      <Container className="relative z-10">
        <div className="mx-auto max-w-3xl text-center">
          {/* Centered Editorial Hero Content with Masked Line Reveals */}
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              <MaskedTextLine immediate delay={0.08} duration={0.55}>
                <span className="block">A Stronger Voice for Every</span>
              </MaskedTextLine>
              <MaskedTextLine immediate delay={0.16} duration={0.6}>
                <span className="relative mt-1 inline-block text-[#D6A94F]">
                  <span>Hostel &amp; PG Owner.</span>
                  <motion.span
                    aria-hidden="true"
                    initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: 0.65,
                      delay: 0.4,
                      ease: HOME_EASE,
                    }}
                    className="absolute inset-x-0 -bottom-1 h-[3px] origin-center rounded-full bg-gradient-to-r from-[#D6A94F] via-[#f2d085] to-[#147D78]"
                  />
                </span>
              </MaskedTextLine>
            </h1>

            <Reveal immediate delay={0.22} duration={0.5}>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                {associationConfig.heroSubheadline} Legally registered to protect
                owners&apos; rights, champion statutory compliance, and represent
                hostel operators across Tamil Nadu.
              </p>
            </Reveal>

            <Reveal immediate variant="scale-in" delay={0.28} duration={0.45}>
              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                <MagneticWrap>
                  <Button
                    asChild
                    variant="gold"
                    size="lg"
                    className="group relative overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-[#D6A94F]/25"
                  >
                    <Link href={BECOME_A_MEMBER_HREF}>
                      <span>Become a Member</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </MagneticWrap>
                <MagneticWrap>
                  <Button
                    asChild
                    variant="outlineLight"
                    size="lg"
                    className="transition-all duration-300 hover:border-[#D6A94F]/60 hover:bg-white/15"
                  >
                    <Link href="#about-association">
                      <span>Explore Association</span>
                    </Link>
                  </Button>
                </MagneticWrap>
              </div>
            </Reveal>

            <Reveal immediate delay={0.34} duration={0.5}>
              <div className="mt-10 border-t border-white/15 pt-6">
                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-slate-300 sm:text-sm">
                  <span className="inline-flex items-center gap-2 text-white">
                    <MapPin className="h-4 w-4 text-[#D6A94F]" />
                    <span>Active across:</span>
                  </span>
                  {associationConfig.activeDistricts.map((district) => (
                    <span
                      key={district}
                      className="inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#147D78]" />
                      <span>{district}</span>
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}

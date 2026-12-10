"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Award,
  CheckCircle2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { BECOME_A_MEMBER_HREF } from "@/data/navigation";
import { Container } from "@/components/shared/Container";
import { SafeImage } from "@/components/shared/SafeImage";
import { KineticTaglineBackdrop } from "@/components/home/KineticTaglineBackdrop";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  HOME_EASE,
  InteractiveMediaFrame,
  MagneticWrap,
  MaskedTextLine,
  Reveal,
} from "@/components/home/HomeMotion";

export function HeroSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-[#0B1728] pt-10 pb-16 text-white sm:pt-12 sm:pb-18 lg:pt-14 lg:pb-20">
      {/* Layered Kinetic Brand Tagline Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(62% 85% at 88% 18%, rgba(20, 125, 120, 0.2) 0%, rgba(20, 125, 120, 0) 70%), radial-gradient(45% 65% at 12% 95%, rgba(214, 169, 79, 0.09) 0%, rgba(214, 169, 79, 0) 70%)",
          }}
        />
        <KineticTaglineBackdrop />
        <div className="bg-institutional-grid absolute inset-0 z-[3] opacity-25" />
        <div className="absolute inset-x-0 bottom-0 z-[3] h-20 bg-gradient-to-t from-[#0B1728] to-transparent" />
      </div>

      <Container className="relative z-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Content with Masked Line Reveals */}
          <div className="lg:col-span-6 xl:col-span-6">
            {/* <Reveal immediate delay={0.04} duration={0.45}>
              <div className="mb-5 flex flex-wrap items-center gap-2.5">
                <Badge variant="goldSolid" className="px-3.5 py-1 shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Est. {associationConfig.establishedYear}</span>
                </Badge>
                <Badge variant="lightOutline" className="px-3.5 py-1">
                  Reg. No: {associationConfig.registrationNumber} (TN Societies
                  Act, 1975)
                </Badge>
              </div>
            </Reveal> */}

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
                    className="absolute inset-x-0 -bottom-1 h-[3px] origin-left rounded-full bg-gradient-to-r from-[#D6A94F] via-[#f2d085] to-[#147D78]"
                  />
                </span>
              </MaskedTextLine>
            </h1>

            <Reveal immediate delay={0.22} duration={0.5}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                {associationConfig.heroSubheadline} Legally registered to protect
                owners&apos; rights, champion statutory compliance, and represent
                hostel operators across Tamil Nadu.
              </p>
            </Reveal>

            <Reveal immediate variant="scale-in" delay={0.28} duration={0.45}>
              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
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
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-slate-300 sm:text-sm">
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

          {/* Right Overlapping Architectural Photo Composition */}
          <div className="relative lg:col-span-6 xl:col-span-6">
            <div className="relative mx-auto max-w-[580px] lg:ml-auto">
              {/* Decorative Gold Architectural Corner Frames */}
              <div
                className="pointer-events-none absolute -top-4 -right-4 hidden h-32 w-32 rounded-tr-3xl border-t-2 border-r-2 border-[#D6A94F]/65 sm:block"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-4 -left-4 hidden h-28 w-28 rounded-bl-3xl border-b-2 border-l-2 border-[#147D78]/65 sm:block"
                aria-hidden="true"              />

              {/* Primary Showcase Card */}
              <Reveal immediate variant="image-reveal" delay={0.12}>
                <div className="group relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/20 bg-[#182C45] shadow-2xl shadow-black/40 transition-colors duration-300 hover:border-[#D6A94F]/50">
                  <InteractiveMediaFrame className="!absolute inset-0">
                    <SafeImage
                      src="/images/tn-3.png"
                      alt="Tamil Nadu IT Hostel and PG Owners Welfare Association community gathering"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 560px"
                      className="object-cover"
                    />
                  </InteractiveMediaFrame>
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101E32]/90 via-[#101E32]/20 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="pointer-events-none absolute right-5 bottom-5 left-5 flex items-end justify-between gap-4 transition-transform duration-300 ease-out group-hover:-translate-y-1">
                    <div>
                      <span className="inline-block rounded-full bg-[#147D78] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                        Statewide Welfare Body
                      </span>
                      <p className="mt-2 font-heading text-base font-bold text-white sm:text-lg">
                        United Representation Across IT Corridors
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>

              {/* Floating Milestone Card & Secondary Frame */}
              {/* <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-0 sm:block">
                <div className="relative sm:absolute sm:-bottom-4 sm:-left-6 sm:w-64">
                  <Reveal
                    immediate
                    variant="scale-in"
                    delay={0.3}
                    duration={0.5}
                  >
                    <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#182C45] p-4 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#D6A94F]/60">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D6A94F] text-[#101E32]">
                          <Award className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#D6A94F]">
                            Key Milestone
                          </p>
                          <p className="mt-0.5 text-sm font-bold leading-snug text-white">
                            Single Window System for Hostel Licenses
                          </p>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                </div> */}

                <div className="hidden sm:block sm:absolute sm:-right-4 sm:-bottom-3 sm:h-32 sm:w-44">
                  <Reveal
                    immediate
                    variant="image-reveal"
                    delay={0.36}
                    duration={0.5}
                    className="relative h-full w-full"
                  >
                    <InteractiveMediaFrame className="!absolute inset-0 rounded-2xl border-2 border-white/25 shadow-xl transition-colors duration-300 hover:border-[#D6A94F]/70">
                      <SafeImage
                        src="/images/tem1.png"
                        alt="TNHOA Hostel & PG Architectural Standards"
                        fill
                        sizes="180px"
                        className="object-cover"
                      />
                    </InteractiveMediaFrame>
                  </Reveal>
                </div>
              </div>
            </div>
          </div>
        {/* </div> */}

        {/* Scroll Indicator */}
        <Reveal
          immediate
          delay={0.45}
          className="mt-8 hidden justify-center lg:flex"
        >
          <a
            href="#about-association"
            className="group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#182C45]/90 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-200 transition-colors hover:border-[#D6A94F]/50 hover:text-white"
          >
            <span>Scroll to Explore</span>
            <motion.span
              animate={reducedMotion ? undefined : { y: [0, 3, 0] }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="text-[#D6A94F]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </motion.span>
          </a>
        </Reveal>
      </Container>
    </section>
  );
}

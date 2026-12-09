"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Award, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { associationConfig } from "@/data/association";
import { BECOME_A_MEMBER_HREF } from "@/data/navigation";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#0B1728] pt-12 pb-20 text-white sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
      <BannerBackdrop variant="hero" />

      <Container className="relative z-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Content */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 xl:col-span-6"
          >
            <div className="mb-6 flex flex-wrap items-center gap-2.5">
              <Badge variant="goldSolid" className="px-3.5 py-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Est. {associationConfig.establishedYear}</span>
              </Badge>
              <Badge variant="lightOutline" className="px-3.5 py-1">
                Reg. No: {associationConfig.registrationNumber} (TN Societies Act, 1975)
              </Badge>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              A Stronger Voice for Every{" "}
              <span className="text-[#D6A94F]">Hostel &amp; PG Owner.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {associationConfig.heroSubheadline} Legally registered to protect
              owners&apos; rights, champion statutory compliance, and represent
              hostel operators across Tamil Nadu.
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Button asChild variant="gold" size="lg" className="group">
                <Link href={BECOME_A_MEMBER_HREF}>
                  <span>Become a Member</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild variant="outlineLight" size="lg">
                <Link href="#about-association">
                  <span>Explore Association</span>
                </Link>
              </Button>
            </div>

            <div className="mt-10 border-t border-white/10 pt-6">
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
          </motion.div>

          {/* Right Asymmetric Real-Photo Composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: 0.75,
              delay: 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative lg:col-span-6 xl:col-span-6"
          >
            <div className="relative mx-auto max-w-[580px] lg:ml-auto">
              {/* Decorative Gold Architectural Corner Frame */}
              <div
                className="pointer-events-none absolute -top-4 -right-4 hidden h-32 w-32 rounded-tr-3xl border-t-2 border-r-2 border-[#D6A94F]/55 sm:block"
                aria-hidden="true"
              />

              {/* Primary Hero Photo */}
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/15 bg-[#182C45] shadow-2xl">
                <SafeImage
                  src="/images/tn-3.png"
                  alt="Tamil Nadu IT Hostel and PG Owners Welfare Association community gathering"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#101E32]/85 via-[#101E32]/15 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between gap-4">
                  <div>
                    <span className="inline-block rounded-full bg-[#147D78] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                      Statewide Welfare Body
                    </span>
                    <p className="mt-2 font-heading text-base font-bold text-white sm:text-lg">
                      United Representation Across IT Corridors
                    </p>
                  </div>
                </div>
              </div>

              {/* Floating Inset Meeting Photo + Milestone Callout */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-0 sm:block">
                <div className="relative sm:absolute sm:-bottom-8 sm:-left-8 sm:w-64 overflow-hidden rounded-2xl border border-white/20 bg-[#182C45] p-4 shadow-xl backdrop-blur-md">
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

                <div className="hidden overflow-hidden rounded-2xl border-2 border-white/20 shadow-xl sm:block sm:absolute sm:-right-5 sm:-bottom-6 sm:h-32 sm:w-44">
                  <SafeImage
                    src="/images/post4.jpeg"
                    alt="TNHOA Annual General Body Meeting"
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { formatPhoneHref } from "@/lib/utils";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function ComingSoonExperience() {
  return (
    <section className="relative flex min-h-[calc(100vh-7rem)] items-center overflow-hidden bg-[#0B1728] py-16 text-white sm:py-24">
      <BannerBackdrop variant="comingSoon" />

      <Container className="relative z-10">
        <div className="mx-auto max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-3xl border border-white/15 bg-[#182C45]/85 p-8 shadow-2xl backdrop-blur-md sm:p-12 lg:p-14"
          >
            {/* Header Branding Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-1.5 shadow-md">
                  <Image
                    src={associationConfig.logo.src}
                    alt={associationConfig.logo.alt}
                    width={52}
                    height={52}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <span className="block font-heading text-base font-extrabold text-white">
                    {associationConfig.shortName} Member Portal
                  </span>
                  <span className="block text-xs text-slate-300">
                    {associationConfig.fullName}
                  </span>
                </div>
              </div>

              <Badge variant="goldSolid" className="px-4 py-1.5 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Coming Soon</span>
              </Badge>
            </div>

            {/* Main Hero Copy */}
            <div className="mt-8 grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
                  Digital Onboarding Upgrade
                </p>
                <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
                  Something Better Is Coming.
                </h1>
                <p className="mt-5 text-base leading-relaxed text-slate-200 sm:text-lg">
                  We are preparing a better digital membership experience for
                  Tamil Nadu&apos;s IT Hostel and PG owners. Our membership
                  portal will be available soon.
                </p>

                <div className="mt-8 flex flex-col gap-3.5 sm:flex-row">
                  <Button asChild variant="gold" size="lg">
                    <Link href="/contact">
                      <Phone className="h-4 w-4" />
                      <span>Contact Association</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outlineLight" size="lg">
                    <Link href="/">
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back to Home</span>
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Abstract Community-Themed Visual Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-2xl border border-white/15 bg-[#101E32]/90 p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#147D78] text-white">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-heading text-sm font-bold text-white">
                        What the Portal Will Support
                      </p>
                      <p className="text-xs text-slate-400">
                        Built for Ordinary &amp; Elite Members
                      </p>
                    </div>
                  </div>

                  <ul className="mt-5 space-y-3 text-xs text-slate-200 sm:text-sm">
                    {[
                      "Streamlined Ordinary & Elite member onboarding",
                      "Multi-branch hostel & PG disclosures by zone",
                      "Verified association circular & meeting alerts",
                      "Direct coordination with Office Bearers",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
                    <div className="flex items-center gap-2 font-semibold text-[#D6A94F]">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Need Immediate Membership Assistance?</span>
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      <a
                        href={formatPhoneHref(associationConfig.contact.phone)}
                        className="flex items-center gap-2 text-white hover:text-[#D6A94F]"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{associationConfig.contact.phone}</span>
                      </a>
                      <a
                        href={`mailto:${associationConfig.contact.email}`}
                        className="flex items-center gap-2 break-all text-slate-200 hover:text-[#D6A94F]"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{associationConfig.contact.email}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}

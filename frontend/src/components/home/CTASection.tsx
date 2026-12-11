import Link from "next/link";
import { ArrowRight, PhoneCall } from "lucide-react";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { HandshakeBackdrop } from "@/components/home/HandshakeBackdrop";
import { Button } from "@/components/ui/button";
import {
  MagneticWrap,
  MaskedTextLine,
  Reveal,
  ScrollScaleBand,
} from "@/components/home/HomeMotion";

export function CTASection() {
  return (
    <section className="bg-white py-10 sm:py-14">
      <Container>
        <ScrollScaleBand>
          <div className="relative overflow-hidden rounded-3xl border border-[#D6A94F]/30 bg-[#0B1728] px-6 py-10 text-white shadow-2xl sm:px-12 sm:py-12 lg:px-16">
            <BannerBackdrop variant="cta" />
            <HandshakeBackdrop />

            <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <Reveal variant="fade-up" delay={0.04}>
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
                    <span
                      className="h-px w-6 bg-[#D6A94F]"
                      aria-hidden="true"
                    />
                    Join the Collective Voice
                  </span>
                </Reveal>
                <MaskedTextLine delay={0.1}>
                  <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                    Together, We Build a Stronger Hostel Community.
                  </h2>
                </MaskedTextLine>
                <Reveal delay={0.16}>
                  <p className="mt-4 text-base leading-relaxed text-slate-300">
                    Stand united with 1,600+ hostel and PG owners across Tamil
                    Nadu for compliance clarity, safety standards, and
                    collective welfare.
                  </p>
                </Reveal>
              </div>

              <Reveal
                variant="slide-right"
                delay={0.18}
                className="flex flex-col gap-3.5 sm:flex-row lg:shrink-0"
              >
                <MagneticWrap>
                  <Button
                    asChild
                    variant="gold"
                    size="lg"
                    className="group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#D6A94F]/25 active:scale-[0.98]"
                  >
                    <Link href="/membership/register">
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
                    className="transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D6A94F]/55 hover:bg-white/15 active:scale-[0.98]"
                  >
                    <Link href="/contact">
                      <PhoneCall className="h-4 w-4" />
                      <span>{associationConfig.contact.phone}</span>
                    </Link>
                  </Button>
                </MagneticWrap>
              </Reveal>
            </div>
          </div>
        </ScrollScaleBand>
      </Container>
    </section>
  );
}

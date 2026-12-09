import Link from "next/link";
import { ArrowRight, PhoneCall } from "lucide-react";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <Container>
        <div className="relative overflow-hidden rounded-3xl border border-[#D6A94F]/25 bg-[#0B1728] px-6 py-14 text-white shadow-2xl sm:px-12 sm:py-16 lg:px-16">
          <BannerBackdrop variant="cta" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
                <span className="h-px w-6 bg-[#D6A94F]" aria-hidden="true" />
                Join the Collective Voice
              </span>
              <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                Together, We Build a Stronger Hostel Community.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-300">
                Stand united with 2,000+ hostel and PG owners across Tamil Nadu
                for compliance clarity, safety standards, and collective
                welfare.
              </p>
            </div>

            <div className="flex flex-col gap-3.5 sm:flex-row lg:shrink-0">
              <Button asChild variant="gold" size="lg" className="group">
                <Link href="/membership/register">
                  <span>Become a Member</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild variant="outlineLight" size="lg">
                <Link href="/contact">
                  <PhoneCall className="h-4 w-4" />
                  <span>{associationConfig.contact.phone}</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

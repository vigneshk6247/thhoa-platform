import Link from "next/link";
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
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

const serviceIcons: Record<string, LucideIcon> = {
  BadgeCheck,
  HandHeart,
  FileCheck2,
  Building2,
  Megaphone,
  Shield,
};

export function ServicesSection() {
  return (
    <section className="bg-[#F4F2ED] py-20 sm:py-24">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="What We Do"
            title="Comprehensive Member Support, Compliance & Protection"
            description="From licensing guidance and uniform rent benchmarks to collective protection against unlawful local pressures."
          />
          <Link
            href="/regulations"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#147D78] transition-colors hover:text-[#101E32]"
          >
            <span>Explore Association Bylaws</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {associationServices.map((service, idx) => {
            const Icon = serviceIcons[service.iconName] ?? Shield;
            return (
              <AnimatedSection key={service.id} delay={idx * 0.05}>
                <article className="group flex h-full flex-col justify-between rounded-3xl border border-[#E5E7EB] bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#147D78]/40 hover:shadow-xl hover:shadow-[#101E32]/5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101E32] text-[#D6A94F] transition-colors group-hover:bg-[#147D78] group-hover:text-white">
                        <Icon className="h-6 w-6" />
                      </span>
                      <span className="font-heading text-2xl font-extrabold text-[#E5E7EB] transition-colors group-hover:text-[#D6A94F]">
                        {service.number}
                      </span>
                    </div>

                    <h3 className="mt-6 font-heading text-xl font-bold text-[#101E32]">
                      {service.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#687586]">
                      {service.description}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs font-medium text-[#172B43]">
                      {service.highlights.map((point) => (
                        <li key={point} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#147D78]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {service.href && (
                    <div className="mt-6 pt-2">
                      <Link
                        href={service.href}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#147D78] transition-colors group-hover:text-[#101E32]"
                      >
                        <span>Learn more</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  )}
                </article>
              </AnimatedSection>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

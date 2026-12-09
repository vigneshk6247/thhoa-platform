import {
  Eye,
  HeartHandshake,
  Landmark,
  Scale,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { associationConfig, missionValues } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

const iconMap: Record<string, LucideIcon> = {
  Users,
  HeartHandshake,
  Scale,
  ShieldCheck,
  Eye,
  Landmark,
};

export function MissionSection() {
  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-24">
      <div
        className="pointer-events-none absolute inset-0 bg-paper-grid opacity-60"
        aria-hidden="true"
      />
      <Container className="relative z-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Sticky Editorial Intro */}
          <AnimatedSection className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <SectionHeading
                eyebrow="Mission & Core Values"
                title="Principles That Unite & Protect Every Member"
                description={associationConfig.missionSummary}
              />

              <div className="mt-8 rounded-2xl border-l-4 border-[#D6A94F] bg-[#F4F2ED] p-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147D78]">
                  Our Vision
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#172B43]">
                  {associationConfig.vision}
                </p>
              </div>
            </div>
          </AnimatedSection>

          {/* Right Horizontal Architectural Editorial Rows */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] bg-white">
              {missionValues.map((item, idx) => {
                const Icon = iconMap[item.iconName] ?? ShieldCheck;
                return (
                  <AnimatedSection key={item.id} delay={idx * 0.04}>
                    <div className="group grid gap-4 py-6 px-4 sm:grid-cols-12 sm:items-center sm:gap-6 sm:px-6 transition-colors hover:bg-[#F4F2ED]/60">
                      <div className="flex items-center gap-4 sm:col-span-5">
                        <span className="font-heading text-xs font-extrabold tracking-widest text-[#D6A94F]">
                          0{idx + 1}
                        </span>
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F] transition-colors group-hover:bg-[#147D78] group-hover:text-white">
                          <Icon className="h-5 w-5" />
                        </span>
                        <h3 className="font-heading text-lg font-bold text-[#101E32]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-sm leading-relaxed text-[#687586] sm:col-span-7">
                        {item.summary}
                      </p>
                    </div>
                  </AnimatedSection>
                );
              })}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

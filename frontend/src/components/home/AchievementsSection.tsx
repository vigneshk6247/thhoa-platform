import { Award } from "lucide-react";
import { achievements } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { Badge } from "@/components/ui/badge";

export function AchievementsSection() {
  return (
    <section
      id="achievements"
      className="relative overflow-hidden bg-[#0B1728] py-20 text-white sm:py-24"
    >
      <BannerBackdrop variant="band" />
      <Container className="relative z-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Key Milestones"
            title="Institutional Growth & Policy Advocacy"
            description="Milestones achieved through organized leadership, legal registration, and sustained dialogue with the Government of Tamil Nadu."
            theme="dark"
          />
          <div className="inline-flex items-center gap-2.5 self-start rounded-full border border-[#D6A94F]/35 bg-[#D6A94F]/10 px-4 py-2 text-xs font-semibold text-[#D6A94F] lg:self-auto">
            <Award className="h-4 w-4" />
            <span>Single Window System Implemented</span>
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {achievements.map((item, idx) => {
            const isLandmark = item.id === "single-window-system";
            return (
              <AnimatedSection key={item.id} delay={idx * 0.06}>
                <div
                  className={`relative flex h-full flex-col justify-between rounded-2xl border p-6 transition-all duration-300 ${
                    isLandmark
                      ? "border-[#D6A94F]/60 bg-[#182C45] shadow-xl shadow-black/20"
                      : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-xs font-extrabold uppercase tracking-[0.16em] text-[#D6A94F]">
                        {item.period}
                      </span>
                      {item.highlight && (
                        <Badge
                          variant={isLandmark ? "goldSolid" : "lightOutline"}
                          className="text-[11px]"
                        >
                          {item.highlight}
                        </Badge>
                      )}
                    </div>
                    <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-white">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-3 pt-4 border-t border-white/10">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#147D78]" />
                    <span className="text-xs font-medium text-slate-400">
                      Milestone 0{idx + 1}
                    </span>
                  </div>
                </div>
              </AnimatedSection>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

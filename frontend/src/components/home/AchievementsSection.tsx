import { Award } from "lucide-react";
import { achievements } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Badge } from "@/components/ui/badge";
import {
  MaskedTextLine,
  Reveal,
  ScrollDivider,
  StaggerGroup,
  StaggerItem,
  TiltGlowCard,
} from "@/components/home/HomeMotion";

export function AchievementsSection() {
  return (
    <section
      id="achievements"
      className="relative overflow-hidden bg-[#0B1728] py-14 text-white sm:py-16"
    >
      <BannerBackdrop variant="band" />
      <Container className="relative z-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <MaskedTextLine>
            <SectionHeading
              eyebrow="Key Milestones"
              title="Institutional Growth & Policy Advocacy"
              description="Milestones achieved through organized leadership, legal registration, and sustained dialogue with the Government of Tamil Nadu."
              theme="dark"
            />
          </MaskedTextLine>
          <Reveal variant="slide-right" delay={0.1}>
            <div className="inline-flex items-center gap-2.5 self-start rounded-full border border-[#D6A94F]/35 bg-[#D6A94F]/10 px-4 py-2 text-xs font-semibold text-[#D6A94F] backdrop-blur-sm lg:self-auto">
              <Award className="h-4 w-4" />
              <span>Single Window System Implemented</span>
            </div>
          </Reveal>
        </div>

        <StaggerGroup
          staggerDelay={0.07}
          className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-4"
        >
          {achievements.map((item, idx) => {
            const isLandmark = item.id === "single-window-system";
            return (
              <StaggerItem key={item.id}>
                <TiltGlowCard
                  maxTilt={3.2}
                  glowColor={
                    isLandmark
                      ? "rgba(214, 169, 79, 0.22)"
                      : "rgba(20, 125, 120, 0.2)"
                  }
                  className="h-full rounded-2xl"
                >
                  <div
                    className={`group relative flex h-full flex-col justify-between rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1.5 ${
                      isLandmark
                        ? "border-[#D6A94F]/60 bg-[#182C45] shadow-xl shadow-black/25 hover:border-[#D6A94F]"
                        : "border-white/10 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08] hover:shadow-xl hover:shadow-black/20"
                    }`}
                  >
                    <div>
                      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                        <span className="break-words font-heading text-xs font-extrabold uppercase leading-5 tracking-[0.12em] text-[#D6A94F] sm:tracking-[0.16em]">
                          {item.period}
                        </span>
                        {item.highlight && (
                          <Badge
                            variant={isLandmark ? "goldSolid" : "lightOutline"}
                            className="shrink-0 whitespace-nowrap text-[10px] sm:text-[11px]"
                          >
                            {item.highlight}
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-white transition-colors duration-200 group-hover:text-[#D6A94F]">
                        {item.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-slate-300">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#147D78] transition-transform duration-300 group-hover:scale-125" />
                      <span className="text-xs font-medium text-slate-400">
                        Milestone 0{idx + 1}
                      </span>
                    </div>
                  </div>
                </TiltGlowCard>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        <div className="mt-10">
          <ScrollDivider dark />
        </div>
      </Container>
    </section>
  );
}

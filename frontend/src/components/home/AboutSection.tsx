import { CheckCircle2, FileCheck } from "lucide-react";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import { CTAButton } from "@/components/shared/CTAButton";
import {
  ClipReveal,
  InteractiveMediaFrame,
  MagneticWrap,
  MaskedTextLine,
  ParallaxLayer,
  Reveal,
  ScrollDivider,
  StaggerGroup,
  StaggerItem,
} from "@/components/home/HomeMotion";

export function AboutSection() {
  return (
    <section
      id="about-association"
      className="bg-[#F4F2ED] py-12 sm:py-16"
    >
      <Container>
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Asymmetric Image Composition with Clip-Path & Multi-Speed Parallax */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto w-full max-w-[560px]">
              <div className="grid min-w-0 grid-cols-[minmax(0,1.85fr)_minmax(92px,1fr)] gap-2.5 sm:grid-cols-12 sm:gap-4">
                <ParallaxLayer distance={20} className="min-w-0 sm:col-span-8">
                  <ClipReveal direction="bottom" duration={0.85}>
                    <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xl">
                      <InteractiveMediaFrame className="!absolute inset-0">
                        <SafeImage
                          src="/images/Seetharaman.png"
                          alt="TNHOA members and community leadership meeting"
                          fill
                          sizes="(max-width: 1024px) 70vw, 380px"
                          className="object-cover"
                        />
                      </InteractiveMediaFrame>
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101E32]/75 via-transparent to-transparent opacity-0 transition-opacity duration-400 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <div className="pointer-events-none absolute right-4 bottom-4 left-4 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        <span className="inline-block rounded-full bg-[#147D78] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                          TNHOA Community
                        </span>
                        <p className="mt-1 font-heading text-sm font-bold text-white">
                          Unified Association Leadership
                        </p>
                      </div>
                    </div>
                  </ClipReveal>
                </ParallaxLayer>

                <ParallaxLayer
                  distance={-18}
                  className="flex min-w-0 flex-col justify-between gap-2.5 pt-2 sm:col-span-4 sm:gap-4 sm:pt-3"
                >
                  <Reveal variant="scale-in" delay={0.12}>
                    <div className="min-w-0 rounded-xl border border-[#101E32]/10 bg-[#101E32] p-2.5 text-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:rounded-2xl sm:p-4">
                      <FileCheck className="h-5 w-5 text-[#D6A94F] sm:h-6 sm:w-6" />
                      <p className="mt-2 break-words text-[9px] font-bold uppercase tracking-wide text-[#D6A94F] sm:mt-3 sm:text-xs sm:tracking-wider">
                        Registered Body
                      </p>
                      <p className="mt-1 break-words text-xs font-bold leading-snug sm:text-sm">
                        Act of 1975
                      </p>
                      <p className="mt-1 break-words text-[10px] leading-tight text-slate-300 sm:text-xs">
                        Reg No: {associationConfig.registrationNumber}
                      </p>
                    </div>
                  </Reveal>

                  <ClipReveal direction="left" delay={0.18} duration={0.85}>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-md">
                      <InteractiveMediaFrame className="!absolute inset-0">
                        <SafeImage
                          src="/images/og/about-association.png"
                          alt="TNHOA Executive Committee deliberation"
                          fill
                          sizes="(max-width: 1024px) 35vw, 200px"
                          className="object-cover"
                        />
                      </InteractiveMediaFrame>
                    </div>
                  </ClipReveal>
                </ParallaxLayer>
              </div>
            </div>
          </div>

          {/* Editorial Story */}
          <div className="lg:col-span-6">
            <MaskedTextLine>
              <SectionHeading
                eyebrow="About the Association"
                title="One Association. One Community. One Strong Voice."
              />
            </MaskedTextLine>

            <Reveal delay={0.1}>
              <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#687586] sm:mt-6 sm:space-y-4 sm:text-base">
                {associationConfig.overviewParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.14} className="mt-7">
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all duration-300 hover:border-[#147D78]/35 hover:shadow-md">
                <p className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
                  Six Founding Members (2020)
                </p>
                <StaggerGroup
                  staggerDelay={0.04}
                  className="mt-3 grid grid-cols-1 gap-x-3 gap-y-2 min-[360px]:grid-cols-2 sm:grid-cols-3"
                >
                  {associationConfig.foundingMembers.map((member) => (
                    <StaggerItem key={member}>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#172B43]">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#147D78]" />
                        <span>{member}</span>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:flex sm:flex-wrap sm:items-center">
                <MagneticWrap>
                  <CTAButton
                    href="/about"
                    variant="default"
                    size="lg"
                    className="w-full justify-center hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] sm:w-auto"
                  >
                    Read Full Story
                  </CTAButton>
                </MagneticWrap>
                <MagneticWrap className="w-full sm:w-auto">
                  <CTAButton
                    href="/committee"
                    variant="outline"
                    size="lg"
                    className="h-12 w-full whitespace-nowrap px-4 hover:-translate-y-0.5 active:scale-[0.98] sm:w-auto sm:px-7"
                  >
                    Meet Leadership
                  </CTAButton>
                </MagneticWrap>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>

      <div className="mt-10 sm:mt-12">
        <ScrollDivider />
      </div>
    </section>
  );
}

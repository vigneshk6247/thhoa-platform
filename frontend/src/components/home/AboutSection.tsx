import { ArrowRight, CheckCircle2, FileCheck } from "lucide-react";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SafeImage } from "@/components/shared/SafeImage";
import { CTAButton } from "@/components/shared/CTAButton";

export function AboutSection() {
  return (
    <section
      id="about-association"
      className="py-16 sm:py-24 bg-[#F4F2ED]"
    >
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Asymmetric Image Composition */}
          <AnimatedSection className="lg:col-span-6">
            <div className="relative mx-auto max-w-[560px]">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-8">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-lg">
                    <SafeImage
                      src="/images/post3.jpeg"
                      alt="TNHOA members and community leadership meeting"
                      fill
                      sizes="(max-width: 1024px) 70vw, 380px"
                      className="object-cover transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                </div>
                <div className="col-span-4 flex flex-col justify-between gap-4 pt-8">
                  <div className="rounded-2xl border border-[#101E32]/10 bg-[#101E32] p-4 text-white shadow-md">
                    <FileCheck className="h-6 w-6 text-[#D6A94F]" />
                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#D6A94F]">
                      Registered Body
                    </p>
                    <p className="mt-1 text-sm font-bold leading-snug">
                      Act of 1975
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Reg No: {associationConfig.registrationNumber}
                    </p>
                  </div>

                  <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-md">
                    <SafeImage
                      src="/images/post1.jpeg"
                      alt="TNHOA Executive Committee deliberation"
                      fill
                      sizes="(max-width: 1024px) 35vw, 200px"
                      className="object-cover transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                </div>
              </div>
            </div>
          </AnimatedSection>

          {/* Editorial Story */}
          <AnimatedSection delay={0.1} className="lg:col-span-6">
            <SectionHeading
              eyebrow="About the Association"
              title="One Association. One Community. One Strong Voice."
            />

            <div className="mt-6 space-y-4 text-base leading-relaxed text-[#687586]">
              {associationConfig.overviewParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-7 rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
                Six Founding Members (2020)
              </p>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                {associationConfig.foundingMembers.map((member) => (
                  <div
                    key={member}
                    className="flex items-center gap-2 text-sm font-semibold text-[#172B43]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#147D78]" />
                    <span>{member}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <CTAButton href="/about" variant="default" size="lg">
                Read Full Story
              </CTAButton>
              <CTAButton
                href="/committee"
                variant="outline"
                size="lg"
                showArrow={false}
              >
                <span>Meet Leadership</span>
                <ArrowRight className="h-4 w-4" />
              </CTAButton>
            </div>
          </AnimatedSection>
        </div>
      </Container>
    </section>
  );
}

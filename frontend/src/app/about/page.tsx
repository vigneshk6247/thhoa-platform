import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Landmark,
  MapPin,
  Target,
  Users,
} from "lucide-react";
import {
  achievements,
  associationConfig,
  associationStats,
} from "@/data/association";
import { BECOME_A_MEMBER_HREF } from "@/data/navigation";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about the Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA), founded in 2020 and registered under the TN Societies Registration Act, 1975 (Reg. No: 404/2020).",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About the Association"
        title="Uniting IT Hostel & PG Owners Across Tamil Nadu"
        description="Registered under the Tamil Nadu Societies Registration Act, 1975 (Reg. No: 404/2020), TNHOA protects owners' interests and champions safe, compliant hostel operations."
        breadcrumbs={[{ label: "About Us" }]}
        badge="Est. 2020"
      />

      {/* Introduction & History */}
      <section className="bg-[#F4F2ED] py-16 sm:py-24">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <AnimatedSection className="lg:col-span-6">
              <div className="grid min-w-0 grid-cols-[minmax(0,1.75fr)_minmax(92px,1fr)] gap-2.5 sm:grid-cols-12 sm:gap-4">
                <div className="relative aspect-[4/5] min-w-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-lg sm:col-span-7 sm:rounded-3xl">
                  <SafeImage
                    src="/images/about1.png"
                    alt="TNHOA community leadership gathering"
                    fill
                    sizes="(max-width: 1024px) 60vw, 350px"
                    className="object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-2.5 sm:col-span-5 sm:gap-4">
                  <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-md">
                    <SafeImage
                      src="/images/about2.png"
                      alt="TNHOA workshop and safety training"
                      fill
                      sizes="(max-width: 1024px) 40vw, 240px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between rounded-xl bg-[#101E32] p-2.5 text-white shadow-md sm:rounded-2xl sm:p-5">
                    <Landmark className="h-5 w-5 text-[#D6A94F] sm:h-6 sm:w-6" />
                    <div className="mt-2 sm:mt-4">
                      <p className="text-[9px] font-bold uppercase tracking-wide text-[#D6A94F] sm:text-xs sm:tracking-wider">
                        Legal Status
                      </p>
                      <p className="mt-1 break-words text-[10px] font-bold leading-snug sm:text-sm">
                        {associationConfig.registrationAct}
                      </p>
                      <p className="mt-1 break-words text-[9px] leading-tight text-slate-300 sm:text-xs">
                        Registration No: {associationConfig.registrationNumber}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </AnimatedSection>

            <AnimatedSection delay={0.1} className="lg:col-span-6">
              <SectionHeading
                eyebrow="History & Establishment"
                title="Why Six Founding Members Came Together in 2020"
              />
              <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#687586] sm:mt-6 sm:space-y-4 sm:text-base">
                <p>
                  {associationConfig.fullName} was established to support and
                  represent hostel and PG owners catering to IT professionals
                  and working communities across Tamil Nadu.
                </p>
                {associationConfig.overviewParagraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#E5E7EB] pt-5 sm:mt-8 sm:gap-4 sm:pt-6">
                {associationStats.map((stat) => (
                  <div key={stat.id}>
                    <p className="break-words font-heading text-lg font-extrabold text-[#101E32] sm:text-3xl">
                      {stat.formatAsYear
                        ? stat.value
                        : `${stat.value.toLocaleString("en-IN")}${stat.suffix ?? ""}`}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#147D78]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </AnimatedSection>
          </div>
        </Container>
      </section>

      {/* Founding Members */}
      <section className="bg-white py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Founders"
            title="Six Founding Members"
            description="Recognising the need for collective strength early, six founding members united in 2020 to establish TNHOA."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {associationConfig.foundingMembers.map((name, idx) => (
              <div
                key={name}
                className="flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/60 p-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#101E32] font-heading text-sm font-extrabold text-[#D6A94F]">
                  0{idx + 1}
                </span>
                <div>
                  <h3 className="font-heading text-base font-bold text-[#101E32]">
                    {name}
                  </h3>
                  <p className="text-xs font-medium text-[#147D78]">
                    Founding Member (Est. 2020)
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Link
              href="/committee"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#147D78] hover:text-[#101E32]"
            >
              <span>View Full Executive Committee Portraits</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </section>

      {/* Vision, Mission & Objectives */}
      <section className="bg-[#F4F2ED] py-16 sm:py-24">
        <Container>
          <div className="grid gap-8 lg:grid-cols-12">
            <AnimatedSection className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl bg-[#101E32] p-8 text-white shadow-xl">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D6A94F] text-[#101E32]">
                  <Compass className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-heading text-2xl font-extrabold">
                  Our Vision
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {associationConfig.vision}
                </p>
              </div>

              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#147D78]/10 text-[#147D78]">
                  <Target className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-heading text-2xl font-extrabold text-[#101E32]">
                  Our Mission
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#687586]">
                  {associationConfig.missionSummary}
                </p>
              </div>
            </AnimatedSection>

            <AnimatedSection delay={0.08} className="lg:col-span-7">
              <div className="h-full rounded-3xl border border-[#E5E7EB] bg-white p-8 sm:p-10">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#147D78]">
                  Association Objectives
                </span>
                <h2 className="mt-2 font-heading text-2xl font-extrabold text-[#101E32] sm:text-3xl">
                  Core Mandates Guiding Our Collective Action
                </h2>

                <ul className="mt-7 space-y-4">
                  {associationConfig.objectives.map((objective, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-4 rounded-2xl bg-[#F4F2ED]/60 p-4"
                    >
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147D78]" />
                      <p className="text-sm leading-relaxed text-[#172B43]">
                        {objective}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </AnimatedSection>
          </div>
        </Container>
      </section>

      {/* Achievements Timeline */}
      <section id="achievements" className="bg-white py-16 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Milestones"
            title="Association Achievements"
            description="Key milestones from our 2020 establishment to statewide policy advocacy."
          />

          <div className="mt-12 space-y-6 border-l-2 border-[#147D78]/30 pl-6 sm:pl-8">
            {achievements.map((item) => (
              <div
                key={item.id}
                className="relative rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-6 sm:p-7"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-8 -left-[33px] sm:-left-[41px] flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#147D78]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#147D78]">
                    <Award className="h-4 w-4 text-[#D6A94F]" />
                    {item.period}
                  </span>
                  {item.highlight && (
                    <Badge variant="gold">{item.highlight}</Badge>
                  )}
                </div>
                <h3 className="mt-2 font-heading text-xl font-bold text-[#101E32]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#687586]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Statewide Representation */}
      <section className="relative overflow-hidden bg-[#0B1728] py-16 text-white sm:py-20">
        <BannerBackdrop variant="band" />
        <Container className="relative z-10">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <SectionHeading
                eyebrow="Statewide Presence"
                title="Active Across Major IT Corridors & Growing Statewide"
                description="TNHOA actively coordinates local chapters across Chennai, Kanchipuram, Chengalpattu, and Thiruvallur districts, while expanding representation across Tamil Nadu."
                theme="dark"
              />
              <div className="mt-7 flex flex-wrap gap-3">
                {associationConfig.activeDistricts.map((district) => (
                  <div
                    key={district}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <MapPin className="h-4 w-4 text-[#D6A94F]" />
                    <span>{district}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button asChild variant="gold" size="lg">
                  <Link href={BECOME_A_MEMBER_HREF}>
                    <span>Become a Member</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outlineLight" size="lg">
                  <Link href="/regulations">
                    <Users className="h-4 w-4" />
                    <span>View Rules &amp; Bylaws</span>
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-white/15 bg-[#182C45]">
                <SafeImage
                  src="/images/og/statewide-presence.png"
                  alt="Statewide TNHOA meeting participants"
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <CTASection />
    </>
  );
}

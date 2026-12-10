import Link from "next/link";
import { ArrowRight, Check, Crown, Info, ShieldCheck } from "lucide-react";
import {
  membershipFeeVerificationNotice,
  membershipTiers,
} from "@/data/membership";
import { BECOME_A_MEMBER_HREF } from "@/data/navigation";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import {
  MagneticWrap,
  MaskedTextLine,
  Reveal,
  StaggerGroup,
  StaggerItem,
  TiltGlowCard,
} from "@/components/home/HomeMotion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function MembershipSection() {
  return (
    <section className="bg-white py-14 sm:py-16">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <MaskedTextLine>
            <SectionHeading
              eyebrow="Membership Categories"
              title="Choose the Membership Built for Your Hostel Operations"
              description="Both categories provide access to association guidance, local body assistance, and collective representation across Tamil Nadu."
            />
          </MaskedTextLine>
          <Reveal variant="slide-right" delay={0.08}>
            <MagneticWrap>
              <Button
                asChild
                variant="outline"
                size="default"
                className="group transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <Link href="/membership">
                  <span>Compare Benefits &amp; FAQs</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>
          </Reveal>
        </div>

        <StaggerGroup staggerDelay={0.1} className="mt-9 grid gap-6 lg:grid-cols-2">
          {membershipTiers.map((tier) => {
            const isElite = tier.id === "elite";
            return (
              <StaggerItem key={tier.id}>
                <TiltGlowCard
                  maxTilt={2.8}
                  glowColor={
                    isElite
                      ? "rgba(214, 169, 79, 0.2)"
                      : "rgba(20, 125, 120, 0.14)"
                  }
                  className="h-full rounded-3xl"
                >
                  <div
                    className={`group relative flex h-full flex-col justify-between rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-1.5 sm:p-8 ${
                      isElite
                        ? "border-[#D6A94F]/70 bg-[#101E32] text-white shadow-2xl shadow-[#101E32]/15 hover:border-[#D6A94F] hover:shadow-[#D6A94F]/20"
                        : "border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#172B43] hover:border-[#147D78]/40 hover:bg-white hover:shadow-2xl hover:shadow-[#101E32]/8"
                    }`}
                  >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-2.5">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            isElite
                              ? "bg-[#D6A94F] text-[#101E32]"
                              : "bg-[#101E32] text-white"
                          }`}
                        >
                          {isElite ? (
                            <Crown className="h-5 w-5" />
                          ) : (
                            <ShieldCheck className="h-5 w-5" />
                          )}
                        </span>
                        <div>
                          <h3
                            className={`font-heading text-2xl font-extrabold ${
                              isElite ? "text-white" : "text-[#101E32]"
                            }`}
                          >
                            {tier.name}
                          </h3>
                          <p
                            className={`text-xs font-medium ${
                              isElite ? "text-slate-300" : "text-[#687586]"
                            }`}
                          >
                            {tier.subtitle}
                          </p>
                        </div>
                      </div>
                      {tier.badge && (
                        <Badge variant={isElite ? "goldSolid" : "teal"}>
                          {tier.badge}
                        </Badge>
                      )}
                    </div>

                    <div
                      className={`mt-7 flex flex-wrap items-baseline gap-2 border-y py-5 ${
                        isElite ? "border-white/10" : "border-[#E5E7EB]"
                      }`}
                    >
                      <span
                        className={`font-heading text-4xl font-extrabold sm:text-5xl ${
                          isElite ? "text-[#D6A94F]" : "text-[#101E32]"
                        }`}
                      >
                        {tier.fee}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          isElite ? "text-slate-300" : "text-[#687586]"
                        }`}
                      >
                        {tier.feePeriod}
                      </span>
                      <span
                        className={`ml-auto text-xs font-semibold ${
                          isElite ? "text-[#D6A94F]" : "text-[#147D78]"
                        }`}
                      >
                        {tier.validity}
                      </span>
                    </div>

                    <p
                      className={`mt-5 text-sm leading-relaxed ${
                        isElite ? "text-slate-300" : "text-[#687586]"
                      }`}
                    >
                      {tier.description}
                    </p>

                    <div className="mt-6">
                      <p
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isElite ? "text-[#D6A94F]" : "text-[#147D78]"
                        }`}
                      >
                        Key Benefits
                      </p>
                      <ul className="mt-3 space-y-2.5 text-sm">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isElite ? "text-[#D6A94F]" : "text-[#147D78]"
                              }`}
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className={`mt-6 rounded-2xl p-4 text-xs leading-relaxed ${
                        isElite
                          ? "bg-white/5 text-slate-300"
                          : "bg-white text-[#687586] border border-[#E5E7EB]"
                      }`}
                    >
                      <strong
                        className={isElite ? "text-white" : "text-[#101E32]"}
                      >
                        Eligibility:
                      </strong>{" "}
                      {tier.eligibility}
                    </div>
                  </div>

                  <div className="mt-8">
                    <MagneticWrap className="w-full" strength={4}>
                      <Button
                        asChild
                        variant={isElite ? "gold" : "default"}
                        size="lg"
                        className="group w-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
                      >
                        <Link href={BECOME_A_MEMBER_HREF}>
                          <span>Become a Member</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </Link>
                      </Button>
                    </MagneticWrap>
                  </div>
                </div>
                </TiltGlowCard>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        <Reveal delay={0.12}>
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/80 px-5 py-4 text-xs text-[#687586]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p>{membershipFeeVerificationNotice}</p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

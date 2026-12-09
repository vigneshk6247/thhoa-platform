import Link from "next/link";
import { ArrowRight, Check, Crown, Info, ShieldCheck } from "lucide-react";
import {
  membershipFeeVerificationNotice,
  membershipTiers,
} from "@/data/membership";
import { BECOME_A_MEMBER_HREF } from "@/data/navigation";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function MembershipSection() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Membership Categories"
            title="Choose the Membership Built for Your Hostel Operations"
            description="Both categories provide access to association guidance, local body assistance, and collective representation across Tamil Nadu."
          />
          <Button asChild variant="outline" size="default">
            <Link href="/membership">
              <span>Compare Benefits &amp; FAQs</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          {membershipTiers.map((tier, idx) => {
            const isElite = tier.id === "elite";
            return (
              <AnimatedSection key={tier.id} delay={idx * 0.08}>
                <div
                  className={`relative flex h-full flex-col justify-between rounded-3xl border p-8 sm:p-10 transition-all ${
                    isElite
                      ? "border-[#D6A94F]/70 bg-[#101E32] text-white shadow-2xl shadow-[#101E32]/15"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#172B43]"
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
                    <Button
                      asChild
                      variant={isElite ? "gold" : "default"}
                      size="lg"
                      className="w-full"
                    >
                      <Link href={BECOME_A_MEMBER_HREF}>
                        <span>Become a Member</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </AnimatedSection>
            );
          })}
        </div>

        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/80 px-5 py-4 text-xs text-[#687586]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
          <p>{membershipFeeVerificationNotice}</p>
        </div>
      </Container>
    </section>
  );
}

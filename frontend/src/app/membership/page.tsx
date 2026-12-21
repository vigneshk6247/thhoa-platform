import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Crown, Info, ShieldCheck } from "lucide-react";
import { MembershipAuthPortal } from "@/components/membership/MembershipAuthPortal";
import { tnhoaService } from "@/services/api";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "Membership",
  description:
    "Explore TNHOA membership plans, benefits, and the registration process for hostel and PG owners in Tamil Nadu.",
  alternates: { canonical: "/membership" },
};


export default async function MembershipPage() {
  const {
    tiers: membershipTiers,
    comparison: membershipComparison,
    faqs: membershipFaqs,
    feeNotice: membershipFeeVerificationNotice,
  } = await tnhoaService.getMembershipData();
  return (
    <>
      <PageHero
        eyebrow="Membership Portal & Benefits"
        title="Join Tamil Nadu's Unified Hostel & PG Owners Welfare Body"
        description="Sign in to your existing member dashboard or start a new 4-step hostel owner registration with TNHOA."
        breadcrumbs={[{ label: "Membership" }]}
        badge="Member Portal"
      />

      <MembershipAuthPortal />

      {/* Introduction */}
      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <SectionHeading
                eyebrow="Why Join TNHOA"
                title="Collective Strength, Statutory Guidance & Industry Fairness"
                description="Being part of a registered statewide association gives hostel and PG owners institutional backing, clarity during inspections, and a direct channel to regulatory updates."
              />

              <ul className="mt-7 space-y-3 text-sm text-[#172B43]">
                {[
                  "Support in local body issues, inspections, and civic approvals",
                  "Assistance with Single Window System hostel licensing & documentation",
                  "Uniform industry discussions on rent benchmarks, Electricity Charges, and holidays",
                  "Mandatory compliance guidance on CCTV, biometrics, name boards & registers",
                  "Protection and representation for legally compliant hostel operators",
                ].map((point, index) => (
                  <li key={`${index}-${point}`} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#147D78]/15 text-[#147D78]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <Button asChild variant="gold" size="lg">
                  <Link href="/membership/register">
                    <span>Become a Member</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/regulations">
                    <span>Read Rules &amp; Bylaws</span>
                  </Link>
                </Button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-md">
                  <SafeImage
                    src="/images/gallery2.png"
                    alt="Safe Hostel and PG association meeting"
                    fill
                    sizes="(max-width: 1024px) 50vw, 280px"
                    className="object-cover"
                  />
                </div>
                <div className="relative mt-8 aspect-[3/4] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-md">
                  <SafeImage
                    src="/images/membership.png"
                    alt="Trusted PG Owners Association members"
                    fill
                    sizes="(max-width: 1024px) 50vw, 280px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Membership Cards */}
      <section className="bg-white py-16 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Published Categories"
            title="Ordinary & Elite Membership Tiers"
            description="Choose annual branch coverage or lifetime priority association support."
            align="center"
          />

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {membershipTiers.map((tier) => {
              const isElite = tier.id === "elite";
              return (
                <div
                  key={tier.id}
                  className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 sm:rounded-3xl sm:p-10 ${
                    isElite
                      ? "border-[#D6A94F]/70 bg-[#101E32] text-white shadow-2xl"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#172B43]"
                  }`}
                >
                  <div>
                    <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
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
                        <div className="min-w-0">
                          <h3
                            className={`break-words font-heading text-xl font-extrabold sm:text-2xl ${
                              isElite ? "text-white" : "text-[#101E32]"
                            }`}
                          >
                            {tier.name}
                          </h3>
                          <p
                            className={`text-xs ${
                              isElite ? "text-slate-300" : "text-[#687586]"
                            }`}
                          >
                            {tier.subtitle}
                          </p>
                        </div>
                      </div>
                      {tier.badge && (
                        <span className="w-fit max-w-full justify-self-start sm:justify-self-end"><Badge
                          variant={isElite ? "goldSolid" : "teal"}
                          className="max-w-full whitespace-normal text-center text-[10px] leading-4 sm:text-xs"
                        >
                          {tier.badge}
                        </Badge></span>
                      )}
                    </div>

                    <div
                      className={`mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 gap-y-1 border-y py-5 ${
                        isElite ? "border-white/10" : "border-[#E5E7EB]"
                      }`}
                    >
                      <span
                        className={`col-start-1 row-start-1 font-heading text-4xl font-extrabold sm:text-5xl ${
                          isElite ? "text-[#D6A94F]" : "text-[#101E32]"
                        }`}
                      >
                        {tier.fee}
                      </span>
                      <span
                        className={`col-start-1 row-start-2 text-xs font-semibold sm:text-sm ${
                          isElite ? "text-slate-300" : "text-[#687586]"
                        }`}
                      >
                        {tier.feePeriod}
                      </span>
                    </div>

                    <p
                      className={`mt-5 text-sm leading-relaxed ${
                        isElite ? "text-slate-300" : "text-[#687586]"
                      }`}
                    >
                      {tier.description}
                    </p>

                    <ul className="mt-6 space-y-2.5 text-sm">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isElite ? "text-[#D6A94F]" : "text-[#147D78]"
                            }`}
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>

                    <div
                      className={`mt-6 rounded-2xl p-4 text-xs space-y-1.5 ${
                        isElite
                          ? "bg-white/5 text-slate-300"
                          : "bg-white text-[#687586] border border-[#E5E7EB]"
                      }`}
                    >
                      {tier.notes.map((note) => (
                        <p key={note}>• {note}</p>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8">
                    <Button
                      asChild
                      variant={isElite ? "gold" : "default"}
                      size="lg"
                      className="w-full"
                    >
                      <Link
                        href={
                          isElite
                            ? "/membership/register?plan=lifetime"
                            : "/membership/register?plan=annual"
                        }
                      >
                        <span>
                          {isElite
                            ? "Register Lifetime Membership"
                            : "Register Annual Membership"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#D6A94F]/40 bg-[#D6A94F]/10 px-5 py-4 text-xs font-medium text-[#172B43]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#936c1f]" />
            <p>{membershipFeeVerificationNotice}</p>
          </div>
        </Container>
      </section>

      {/* Comparison Table */}
      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Side-by-Side Comparison"
            title="Compare Membership Options"
            align="center"
          />

          <div className="mt-10 overflow-x-auto rounded-3xl border border-[#E5E7EB] bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#101E32] text-white">
                  <th className="px-6 py-4 font-heading font-bold">
                    Membership Aspect
                  </th>
                  <th className="px-6 py-4 font-heading font-bold">
                    Ordinary Membership
                  </th>
                  <th className="px-6 py-4 font-heading font-bold text-[#D6A94F]">
                    Elite Membership
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {membershipComparison.map((row) => (
                  <tr
                    key={row.feature}
                    className="transition-colors hover:bg-[#F4F2ED]/50"
                  >
                    <td className="px-6 py-4 font-semibold text-[#101E32]">
                      {row.feature}
                    </td>
                    <td className="px-6 py-4 text-[#687586]">{row.ordinary}</td>
                    <td className="px-6 py-4 font-medium text-[#172B43]">
                      {row.elite}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      {/* FAQs */}
      <section className="bg-white py-16 sm:py-24">
        <Container className="max-w-4xl">
          <SectionHeading
            eyebrow="Frequently Asked Questions"
            title="Membership Clarifications & Eligibility"
            align="center"
          />

          <Accordion type="single" collapsible className="mt-10 space-y-3.5">
            {membershipFaqs.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent className="leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="mt-10 text-center">
            <Button asChild variant="gold" size="lg">
              <Link href="/membership/register">
                <span>Become a Member</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Container>
      </section>

      <CTASection />
    </>
  );
}

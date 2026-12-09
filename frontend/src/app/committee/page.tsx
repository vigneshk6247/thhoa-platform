import type { Metadata } from "next";
import { Award, ShieldCheck } from "lucide-react";
import { committeeMembers } from "@/data/committee";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "Executive Committee",
  description:
    "Meet the Executive Committee and Founding Members leading the Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA).",
  alternates: { canonical: "/committee" },
};

export default function CommitteePage() {
  const ordered = [...committeeMembers].sort(
    (a, b) => a.roleOrder - b.roleOrder
  );

  return (
    <>
      <PageHero
        eyebrow="Association Leadership"
        title="Executive Committee & Office Bearers"
        description="Committed leaders and founding members representing and safeguarding the interests of IT Hostel & PG owners across Tamil Nadu."
        breadcrumbs={[{ label: "Executive Committee" }]}
        badge={`Reg. No: ${associationConfig.registrationNumber}`}
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-24">
        <Container>
          <SectionHeading
            eyebrow="Verified Office Bearers"
            title="Guiding TNHOA Since 2020"
            description="Official designations and founding leadership published by TNHOA. Individual profiles reflect verified association roles only."
          />

          <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {ordered.map((member) => (
              <article
                key={member.id}
                className="group overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#147D78]/40 hover:shadow-xl"
              >
                <div className="relative aspect-[4/4.5] overflow-hidden bg-[#182C45]">
                  <SafeImage
                    src={member.image}
                    alt={`${member.name} — ${member.designation}`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#101E32]/75 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                    {member.isFoundingMember ? (
                      <Badge variant="goldSolid" className="text-[10px]">
                        <Award className="h-3 w-3" />
                        <span>Founding Member</span>
                      </Badge>
                    ) : (
                      <Badge variant="lightOutline" className="text-[10px]">
                        <ShieldCheck className="h-3 w-3" />
                        <span>Executive Committee</span>
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147D78]">
                    {member.designation}
                  </p>
                  <h2 className="mt-1.5 font-heading text-xl font-extrabold text-[#101E32]">
                    {member.name}
                  </h2>
                  {member.verifiedNotes && (
                    <p className="mt-2 text-xs font-medium text-[#687586]">
                      {member.verifiedNotes} • {associationConfig.shortName}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <CTASection />
    </>
  );
}

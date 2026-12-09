import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";
import { committeeMembers } from "@/data/committee";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function CommitteeSection() {
  const ordered = [...committeeMembers].sort(
    (a, b) => a.roleOrder - b.roleOrder
  );

  return (
    <section className="bg-[#F4F2ED] py-20 sm:py-24">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Executive Committee"
            title="Leadership Representing Hostel & PG Owners Across Tamil Nadu"
            description="Committed office bearers and founding members safeguarding owners' interests and guiding regulatory engagement."
          />
          <Button asChild variant="outline" size="default">
            <Link href="/committee">
              <span>View All Committee Members</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ordered.map((member, idx) => (
            <AnimatedSection key={member.id} delay={idx * 0.04}>
              <article className="group overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#147D78]/40 hover:shadow-xl hover:shadow-[#101E32]/5">
                <div className="relative aspect-[4/4.3] overflow-hidden bg-[#182C45]">
                  <SafeImage
                    src={member.image}
                    alt={`${member.name} — ${member.designation}`}
                    fill
                    loading={
                      member.image === "/images/Seetharaman.jpeg"
                        ? "eager"
                        : undefined
                    }
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#101E32]/70 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  {member.isFoundingMember && (
                    <div className="absolute top-3.5 left-3.5">
                      <Badge variant="goldSolid" className="text-[10px]">
                        <Award className="h-3 w-3" />
                        <span>Founding Member</span>
                      </Badge>
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#147D78]">
                    {member.designation}
                  </p>
                  <h3 className="mt-1.5 font-heading text-lg font-extrabold text-[#101E32]">
                    {member.name}
                  </h3>
                </div>
              </article>
            </AnimatedSection>
          ))}
        </div>
      </Container>
    </section>
  );
}

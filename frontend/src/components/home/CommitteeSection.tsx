import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { committeeMembers } from "@/data/committee";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";
import {
  MagneticWrap,
  MaskedTextLine,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/home/HomeMotion";
import { CommitteeFlipCard } from "@/components/home/CommitteeFlipCard";

export function CommitteeSection() {
  const ordered = [...committeeMembers].sort(
    (a, b) => a.roleOrder - b.roleOrder
  );

  return (
    <section className="bg-[#F4F2ED] py-14 sm:py-16">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <MaskedTextLine>
            <SectionHeading
              eyebrow="Executive Committee"
              title="Leadership Representing Hostel & PG Owners Across Tamil Nadu"
              description="Committed office bearers and founding members safeguarding owners' interests and guiding regulatory engagement."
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
                <Link href="/committee">
                  <span>View All Committee Members</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>
          </Reveal>
        </div>

        <StaggerGroup
          staggerDelay={0.07}
          className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {ordered.map((member) => (
            <StaggerItem key={member.id}>
              <CommitteeFlipCard member={member} />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Container>
    </section>
  );
}

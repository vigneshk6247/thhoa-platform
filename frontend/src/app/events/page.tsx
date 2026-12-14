import type { Metadata } from "next";
import { tnhoaService } from "@/services/api";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { EventsBrowser } from "@/components/events/EventsBrowser";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "Events & Programmes",
  description:
    "Explore TNHOA's zonal meetings, safety & hygiene awareness workshops, compliance sessions, and Annual General Body Meetings.",
  alternates: { canonical: "/events" },
};

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const events = await tnhoaService.getEvents();

  return (
    <>
      <PageHero
        eyebrow="Association Calendar"
        title="Events, Zonal Meets & Awareness Programmes"
        description="TNHOA conducts a minimum of ten official meetings each year covering local civic coordination, compliance training, and annual general body sessions."
        breadcrumbs={[{ label: "Events" }]}
        badge="Published Calendar"
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <EventsBrowser events={events} />
        </Container>
      </section>

      <CTASection />
    </>
  );
}

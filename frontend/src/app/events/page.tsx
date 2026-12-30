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

export default async function EventsPage() {
  let initialPage;
  let initialError: string | undefined;
  try {
    initialPage = await tnhoaService.getEventsPage({ page: 1, pageSize: 25 });
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Could not load events.";
    console.error("Failed to render the initial events page.", error);
    initialPage = { items: [], total: 0, page: 1, limit: 25, pages: 0 };
  }

  return (
    <>
      <PageHero
        eyebrow="Association Calendar"
        title="Events, Zonal Meets & Awareness Programmes"
        description="TNHOA conducts a minimum of ten official meetings each year covering local civic coordination, compliance training, and annual general body sessions."
        breadcrumbs={[{ label: "Events" }]}
        badge="Sample Schedule Preview"
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <EventsBrowser initialPage={initialPage} initialError={initialError} />
        </Container>
      </section>

      <CTASection />
    </>
  );
}
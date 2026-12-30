import type { Metadata } from "next";
import { tnhoaService } from "@/services/api";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { NewsBrowser } from "@/components/news/NewsBrowser";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "News, Circulars & Updates",
  description:
    "Read published circulars, meeting notices, and industry updates from the Tamil Nadu IT Hostel & PG Owners Welfare Association.",
  alternates: { canonical: "/news" },
};

export default async function NewsPage() {
  let initialPage;
  let initialError: string | undefined;
  try {
    initialPage = await tnhoaService.getNewsPage({ page: 1, pageSize: 25 });
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Could not load news.";
    console.error("Failed to render the initial news page.", error);
    initialPage = { items: [], total: 0, page: 1, limit: 25, pages: 0 };
  }

  return (
    <>
      <PageHero
        eyebrow="News & Bulletins"
        title="Circulars, Policy Milestones & Meeting Notices"
        description="Stay informed on licensing milestones, operational compliance standards, and association communications."
        breadcrumbs={[{ label: "News" }]}
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <NewsBrowser initialPage={initialPage} initialError={initialError} />
        </Container>
      </section>

      <CTASection />
    </>
  );
}

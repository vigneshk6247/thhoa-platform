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

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const articles = await tnhoaService.getNews();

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
          <NewsBrowser articles={articles} />
        </Container>
      </section>

      <CTASection />
    </>
  );
}

import type { Metadata } from "next";
import { tnhoaService } from "@/services/api";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { GalleryBrowser } from "@/components/shared/GalleryBrowser";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Browse official photographs from TNHOA association meetings, workshops, awareness programs, and community activities across Tamil Nadu.",
  alternates: { canonical: "/gallery" },
};

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const { photos } = await tnhoaService.getGallery();

  return (
    <>
      <PageHero
        eyebrow="Photo Gallery"
        title="Moments from Meetings, Workshops & Community Gatherings"
        description="Filter photographs across association meetings, workshops & awareness programs, hostel & PG facilities, and member community activities."
        breadcrumbs={[{ label: "Gallery" }]}
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          <GalleryBrowser photos={photos} />
        </Container>
      </section>

      <CTASection />
    </>
  );
}

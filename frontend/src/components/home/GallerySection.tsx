import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { galleryPhotos } from "@/data/gallery";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { GalleryBrowser } from "@/components/shared/GalleryBrowser";
import { Button } from "@/components/ui/button";

export function GallerySection() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <Container>
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Photographic Archive"
            title="Highlights from Association Meetings & Programmes"
            description="Genuine moments from TNHOA general meetings, safety workshops, and community engagements across Tamil Nadu."
          />
          <Button asChild variant="outline" size="default">
            <Link href="/gallery">
              <span>Explore Full Gallery</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <GalleryBrowser photos={galleryPhotos} limit={6} />
      </Container>
    </section>
  );
}

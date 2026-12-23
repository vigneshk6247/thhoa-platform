"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { tnhoaService } from "@/services/api";
import type { GalleryPhoto } from "@/types";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { HomeGalleryShowcase } from "@/components/home/HomeGalleryShowcase";
import { Button } from "@/components/ui/button";
import {
  MagneticWrap,
  MaskedTextLine,
  Reveal,
} from "@/components/home/HomeMotion";

export function GallerySection() {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);

  useEffect(() => {
    let active = true;
    void tnhoaService.getGallery(true).then(({ photos: latestPhotos }) => {
      if (active) setPhotos(latestPhotos);
    });
    return () => {
      active = false;
    };
  }, []);

  if (photos.length === 0) return null;
  return (
    <section className="bg-white py-14 sm:py-16">
      <Container>
        <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <MaskedTextLine>
            <SectionHeading
              eyebrow="Photographic Archive"
              title="Highlights from Association Meetings & Programmes"
              description="Genuine moments from TNHOA general meetings, safety workshops, and community engagements across Tamil Nadu."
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
                <Link href="/gallery">
                  <span>Explore Full Gallery</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>
          </Reveal>
        </div>

        <Reveal variant="fade-up" delay={0.08}>
          <HomeGalleryShowcase photos={photos} />
        </Reveal>
      </Container>
    </section>
  );
}
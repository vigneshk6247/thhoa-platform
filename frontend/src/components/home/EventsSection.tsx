"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, MapPin } from "lucide-react";
import { tnhoaService } from "@/services/api";
import type { EventItem } from "@/types";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import { Button } from "@/components/ui/button";
import {
  ClipReveal,
  InteractiveMediaFrame,
  MagneticWrap,
  MaskedTextLine,
  Reveal,
  StaggerGroup,
  StaggerItem,
  TiltGlowCard,
} from "@/components/home/HomeMotion";
import { EventDescription } from "./EventDescription";

export function EventsSection() {
  const [highlightedEvents, setHighlightedEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    let active = true;
    void tnhoaService.getEvents(true).then((events) => {
      if (active) setHighlightedEvents(events);
    });
    return () => {
      active = false;
    };
  }, []);

  if (highlightedEvents.length === 0) return null;

  return (
    <section className="bg-white py-14 sm:py-16">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <MaskedTextLine>
            <SectionHeading
              eyebrow="Events & Programmes"
              title="Zonal Meets, Compliance Workshops & General Body Sessions"
              description="TNHOA conducts a minimum of ten official zonal, monthly, and general body meetings every year. Below is an illustrative schedule preview."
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
                <Link href="/events">
                  <span>View All Events</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>
          </Reveal>
        </div>

        <StaggerGroup
          staggerDelay={0.08}
          className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {highlightedEvents.map((event, idx) => (
            <StaggerItem key={event.id}>
              <TiltGlowCard
                maxTilt={3}
                glowColor="rgba(20, 125, 120, 0.12)"
                className="h-full rounded-3xl"
              >
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#F4F2ED]/50 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#147D78]/40 hover:bg-white hover:shadow-2xl hover:shadow-[#101E32]/8">
                  <ClipReveal
                    direction="bottom"
                    delay={idx * 0.06}
                    duration={0.75}
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#182C45]">
                      <InteractiveMediaFrame className="!absolute inset-0">
                        <SafeImage
                          src={event.coverImage}
                          alt={event.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover"
                        />
                      </InteractiveMediaFrame>
                      {event.gallerySlug && (
                        <Link
                          href={`/gallery/${encodeURIComponent(event.gallerySlug)}`}
                          className="absolute bottom-4 right-4 z-10 rounded-full border border-white/30 bg-[#101E32]/90 px-4 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-[#147D78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          View Event Photos
                        </Link>
                      )}
                    </div>
                  </ClipReveal>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-heading text-lg font-bold leading-snug text-[#101E32] transition-colors duration-200 group-hover:text-[#147D78]">
                        {event.title}
                      </h3>

                      <EventDescription description={event.description ?? ""} />
                    </div>

                    <div className="mt-6 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs font-medium text-[#172B43]">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{event.displayDate}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{event.displayTime}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-[#147D78]" />
                        <span>{event.location}</span>
                      </div>
                    </div>
                  </div>
                </article>
              </TiltGlowCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Container>
    </section>
  );
}

import Link from "next/link";
import { ArrowRight, Calendar, Clock, Info, MapPin } from "lucide-react";
import { eventsData } from "@/data/events";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function EventsSection() {
  const highlightedEvents = eventsData.slice(0, 3);

  return (
    <section className="bg-white py-20 sm:py-24">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Events & Programmes"
            title="Zonal Meets, Compliance Workshops & General Body Sessions"
            description="TNHOA conducts a minimum of ten official zonal, monthly, and general body meetings every year. Below is an illustrative schedule preview."
          />
          <Button asChild variant="outline" size="default">
            <Link href="/events">
              <span>View All Events</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#D6A94F]/35 bg-[#D6A94F]/10 px-4 py-2.5 text-xs font-medium text-[#172B43]">
          <Info className="h-4 w-4 shrink-0 text-[#936c1f]" />
          <span>
            Sample / Demo Schedule: Confirmed event dates are announced
            officially through association circulars and WhatsApp notices.
          </span>
        </div>

        <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {highlightedEvents.map((event, idx) => (
            <AnimatedSection key={event.id} delay={idx * 0.06}>
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#F4F2ED]/50 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-xl hover:shadow-[#101E32]/5">
                <div className="relative aspect-[16/10] overflow-hidden bg-[#182C45]">
                  <SafeImage
                    src={event.coverImage}
                    alt={event.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-2">
                    <Badge variant="default">{event.category}</Badge>
                    <Badge variant="goldSolid">{event.status}</Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="font-heading text-lg font-bold leading-snug text-[#101E32]">
                      {event.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#687586]">
                      {event.description}
                    </p>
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
            </AnimatedSection>
          ))}
        </div>
      </Container>
    </section>
  );
}

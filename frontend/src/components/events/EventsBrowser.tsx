"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, MapPin, Search } from "lucide-react";
import type { EventItem } from "@/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/shared/SafeImage";
import { EmptyState } from "@/components/shared/EmptyState";
import { tnhoaService } from "@/services/api";

const statusTabs = ["All", "Dates to Be Announced", "Past (Archive)",] as const;

export function EventsBrowser({ events }: { events: EventItem[] }) {
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<EventItem[]>(events);

  useEffect(() => {
    let active = true;
    void tnhoaService.getEvents().then((latest) => {
      if (active) setItems(latest);
    });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(items.map((e) => e.category)))],
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesQuery;
    });
  }, [items, statusFilter, categoryFilter, query]);

  return (
    <div>
      {/* Demo Notice Banner */}
      {/* <div className="mb-8 flex items-start gap-3 rounded-2xl border border-[#D6A94F]/45 bg-[#D6A94F]/12 px-5 py-4 text-sm text-[#172B43]">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#936c1f]" />
        <div>
          <p className="font-semibold text-[#101E32]">
            Illustrative / Sample Event Listings
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#687586]">
            The entries below showcase the association&apos;s recurring meeting
            and workshop formats using local sample data. Confirmed official
            event dates and venues are communicated directly to members via
            official WhatsApp notices and circulars.
          </p>
        </div>
      </div> */}

      {/* Filters & Search Bar */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by event status">
            {statusTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  "rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                  statusFilter === tab
                    ? "bg-[#101E32] text-white"
                    : "bg-[#F4F2ED] text-[#687586] hover:text-[#101E32]"
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events or locations..."
              aria-label="Search events"
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-4">
          <span className="mr-1 text-xs font-bold uppercase tracking-wider text-[#687586]">
            Category:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                categoryFilter === cat
                  ? "bg-[#147D78] text-white"
                  : "border border-[#E5E7EB] bg-white text-[#687586] hover:border-[#147D78]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={items.length === 0 ? "No published meetings or events" : "No matching events found"}
            description={items.length === 0
              ? "Upcoming meetings and events will appear here when they are published."
              : "Try clearing your search term or switching event status and category filters."}
            actionLabel="Reset Filters"
            onAction={() => {
              setStatusFilter("All");
              setCategoryFilter("All");
              setQuery("");
            }}
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {filtered.map((event, index) => (
            <article
              key={event.id || `event-${index}-${event.slug}`}
              className="flex flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xs transition-all hover:shadow-lg"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#182C45]">
                <SafeImage
                  src={event.coverImage}
                  alt={event.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                {event.gallerySlug && (
                  <Link
                    href={`/gallery/${encodeURIComponent(event.gallerySlug)}`}
                    className="absolute bottom-4 right-4 rounded-full border border-white/30 bg-[#101E32]/90 px-4 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-[#147D78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    View Event Photos
                  </Link>
                )}

              </div>

              <div className="flex flex-1 flex-col justify-between p-7">
                <div>
                  <h2 className="font-heading text-2xl font-extrabold text-[#101E32]">
                    {event.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#687586]">
                    {event.description}
                  </p>

                  <div className="mt-5 rounded-2xl bg-[#F4F2ED]/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#147D78]">
                      Typical Session Agenda
                    </p>
                    <ul className="mt-2.5 space-y-2 text-xs text-[#172B43]">
                      {event.agenda.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 grid gap-2.5 border-t border-[#E5E7EB] pt-5 text-xs font-semibold text-[#172B43] sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-[#147D78]" />
                    <span>{event.displayDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0 text-[#147D78]" />
                    <span>{event.displayTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#147D78]" />
                    <span>{event.location}</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
"use client";

import { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Clock, MapPin, Search } from "lucide-react";
import type { EventItem } from "@/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/shared/SafeImage";
import { EmptyState } from "@/components/shared/EmptyState";

const statusTabs = ["All", "Upcoming", "Past"] as const;

export function EventsBrowser({ events }: { events: EventItem[] }) {
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(events.map((e) => e.category)))],
    [events]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((item) => {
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
  }, [events, statusFilter, categoryFilter, query]);

  return (
    <div>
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
            title="No matching events found"
            description="Try clearing your search term or switching event status and category filters."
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
          {filtered.map((event) => (
            <article
              key={event.id}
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
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <Badge variant="default">{event.category}</Badge>
                  <Badge
                    variant={
                      event.status === "Upcoming" ? "goldSolid" : "lightOutline"
                    }
                  >
                    {event.status}
                  </Badge>
                </div>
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
                      {event.agenda.map((point, index) => (
                        <li key={`${index}-${point}`} className="flex items-start gap-2">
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

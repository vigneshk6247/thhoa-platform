
"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Search } from "lucide-react";
import type { RegulationItem } from "@/types";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EmptyState } from "@/components/shared/EmptyState";

interface RegulationsBrowserProps {
  items: RegulationItem[];
  lastUpdated: string;
  disclaimer: string;
}

export function RegulationsBrowser({
  items,
}: RegulationsBrowserProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) return items;

    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.details.some((d) => d.toLowerCase().includes(q))
    );
  }, [items, query]);

  return (
    <div className="space-y-8">
      {/* Search Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />

          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bylaws, fees, licenses, meetings..."
            aria-label="Search rules and regulations"
            className="pl-10"
          />
        </div>
      </div>

      {/* Accordion List - Always Expanded */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching regulation sections"
          description="Try searching with another keyword such as 'license', 'renewal', 'meeting', or 'branch'."
          actionLabel="Clear Search"
          onAction={() => setQuery("")}
        />
      ) : (
        <Accordion
          type="multiple"
          value={filtered.map((item) => item.id)}
          className="space-y-4"
        >
          {filtered.map((item) => (
            <AccordionItem
              key={item.id}
              value={item.id}
              id={item.id}
            >
              <AccordionTrigger
                className="pointer-events-none hover:no-underline [&>svg]:hidden"
              >
                <div className="flex items-start gap-4 text-left">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#101E32] font-heading text-xs font-extrabold text-[#D6A94F]">
                    {item.number}
                  </span>

                  <div>
                    <span className="block font-heading text-base font-bold text-[#101E32] sm:text-lg">
                      {item.title}
                    </span>

                    <span className="mt-0.5 block text-xs font-normal text-[#687586]">
                      {item.summary}
                    </span>
                  </div>
                </div>
              </AccordionTrigger>

              <AccordionContent>
                <div className="ml-0 border-t border-[#E5E7EB] pt-4 sm:ml-12">
                  <ul className="space-y-3 text-sm leading-relaxed text-[#172B43]">
                    {item.details.map((clause, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3"
                      >
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#147D78]" />
                        <span>{clause}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
}

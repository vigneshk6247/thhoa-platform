"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  Search,
} from "lucide-react";
import type { RegulationItem } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  lastUpdated,
  disclaimer,
}: RegulationsBrowserProps) {
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([
    items[0]?.id ?? "membership-fees-and-renewal",
  ]);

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

  const allFilteredIds = useMemo(() => filtered.map((i) => i.id), [filtered]);
  const allExpanded =
    allFilteredIds.length > 0 &&
    allFilteredIds.every((id) => openIds.includes(id));

  const handleExpandCollapseAll = () => {
    if (allExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(allFilteredIds);
    }
  };

  return (
    <div className="space-y-8">
      {/* Legal Disclaimer Banner */}
      <div className="rounded-3xl border border-[#D6A94F]/50 bg-[#D6A94F]/12 p-6 text-[#172B43]">
        <div className="flex items-start gap-3.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#936c1f]" />
          <div className="space-y-1.5">
            <h2 className="font-heading text-base font-extrabold text-[#101E32]">
              Statutory Compliance &amp; Legal Disclaimer
            </h2>
            <p className="text-sm leading-relaxed text-[#172B43]">
              {disclaimer}
            </p>
            <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#687586]">
              <Clock className="h-3.5 w-3.5 text-[#147D78]" />
              <span>Last Updated: {lastUpdated}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Search & Expand/Collapse Toolbar */}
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

        <Button
          type="button"
          variant="outline"
          size="default"
          onClick={handleExpandCollapseAll}
          disabled={filtered.length === 0}
        >
          {allExpanded ? (
            <>
              <ChevronsDownUp className="h-4 w-4" />
              <span>Collapse All</span>
            </>
          ) : (
            <>
              <ChevronsUpDown className="h-4 w-4" />
              <span>Expand All</span>
            </>
          )}
        </Button>
      </div>

      {/* Accordion List */}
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
          value={openIds}
          onValueChange={setOpenIds}
          className="space-y-4"
        >
          {filtered.map((item) => (
            <AccordionItem key={item.id} value={item.id} id={item.id}>
              <AccordionTrigger className="hover:no-underline">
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
                      <li key={idx} className="flex items-start gap-3">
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

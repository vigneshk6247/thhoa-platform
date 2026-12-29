"use client";

import type { MeetingListFilters } from "@/lib/portalHelpers";
import type { MeetingRecord } from "@/types/portal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface MeetingFiltersProps {
  meetings: MeetingRecord[];
  filters: MeetingListFilters;
  onChange: (filters: MeetingListFilters) => void;
  showAudience?: boolean;
}

export function MeetingFilters({
  meetings,
  filters,
  onChange,
  showAudience = false,
}: MeetingFiltersProps) {
  const districts = [...new Set(meetings.map((meeting) => meeting.district).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
  const areas = [
    ...new Set(
      meetings.flatMap((meeting) =>
        meeting.areas?.length ? meeting.areas : [meeting.area]
      ).filter(Boolean)
    ),
  ].sort((left, right) => left.localeCompare(right));
  const update = (values: Partial<MeetingListFilters>) =>
    onChange({ ...filters, ...values });

  return (
    <section
      aria-label="Filter meetings"
      className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <label className="space-y-1">
          <span className="block text-xs font-bold uppercase text-[#687586]">Search title or venue</span>
          <Input
            type="search"
            value={filters.search}
            onChange={(event) => update({ search: event.target.value })}
            placeholder="Search meetings"
            aria-label="Search meetings by title or venue"
          />
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-bold uppercase text-[#687586]">Status</span>
          <select
            value={filters.status}
            onChange={(event) =>
              update({ status: event.target.value as MeetingListFilters["status"] })
            }
            aria-label="Filter meetings by status"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="ALL">All statuses</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-bold uppercase text-[#687586]">District</span>
          <select
            value={filters.district}
            onChange={(event) => update({ district: event.target.value })}
            aria-label="Filter meetings by district"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="ALL">All districts</option>
            {districts.map((district) => (
              <option key={district} value={district}>{district}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-bold uppercase text-[#687586]">Area</span>
          <select
            value={filters.area}
            onChange={(event) => update({ area: event.target.value })}
            aria-label="Filter meetings by area"
            className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
          >
            <option value="ALL">All areas</option>
            {areas.map((area) => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-bold uppercase text-[#687586]">From date</span>
          <Input
            type="date"
            value={filters.fromDate}
            onChange={(event) => update({ fromDate: event.target.value })}
            aria-label="Filter meetings from date"
          />
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-bold uppercase text-[#687586]">To date</span>
          <Input
            type="date"
            value={filters.toDate}
            onChange={(event) => update({ toDate: event.target.value })}
            aria-label="Filter meetings to date"
          />
        </label>
        {showAudience && (
          <label className="space-y-1">
            <span className="block text-xs font-bold uppercase text-[#687586]">Audience</span>
            <select
              value={filters.audience}
              onChange={(event) =>
                update({
                  audience: event.target.value as MeetingListFilters["audience"],
                })
              }
              aria-label="Filter meetings by target audience"
              className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
            >
              <option value="ALL">All audiences</option>
              <option value="ALL_MEMBERS_AND_EXECUTIVES">Members &amp; executives</option>
              <option value="ONLY_AREA_EXECUTIVES">Area executives only</option>
            </select>
          </label>
        )}
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={
            filters.status === "ALL" &&
            filters.district === "ALL" &&
            filters.area === "ALL" &&
            !filters.fromDate &&
            !filters.toDate &&
            !filters.search &&
            filters.audience === "ALL"
          }
          onClick={() =>
            onChange({
              status: "ALL",
              district: "ALL",
              area: "ALL",
              fromDate: "",
              toDate: "",
              search: "",
              audience: "ALL",
            })
          }
        >
          Clear filters
        </Button>
      </div>
    </section>
  );
}

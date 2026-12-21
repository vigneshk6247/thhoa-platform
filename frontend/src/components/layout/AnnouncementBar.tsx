"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, ChevronLeft, ChevronRight, X } from "lucide-react";
import { announcements } from "@/data/navigation";

export function AnnouncementBar() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (announcements.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % announcements.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  if (dismissed || announcements.length === 0) return null;

  const current = announcements[activeIndex];

  return (
    <div
      role="region"
      aria-label="Association Announcements"
      className="relative z-50 border-b border-white/10 bg-[#101E32] text-white"
    >
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-2 px-3 py-2 text-xs sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D6A94F]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#D6A94F]">
            <Bell className="h-3 w-3" />
            <span className="hidden sm:inline">{current.badge}</span>
            <span className="sm:hidden">Notice</span>
          </span>
          <p className="truncate text-slate-200">{current.text}</p>
          <Link
            href={current.href}
            className="hidden shrink-0 items-center gap-1 font-semibold text-[#D6A94F] transition-colors hover:text-white sm:inline-flex"
          >
            <span>{current.ctaLabel}</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {announcements.length > 1 && (
            <div className="hidden items-center gap-0.5 sm:flex">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (prev) =>
                      (prev - 1 + announcements.length) % announcements.length
                  )
                }
                aria-label="Previous announcement"
                className="rounded p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev + 1) % announcements.length)
                }
                aria-label="Next announcement"
                className="rounded p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss announcement bar"
            className="rounded p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

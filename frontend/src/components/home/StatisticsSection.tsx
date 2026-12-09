"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { associationStats } from "@/data/association";
import { Container } from "@/components/shared/Container";

function CounterNumber({
  target,
  suffix = "",
  formatAsYear = false,
}: {
  target: number;
  suffix?: string;
  formatAsYear?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(formatAsYear ? target : 0);

  useEffect(() => {
    if (!inView || formatAsYear) return;

    const duration = 1100;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, target, formatAsYear]);

  return (
    <span ref={ref} className="tabular-nums">
      {formatAsYear ? display : display.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

export function StatisticsSection() {
  return (
    <section
      aria-label="Association Key Statistics"
      className="relative z-20 -mt-10 pb-8 sm:-mt-12"
    >
      <Container>
        <div className="grid divide-y divide-[#E5E7EB] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xl shadow-[#101E32]/6 md:grid-cols-3 md:divide-x md:divide-y-0">
          {associationStats.map((stat, idx) => (
            <div
              key={stat.id}
              className="group relative flex flex-col justify-between p-7 sm:p-9 transition-colors hover:bg-[#F4F2ED]/50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#147D78]">
                  0{idx + 1} / Verified Reach
                </span>
                <span className="h-2 w-2 rounded-full bg-[#D6A94F]" />
              </div>

              <div className="mt-5">
                <div className="font-heading text-4xl font-extrabold tracking-tight text-[#101E32] sm:text-5xl">
                  <CounterNumber
                    target={stat.value}
                    suffix={stat.suffix}
                    formatAsYear={stat.formatAsYear}
                  />
                </div>
                <p className="mt-1.5 font-heading text-lg font-bold text-[#172B43]">
                  {stat.label}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#687586]">
                  {stat.sublabel}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

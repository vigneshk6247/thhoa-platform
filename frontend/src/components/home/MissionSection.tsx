"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  Eye,
  HeartHandshake,
  Landmark,
  Scale,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { associationConfig, missionValues } from "@/data/association";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import {
  HOME_EASE,
  InteractiveMediaFrame,
  MaskedTextLine,
  Reveal,
} from "@/components/home/HomeMotion";

const iconMap: Record<string, LucideIcon> = {
  Users,
  HeartHandshake,
  Scale,
  ShieldCheck,
  Eye,
  Landmark,
};

const MISSION_STORY_IMAGES = [
  {
    src: "/images/post4.jpeg",
    caption: "Annual General Meeting & Unified Owner Assembly",
  },
  {
    src: "/images/post3.jpeg",
    caption: "Community Welfare & Peer Solidarity Initiatives",
  },
  {
    src: "/images/post1.jpeg",
    caption: "Statutory Compliance & Regulatory Advisory Sessions",
  },
  {
    src: "/images/post2.jpeg",
    caption: "Safety, CCTV & Resident Standards Training",
  },
  {
    src: "/images/tem1.png",
    caption: "Transparent Association Standards & Facility Benchmarks",
  },
  {
    src: "/images/tn-3.png",
    caption: "Collective Statewide Representation Across Tamil Nadu",
  },
];

function MissionPillarRow({
  item,
  idx,
  isActive,
  onActivate,
}: {
  item: (typeof missionValues)[number];
  idx: number;
  isActive: boolean;
  onActivate: (idx: number) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rowRef, { amount: 0.65 });
  const Icon = iconMap[item.iconName] ?? ShieldCheck;

  useEffect(() => {
    if (inView) {
      onActivate(idx);
    }
  }, [inView, idx, onActivate]);

  return (
    <Reveal variant="slide-right" delay={idx * 0.04}>
      <div
        ref={rowRef}
        onMouseEnter={() => onActivate(idx)}
        className={`group grid cursor-default gap-4 px-4 py-6 transition-all duration-300 sm:grid-cols-12 sm:items-center sm:gap-6 sm:px-6 ${
          isActive
            ? "bg-[#F4F2ED]/85 border-l-4 border-l-[#147D78]"
            : "hover:bg-[#F4F2ED]/50"
        }`}
      >
        <div className="flex items-center gap-4 sm:col-span-5">
          <span
            className={`font-heading text-xs font-extrabold tracking-widest transition-transform duration-300 ${
              isActive
                ? "translate-x-0.5 text-[#147D78]"
                : "text-[#D6A94F] group-hover:translate-x-0.5"
            }`}
          >
            0{idx + 1}
          </span>
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
              isActive
                ? "scale-105 bg-[#147D78] text-white shadow-md"
                : "bg-[#101E32] text-[#D6A94F] group-hover:scale-105 group-hover:bg-[#147D78] group-hover:text-white"
            }`}
          >
            <Icon className="h-5 w-5" />
          </span>
          <h3
            className={`font-heading text-lg font-bold transition-colors duration-200 ${
              isActive
                ? "text-[#147D78]"
                : "text-[#101E32] group-hover:text-[#147D78]"
            }`}
          >
            {item.title}
          </h3>
        </div>
        <p className="text-sm leading-relaxed text-[#687586] sm:col-span-7">
          {item.summary}
        </p>
      </div>
    </Reveal>
  );
}

export function MissionSection() {
  const [activePillar, setActivePillar] = useState(0);
  const reducedMotion = useReducedMotion();
  const activeVisual =
    MISSION_STORY_IMAGES[activePillar % MISSION_STORY_IMAGES.length];

  return (
    <section className="relative bg-white py-14 sm:py-16">
      <div
        className="pointer-events-none absolute inset-0 bg-paper-grid opacity-60"
        aria-hidden="true"
      />
      <Container className="relative z-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Editorial Intro + Storytelling Visual */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-5">
              <MaskedTextLine>
                <SectionHeading
                  eyebrow="Mission & Core Values"
                  title="Principles That Unite & Protect Every Member"
                  // description={associationConfig.missionSummary}
                />
              </MaskedTextLine>

              {/* Sticky Architectural Image Story Stage */}
              <div className="relative h-[300px] sm:h-[360px] lg:h-[400px] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#101E32] shadow-lg">
                <InteractiveMediaFrame className="!absolute inset-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeVisual.src}
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 1.05 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                      }
                      transition={{ duration: 0.45, ease: HOME_EASE }}
                      className="relative h-full w-full"
                    >
                      <SafeImage
                        src={activeVisual.src}
                        alt={activeVisual.caption}
                        fill
                        sizes="(max-width: 1024px) 100vw, 480px"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </InteractiveMediaFrame>
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101E32]/85 via-[#101E32]/15 to-transparent"
                  aria-hidden="true"
                />
                <div className="pointer-events-none absolute right-4 bottom-4 left-4">
                  <span className="inline-block rounded-full bg-[#D6A94F] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#101E32]">
                    Pillar 0{activePillar + 1} •{" "}
                    {missionValues[activePillar]?.title}
                  </span>
                  <p className="mt-1.5 text-xs font-semibold text-white">
                    {activeVisual.caption}
                  </p>
                </div>
              </div>

              <Reveal delay={0.1}>
                <div className="rounded-2xl border-l-4 border-[#D6A94F] bg-[#F4F2ED] p-5 transition-shadow duration-300 hover:shadow-md">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#147D78]">
                    Our Vision
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#172B43]">
                    {associationConfig.vision}
                  </p>
                </div>
              </Reveal>
            </div>
          </div>

          {/* Right Architectural Pillars Tracked During Scroll & Hover */}
          <div className="lg:col-span-7">
            <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] bg-white">
              {missionValues.map((item, idx) => (
                <MissionPillarRow
                  key={item.id}
                  item={item}
                  idx={idx}
                  isActive={activePillar === idx}
                  onActivate={setActivePillar}
                />
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

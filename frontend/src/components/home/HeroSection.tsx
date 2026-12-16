"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

const INTRO_VIDEOS = ["/images/intro1.mp4", "/images/intro2.mp4"] as const;
const CROSSFADE_LEAD_SECONDS = 0.55;

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([
    null,
    null,
  ]);
  const isTransitioningRef = useRef(false);
  const crossfadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inView = useInView(sectionRef, { amount: 0.05 });
  const reducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState<0 | 1>(0);
  const [isHovered, setIsHovered] = useState(false);

  const shouldPlay = inView && !isHovered && !reducedMotion;

  const triggerVideoMerge = useCallback(
    (nextIndex: 0 | 1) => {
      if (isTransitioningRef.current) return;
      const incoming = videoRefs.current[nextIndex];
      const outgoingIndex: 0 | 1 = nextIndex === 0 ? 1 : 0;
      const outgoing = videoRefs.current[outgoingIndex];
      if (!incoming) return;

      isTransitioningRef.current = true;
      incoming.muted = true;
      incoming.defaultMuted = true;
      incoming.volume = 0;

      try {
        incoming.currentTime = 0;
      } catch {
        // Ignore seek error before metadata loads
      }

      if (shouldPlay) {
        const playPromise = incoming.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay may be deferred by browser policy
          });
        }
      }

      setActiveIndex(nextIndex);

      if (crossfadeTimerRef.current) {
        clearTimeout(crossfadeTimerRef.current);
      }
      crossfadeTimerRef.current = setTimeout(() => {
        if (outgoing && !outgoing.paused) {
          outgoing.pause();
        }
        isTransitioningRef.current = false;
      }, 750);
    },
    [shouldPlay],
  );

  // Sync play/pause cleanly on hover, viewport visibility, and reduced motion
  useEffect(() => {
    const activeVideo = videoRefs.current[activeIndex];
    const inactiveIndex: 0 | 1 = activeIndex === 0 ? 1 : 0;
    const inactiveVideo = videoRefs.current[inactiveIndex];

    videoRefs.current.forEach((vid) => {
      if (!vid) return;
      vid.muted = true;
      vid.defaultMuted = true;
      vid.volume = 0;
    });

    if (shouldPlay) {
      if (activeVideo && activeVideo.paused) {
        const playPromise = activeVideo.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay may be deferred until user interaction
          });
        }
      }
    } else {
      activeVideo?.pause();
      inactiveVideo?.pause();
    }
  }, [activeIndex, shouldPlay]);

  useEffect(() => {
    return () => {
      if (crossfadeTimerRef.current) {
        clearTimeout(crossfadeTimerRef.current);
      }
    };
  }, []);

  return (
    <section
      id="home-hero"
      ref={sectionRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative flex min-h-[420px] items-center overflow-hidden bg-[#0B1728] text-white sm:min-h-[600px] lg:min-h-[760px]"
    >
      {/* Continuous Crossfading Background Videos (intro1.mp4 <-> intro2.mp4) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden bg-[#0B1728]"
      >
        {INTRO_VIDEOS.map((src, idx) => {
          const typedIndex = idx as 0 | 1;
          const isActive = activeIndex === typedIndex;
          const nextIndex: 0 | 1 = typedIndex === 0 ? 1 : 0;

          return (
            <video
              key={src}
              ref={(el) => {
                videoRefs.current[typedIndex] = el;
              }}
              src={src}
              autoPlay={typedIndex === 0 && !reducedMotion}
              muted
              playsInline
              preload="auto"
              controls={false}
              disablePictureInPicture
              aria-hidden="true"
              onLoadedMetadata={(e) => {
                e.currentTarget.muted = true;
                e.currentTarget.volume = 0;
              }}
              onTimeUpdate={(e) => {
                if (!isActive || !shouldPlay) return;
                const video = e.currentTarget;
                if (
                  video.duration > 1 &&
                  video.duration - video.currentTime <= CROSSFADE_LEAD_SECONDS
                ) {
                  triggerVideoMerge(nextIndex);
                }
              }}
              onEnded={() => {
                if (!isActive || !shouldPlay) return;
                triggerVideoMerge(nextIndex);
              }}
              className={`absolute inset-0 h-full w-full object-contain object-center md:object-cover brightness-[1.04] contrast-[1.03] transition-opacity duration-700 ease-in-out ${
                isActive ? "z-[2] opacity-100" : "z-[1] opacity-0"
              }`}
            />
          );
        })}

        {/* Minimal edge gradients only so transparent top navbar stays legible & video remains vivid */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-32 bg-gradient-to-b from-[#0B1728]/55 via-[#0B1728]/20 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-16 bg-gradient-to-t from-[#0B1728]/35 to-transparent" />
      </div>
    </section>
  );
}

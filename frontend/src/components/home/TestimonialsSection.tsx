"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { testimonialsData } from "@/data/testimonials";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import {
  HOME_EASE,
  InteractiveMediaFrame,
  MagneticWrap,
  MaskedTextLine,
  ParallaxLayer,
  Reveal,
  TiltGlowCard,
} from "@/components/home/HomeMotion";

const AUTO_SLIDE_DURATION_MS = 5800;

const slideVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 44 : -44,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -44 : 44,
    scale: 0.985,
  }),
};

interface EditorialQuoteRevealProps {
  quote: string;
  startReveal: boolean;
  reducedMotion: boolean;
}

function buildQuoteTokens(quote: string) {
  const rawWords = quote.split(" ");
  const totalChars = quote.replace(/\s+/g, "").length || 1;
  // Cap total text reveal around ~2.1s so readers enjoy the full quote before auto-advance
  const charStep = Math.min(0.016, 2.05 / totalChars);

  const words = rawWords.reduce<
    Array<{ wordKey: string; chars: string[]; startIndex: number }>
  >((acc, word, wIdx) => {
    const prev = acc[acc.length - 1];
    const startIndex = prev ? prev.startIndex + prev.chars.length : 0;
    acc.push({
      wordKey: `${wIdx}-${word}`,
      chars: Array.from(word),
      startIndex,
    });
    return acc;
  }, []);

  return { words, charStep, baseDelay: 0.14 };
}

function EditorialQuoteReveal({
  quote,
  startReveal,
  reducedMotion,
}: EditorialQuoteRevealProps) {
  const { words, charStep, baseDelay } = useMemo(
    () => buildQuoteTokens(quote),
    [quote]
  );

  if (reducedMotion) {
    return (
      <blockquote className="mt-6 min-h-[144px] font-heading text-xl font-semibold leading-relaxed text-[#101E32] sm:min-h-[126px] sm:text-2xl">
        &ldquo;{quote}&rdquo;
      </blockquote>
    );
  }

  return (
    <blockquote
      aria-label={`"${quote}"`}
      className="mt-6 min-h-[144px] font-heading text-xl font-semibold leading-relaxed text-[#101E32] sm:min-h-[126px] sm:text-2xl"
    >
      <span className="sr-only">&ldquo;{quote}&rdquo;</span>
      <span aria-hidden="true">
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={startReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
          transition={{ duration: 0.25, delay: 0.08, ease: HOME_EASE }}
          className="inline-block text-[#D6A94F]"
        >
          &ldquo;
        </motion.span>
        {words.map((wordObj, wIdx) => (
          <span
            key={wordObj.wordKey}
            className="inline-block whitespace-nowrap"
          >
            {wordObj.chars.map((char, cIdx) => {
              const charOrder = wordObj.startIndex + cIdx;
              return (
                <motion.span
                  key={`${wordObj.wordKey}-${cIdx}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={
                    startReveal
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 6 }
                  }
                  transition={{
                    duration: 0.24,
                    delay: baseDelay + charOrder * charStep,
                    ease: HOME_EASE,
                  }}
                  className="inline-block"
                >
                  {char}
                </motion.span>
              );
            })}
            {wIdx < words.length - 1 ? "\u00A0" : ""}
          </span>
        ))}
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={startReveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
          transition={{
            duration: 0.25,
            delay:
              baseDelay +
              (quote.replace(/\s+/g, "").length || 1) * charStep,
            ease: HOME_EASE,
          }}
          className="inline-block text-[#D6A94F]"
        >
          &rdquo;
        </motion.span>
      </span>
    </blockquote>
  );
}

export function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressFillRef = useRef<HTMLSpanElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const elapsedMsRef = useRef(0);

  const hasEnteredView = useInView(sectionRef, { once: true, amount: 0.18 });
  const isVisibleOnScreen = useInView(sectionRef, { amount: 0.12 });
  const reducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);

  const active = testimonialsData[activeIndex];
  const isPaused = isHovered || isFocusedWithin;

  // Estimate when current quote finishes its letter reveal so author attribution follows smoothly
  const authorRevealDelay = useMemo(() => {
    if (reducedMotion) return 0;
    const totalChars = active.quote.replace(/\s+/g, "").length || 1;
    const step = Math.min(0.016, 2.05 / totalChars);
    return 0.14 + totalChars * step + 0.06;
  }, [active.quote, reducedMotion]);

  const goToIndex = useCallback(
    (nextIdx: number, dir?: number) => {
      const normalized =
        (nextIdx + testimonialsData.length) % testimonialsData.length;
      setDirection(dir ?? (normalized >= activeIndex ? 1 : -1));
      setActiveIndex(normalized);
      elapsedMsRef.current = 0;
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = "scaleX(0)";
      }
    },
    [activeIndex]
  );

  const handlePrev = useCallback(() => {
    goToIndex(activeIndex - 1, -1);
  }, [activeIndex, goToIndex]);

  const handleNext = useCallback(() => {
    goToIndex(activeIndex + 1, 1);
  }, [activeIndex, goToIndex]);

  // Reset elapsed progress cleanly whenever slide changes
  useEffect(() => {
    elapsedMsRef.current = 0;
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = "scaleX(0)";
    }
  }, [activeIndex]);

  // Smooth rAF auto-slide & visual progress indicator (pauses cleanly on hover/focus/offscreen)
  useEffect(() => {
    if (reducedMotion || !isVisibleOnScreen || isPaused) return;

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 64);
      lastTime = now;

      elapsedMsRef.current += dt;
      const ratio = Math.min(elapsedMsRef.current / AUTO_SLIDE_DURATION_MS, 1);

      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      if (elapsedMsRef.current >= AUTO_SLIDE_DURATION_MS) {
        elapsedMsRef.current = 0;
        setDirection(1);
        setActiveIndex((prev) => (prev + 1) % testimonialsData.length);
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [activeIndex, isPaused, isVisibleOnScreen, reducedMotion]);

  // Horizontal touch swipe detection without blocking vertical Lenis scrolling
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Member Voices and Testimonials"
      className="overflow-x-clip bg-[#F4F2ED] py-14 sm:py-16"
    >
      <Container>
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Heading + Preserved 2,000+ Members Card */}
          <div className="lg:col-span-5">
            <MaskedTextLine>
              <SectionHeading
                eyebrow="Member Voices"
                title="What Our Members Say About TNHOA"
                description="Verified feedback shared by hostel and PG owners benefiting from association support, compliance guidance, and peer solidarity."
              />
            </MaskedTextLine>

            <ParallaxLayer distance={8}>
              <Reveal delay={0.1}>
                <div className="group mt-6 flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#147D78]/45 hover:shadow-xl hover:shadow-[#101E32]/8">
                  <InteractiveMediaFrame
                    className="relative h-16 w-16 shrink-0 rounded-xl bg-[#182C45]"
                    hoverScale={1.08}
                    shiftPx={4}
                  >
                    <SafeImage
                      src="/images/post3.jpeg"
                      alt="TNHOA community members"
                      fill
                      sizes="64px"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </InteractiveMediaFrame>
                  <div>
                    <p className="font-heading text-2xl font-extrabold text-[#101E32] transition-colors duration-300 group-hover:text-[#147D78]">
                      2,000+ Members
                    </p>
                    <p className="text-xs font-medium text-[#687586]">
                      Connected across Chennai, OMR, Kanchipuram, Chengalpattu
                      &amp; Thiruvallur
                    </p>
                  </div>
                </div>
              </Reveal>
            </ParallaxLayer>
          </div>

          {/* Right Column: Auto-Sliding Carousel with Letter-by-Letter Storytelling */}
          <Reveal variant="slide-right" delay={0.1} className="lg:col-span-7">
            <TiltGlowCard
              maxTilt={2.2}
              glowColor="rgba(214, 169, 79, 0.14)"
              className="rounded-3xl"
            >
              <div
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onFocusCapture={() => setIsFocusedWithin(true)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setIsFocusedWithin(false);
                  }
                }}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-xl shadow-[#101E32]/6 transition-shadow duration-300 hover:shadow-2xl sm:p-10"
              >
                {/* Sliding Quote & Attribution Viewport */}
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={active.id}
                    custom={direction}
                    variants={reducedMotion ? undefined : slideVariants}
                    initial={reducedMotion ? { opacity: 0 } : "enter"}
                    animate={reducedMotion ? { opacity: 1 } : "center"}
                    exit={reducedMotion ? { opacity: 0 } : "exit"}
                    transition={{
                      duration: reducedMotion ? 0.2 : 0.42,
                      ease: HOME_EASE,
                    }}
                  >
                    {/* Animated Quotation Mark Icon */}
                    <motion.div
                      initial={
                        reducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, scale: 0.78, rotate: -6 }
                      }
                      animate={
                        reducedMotion
                          ? { opacity: 1 }
                          : hasEnteredView
                            ? { opacity: 1, scale: 1, rotate: 0 }
                            : { opacity: 0, scale: 0.78, rotate: -6 }
                      }
                      transition={{
                        duration: reducedMotion ? 0.1 : 0.42,
                        ease: HOME_EASE,
                      }}
                      className="inline-flex"
                    >
                      <Quote className="h-10 w-10 text-[#D6A94F]" />
                    </motion.div>

                    {/* Progressive Letter-by-Letter Quote Reveal */}
                    <EditorialQuoteReveal
                      quote={active.quote}
                      startReveal={hasEnteredView}
                      reducedMotion={Boolean(reducedMotion)}
                    />

                    {/* Member Attribution (Reveals gracefully right as quote completes) */}
                    <motion.div
                      initial={
                        reducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 10 }
                      }
                      animate={
                        reducedMotion
                          ? { opacity: 1 }
                          : hasEnteredView
                            ? { opacity: 1, y: 0 }
                            : { opacity: 0, y: 10 }
                      }
                      transition={{
                        duration: reducedMotion ? 0.15 : 0.45,
                        delay: hasEnteredView ? authorRevealDelay : 0,
                        ease: HOME_EASE,
                      }}
                      className="mt-8 flex items-center gap-3.5 border-t border-[#E5E7EB] pt-6"
                    >
                      <motion.div
                        initial={
                          reducedMotion
                            ? { scale: 1, opacity: 1 }
                            : { scale: 0.85, opacity: 0 }
                        }
                        animate={
                          reducedMotion
                            ? { scale: 1, opacity: 1 }
                            : hasEnteredView
                              ? { scale: 1, opacity: 1 }
                              : { scale: 0.85, opacity: 0 }
                        }
                        transition={{
                          duration: reducedMotion ? 0.15 : 0.4,
                          delay: hasEnteredView
                            ? Math.max(0.15, authorRevealDelay - 0.12)
                            : 0,
                          ease: HOME_EASE,
                        }}
                        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#E5E7EB] bg-[#F4F2ED]"
                      >
                        <SafeImage
                          src={active.avatar}
                          alt={active.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </motion.div>

                      <div>
                        <p className="font-heading text-base font-bold text-[#101E32]">
                          {active.name}
                        </p>
                        {active.designation && (
                          <motion.p
                            initial={
                              reducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, y: 4 }
                            }
                            animate={
                              reducedMotion
                                ? { opacity: 1 }
                                : hasEnteredView
                                  ? { opacity: 1, y: 0 }
                                  : { opacity: 0, y: 4 }
                            }
                            transition={{
                              duration: reducedMotion ? 0.15 : 0.35,
                              delay: hasEnteredView
                                ? authorRevealDelay + 0.08
                                : 0,
                              ease: HOME_EASE,
                            }}
                            className="text-xs font-medium text-[#147D78]"
                          >
                            {active.designation}
                          </motion.p>
                        )}
                      </div>
                    </motion.div>
                  </motion.div>
                </AnimatePresence>

                {/* Stable Carousel Navigation & Animated Progress Pagination */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <div
                    className="flex items-center gap-1.5"
                    role="tablist"
                    aria-label="Testimonial slides"
                  >
                    {testimonialsData.map((t, idx) => {
                      const isCurrent = idx === activeIndex;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={`View testimonial from ${t.name}`}
                          onClick={() => goToIndex(idx)}
                          className={`relative h-2 cursor-pointer overflow-hidden rounded-full transition-all duration-300 ${
                            isCurrent
                              ? "w-10 bg-[#147D78]/20"
                              : "w-2 bg-[#E5E7EB] hover:bg-[#687586]/45"
                          }`}
                        >
                          {isCurrent && (
                            <span
                              ref={progressFillRef}
                              style={{
                                transform: reducedMotion
                                  ? "scaleX(1)"
                                  : "scaleX(0)",
                                transformOrigin: "left center",
                              }}
                              className="block h-full w-full rounded-full bg-[#147D78]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <MagneticWrap strength={4}>
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous testimonial"
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101E32] transition-all duration-200 hover:border-[#147D78] hover:text-[#147D78] active:scale-95"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                    </MagneticWrap>
                    <MagneticWrap strength={4}>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next testimonial"
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101E32] transition-all duration-200 hover:border-[#147D78] hover:text-[#147D78] active:scale-95"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </MagneticWrap>
                  </div>
                </div>
              </div>
            </TiltGlowCard>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Crown, Info, ShieldCheck } from "lucide-react";
import {
  membershipFeeVerificationNotice,
  membershipTiers,
} from "@/data/membership";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import {
  HOME_EASE,
  HOME_VIEWPORT,
  MagneticWrap,
  MaskedTextLine,
  Reveal,
} from "@/components/home/HomeMotion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function AnimatedFeeValue({
  rawFee,
  isElite,
}: {
  rawFee: string;
  isElite: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const reducedMotion = useReducedMotion();

  const numericTarget = Number.parseInt(rawFee.replace(/[^0-9]/g, ""), 10);
  const hasValidNumber = Number.isFinite(numericTarget) && numericTarget > 0;
  const [displayValue, setDisplayValue] = useState(rawFee);

  useEffect(() => {
    if (!inView || !hasValidNumber || reducedMotion) {
      return;
    }

    let rafId = 0;
    const durationMs = 950;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth cubic-out deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(numericTarget * eased);
      setDisplayValue(`₹${current.toLocaleString("en-IN")}`);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(rawFee);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hasValidNumber, inView, numericTarget, rawFee, reducedMotion]);

  return (
    <span
      ref={ref}
      className={`font-heading text-4xl font-extrabold tabular-nums sm:text-5xl ${
        isElite ? "text-[#D6A94F]" : "text-[#101E32]"
      }`}
    >
      {reducedMotion ? rawFee : displayValue}
    </span>
  );
}

export function MembershipSection() {
  const reducedMotion = useReducedMotion();
  const [hoveredTierId, setHoveredTierId] = useState<string | null>(null);

  const handleCardPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--spotlight-x", `${x}px`);
    e.currentTarget.style.setProperty("--spotlight-y", `${y}px`);
  };

  return (
    <section className="relative overflow-hidden bg-white py-14 sm:py-16">
      {/* Subtle architectural grid & ambient depth glows */}
      <div
        className="pointer-events-none absolute inset-0 bg-paper-grid opacity-55"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#147D78]/[0.05] blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-8 h-96 w-96 rounded-full bg-[#D6A94F]/[0.08] blur-3xl"
        aria-hidden="true"
      />

      <Container className="relative z-10">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <MaskedTextLine>
              <SectionHeading
                eyebrow="Membership Categories"
                title="Choose the Membership Built for Your Hostel Operations"
                description="Both categories provide access to association guidance, local body assistance, and collective representation across Tamil Nadu."
              />
            </MaskedTextLine>
            {!reducedMotion && (
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                whileInView={{ scaleX: 1, opacity: 1 }}
                viewport={HOME_VIEWPORT}
                transition={{ duration: 0.75, delay: 0.15, ease: HOME_EASE }}
                className="mt-4 h-[2px] w-28 origin-left rounded-full bg-gradient-to-r from-[#147D78] via-[#D6A94F] to-transparent"
                aria-hidden="true"
              />
            )}
          </div>

          <Reveal variant="slide-right" delay={0.08}>
            <MagneticWrap>
              <Button
                asChild
                variant="outline"
                size="default"
                className="group transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78]/60 active:scale-[0.98]"
              >
                <Link href="/membership">
                  <span>Compare Benefits &amp; FAQs</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>
          </Reveal>
        </div>

        <div className="mt-9 grid gap-6 lg:grid-cols-2">
          {membershipTiers.map((tier, cardIndex) => {
            const isElite = tier.id === "elite";
            const isOtherHovered =
              hoveredTierId !== null && hoveredTierId !== tier.id;

            return (
              <motion.div
                key={tier.id}
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 0,
                        y: 26,
                        scale: isElite ? 0.97 : 0.985,
                      }
                }
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={HOME_VIEWPORT}
                transition={{
                  duration: reducedMotion ? 0.15 : 0.65,
                  delay: reducedMotion ? 0 : cardIndex * 0.14,
                  ease: HOME_EASE,
                }}
                className="h-full"
              >
                <div
                  onMouseMove={handleCardPointerMove}
                  onMouseEnter={() => setHoveredTierId(tier.id)}
                  onMouseLeave={() => setHoveredTierId(null)}
                  className={`group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-all duration-500 ease-out hover:-translate-y-2 sm:rounded-3xl sm:p-8 ${
                    isElite
                      ? "border-[#D6A94F]/75 bg-[#101E32] text-white shadow-2xl shadow-[#101E32]/20 hover:border-[#FFD97D] hover:shadow-[0_0_38px_rgba(214,169,79,0.42),0_20px_50px_rgba(16,30,50,0.35)]"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/65 text-[#172B43] hover:border-[#14D8CE] hover:bg-white hover:shadow-[0_0_32px_rgba(20,216,206,0.26),0_20px_45px_rgba(16,30,50,0.12)]"
                  } ${isOtherHovered ? "lg:scale-[0.988] lg:opacity-80 lg:saturate-75" : "opacity-100"}`}
                >
                  {/* Top foil accent ribbon on Elite plan */}
                  {isElite && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-[#D6A94F]/30 via-[#F5D68E] to-[#147D78]/60"
                    />
                  )}

                  {/* Cursor-tracking neon border beam & bright neon flare (zero React re-renders) */}
                  {!reducedMotion && (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-3xl p-[2px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        style={{
                          background: isElite
                            ? "radial-gradient(240px circle at var(--spotlight-x, 50%) var(--spotlight-y, 20%), rgba(255, 224, 128, 0.95), rgba(47, 209, 200, 0.45) 45%, transparent 75%)"
                            : "radial-gradient(240px circle at var(--spotlight-x, 50%) var(--spotlight-y, 20%), rgba(20, 224, 214, 0.95), rgba(214, 169, 79, 0.4) 45%, transparent 75%)",
                          WebkitMask:
                            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                          WebkitMaskComposite: "xor",
                          maskComposite: "exclude",
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-0 h-56 w-56 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                        style={{
                          transform:
                            "translate(calc(var(--spotlight-x, 180px) - 7rem), calc(var(--spotlight-y, 120px) - 7rem))",
                          background: isElite
                            ? "conic-gradient(from 90deg at 50% 50%, rgba(255, 217, 102, 0.34), rgba(47, 209, 200, 0.24), rgba(255, 217, 102, 0.34))"
                            : "conic-gradient(from 90deg at 50% 50%, rgba(20, 224, 214, 0.28), rgba(214, 169, 79, 0.2), rgba(20, 224, 214, 0.28))",
                        }}
                      />
                    </>
                  )}

                  {/* Decorative geometric corner watermark */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full transition-transform duration-700 ease-out group-hover:scale-125 ${
                      isElite
                        ? "bg-gradient-to-br from-[#D6A94F]/15 to-transparent"
                        : "bg-gradient-to-br from-[#147D78]/10 to-transparent"
                    }`}
                  />

                  <div className="relative z-10">
                    {/* Tier Header */}
                    <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative">
                          {isElite && !reducedMotion && (
                            <motion.span
                              aria-hidden="true"
                              animate={{
                                scale: [1, 1.24, 1],
                                opacity: [0.45, 0.12, 0.45],
                              }}
                              transition={{
                                duration: 3.2,
                                repeat: Infinity,
                                ease: "easeInOut",
                              }}
                              className="absolute inset-0 rounded-xl bg-[#D6A94F]"
                            />
                          )}
                          <span
                            className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-[-4deg] ${
                              isElite
                                ? "bg-[#D6A94F] text-[#101E32] shadow-md shadow-[#D6A94F]/25"
                                : "bg-[#101E32] text-white group-hover:bg-[#147D78]"
                            }`}
                          >
                            {isElite ? (
                              <Crown className="h-5 w-5" />
                            ) : (
                              <ShieldCheck className="h-5 w-5" />
                            )}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h3
                            className={`break-words font-heading text-xl font-extrabold sm:text-2xl ${
                              isElite ? "text-white" : "text-[#101E32]"
                            }`}
                          >
                            {tier.name}
                          </h3>
                          <p
                            className={`text-xs font-medium ${
                              isElite ? "text-slate-300" : "text-[#687586]"
                            }`}
                          >
                            {tier.subtitle}
                          </p>
                        </div>
                      </div>

                      {tier.badge && (
                        <div className="relative w-fit max-w-full justify-self-start overflow-hidden rounded-full sm:justify-self-end">
                          <Badge
                            variant={isElite ? "goldSolid" : "teal"}
                            className="max-w-full whitespace-normal text-center text-[10px] leading-4 sm:text-xs"
                          >
                            {tier.badge}
                          </Badge>
                          {isElite && !reducedMotion && (
                            <motion.span
                              aria-hidden="true"
                              animate={{ x: ["-130%", "230%"] }}
                              transition={{
                                duration: 2.8,
                                repeat: Infinity,
                                repeatDelay: 2.2,
                                ease: "easeInOut",
                              }}
                              className="pointer-events-none absolute inset-y-0 w-8 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/45 to-transparent"
                            />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Animated Pricing Band */}
                    <div
                      className={`relative mt-7 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 gap-y-1 border-y py-5 ${
                        isElite ? "border-white/10" : "border-[#E5E7EB]"
                      }`}
                    >
                      {!reducedMotion && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={HOME_VIEWPORT}
                          transition={{
                            duration: 0.85,
                            delay: 0.2 + cardIndex * 0.12,
                            ease: HOME_EASE,
                          }}
                          className={`pointer-events-none absolute top-[-1px] left-0 h-[1.5px] w-full origin-left ${
                            isElite
                              ? "bg-gradient-to-r from-[#D6A94F] via-[#F2D184]/70 to-transparent"
                              : "bg-gradient-to-r from-[#147D78]/70 via-[#D6A94F]/40 to-transparent"
                          }`}
                        />
                      )}
                      <span className="col-start-1 row-start-1 min-w-0">
                        <AnimatedFeeValue rawFee={tier.fee} isElite={isElite} />
                      </span>
                      <span
                        className={`col-start-1 row-start-2 text-xs font-semibold sm:text-sm ${
                          isElite ? "text-slate-300" : "text-[#687586]"
                        }`}
                      >
                        {tier.feePeriod}
                      </span>
                      <span
                        className={`col-start-2 row-start-2 whitespace-nowrap text-right text-[10px] font-semibold transition-transform duration-300 group-hover:translate-x-[-2px] sm:text-xs ${
                          isElite ? "text-[#D6A94F]" : "text-[#147D78]"
                        }`}
                      >
                        {tier.validity}
                      </span>
                    </div>

                    <p
                      className={`mt-5 text-sm leading-relaxed ${
                        isElite ? "text-slate-300" : "text-[#687586]"
                      }`}
                    >
                      {tier.description}
                    </p>

                    {/* Staggered & Tactile Benefits List */}
                    <div className="mt-6">
                      <p
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isElite ? "text-[#D6A94F]" : "text-[#147D78]"
                        }`}
                      >
                        Key Benefits
                      </p>
                      <ul className="mt-3 space-y-1.5 text-sm">
                        {tier.features.map((feat, featIdx) => (
                          <motion.li
                            key={feat}
                            initial={
                              reducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, x: -10 }
                            }
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={HOME_VIEWPORT}
                            transition={{
                              duration: 0.4,
                              delay: reducedMotion
                                ? 0
                                : 0.18 + cardIndex * 0.1 + featIdx * 0.055,
                              ease: HOME_EASE,
                            }}
                            className={`group/item flex items-start gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors duration-200 ${
                              isElite
                                ? "hover:bg-white/[0.06]"
                                : "hover:bg-[#147D78]/[0.07]"
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover/item:scale-110 group-hover/item:translate-x-0.5 ${
                                isElite
                                  ? "bg-[#D6A94F]/15 text-[#D6A94F]"
                                  : "bg-[#147D78]/12 text-[#147D78]"
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                            <span className="leading-snug">{feat}</span>
                          </motion.li>
                        ))}
                      </ul>
                    </div>

                    {/* Eligibility Callout */}
                    <div
                      className={`mt-6 rounded-2xl p-4 text-xs leading-relaxed transition-colors duration-300 ${
                        isElite
                          ? "border border-white/10 bg-white/[0.05] text-slate-300 group-hover:border-[#D6A94F]/35"
                          : "border border-[#E5E7EB] bg-white text-[#687586] group-hover:border-[#147D78]/35"
                      }`}
                    >
                      <strong
                        className={isElite ? "text-white" : "text-[#101E32]"}
                      >
                        Eligibility:
                      </strong>{" "}
                      {tier.eligibility}
                    </div>
                  </div>

                  {/* Magnetic CTA with Diagonal Light Sweep */}
                  <div className="relative z-10 mt-8">
                    <MagneticWrap className="w-full" strength={4}>
                      <Button
                        asChild
                        variant={isElite ? "gold" : "default"}
                        size="lg"
                        className="group/btn relative w-full overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.98]"
                      >
                        <Link
                          href={
                            isElite
                              ? "/membership/register?plan=lifetime"
                              : "/membership/register?plan=annual"
                          }
                        >
                          {!reducedMotion && (
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-24deg] transition-transform duration-700 ease-out group-hover/btn:translate-x-[360%] ${
                                isElite
                                  ? "bg-gradient-to-r from-transparent via-white/45 to-transparent"
                                  : "bg-gradient-to-r from-transparent via-white/20 to-transparent"
                              }`}
                            />
                          )}
                          <span className="relative z-10">
                            {isElite
                              ? "Register Lifetime Membership"
                              : "Become a Member"}
                          </span>
                          <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1.5" />
                        </Link>
                      </Button>
                    </MagneticWrap>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <Reveal delay={0.12}>
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/80 px-5 py-4 text-xs text-[#687586] transition-colors duration-300 hover:border-[#147D78]/35">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p>{membershipFeeVerificationNotice}</p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

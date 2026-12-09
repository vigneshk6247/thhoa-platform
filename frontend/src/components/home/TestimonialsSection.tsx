"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { testimonialsData } from "@/data/testimonials";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = testimonialsData[activeIndex];

  const handlePrev = () => {
    setActiveIndex(
      (prev) => (prev - 1 + testimonialsData.length) % testimonialsData.length
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % testimonialsData.length);
  };

  return (
    <section className="bg-[#F4F2ED] py-20 sm:py-24">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Member Voices"
              title="What Our Members Say About TNHOA"
              description="Verified feedback shared by hostel and PG owners benefiting from association support, compliance guidance, and peer solidarity."
            />

            <div className="mt-8 flex items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#182C45]">
                <SafeImage
                  src="/images/post3.jpeg"
                  alt="TNHOA community members"
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold text-[#101E32]">
                  2,000+ Members
                </p>
                <p className="text-xs font-medium text-[#687586]">
                  Connected across Chennai, OMR, Kanchipuram, Chengalpattu &amp;
                  Thiruvallur
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white p-8 shadow-lg shadow-[#101E32]/5 sm:p-10">
              <Quote className="h-10 w-10 text-[#D6A94F]" />

              <blockquote className="mt-6 min-h-[120px] font-heading text-xl font-semibold leading-relaxed text-[#101E32] sm:text-2xl">
                &ldquo;{active.quote}&rdquo;
              </blockquote>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] pt-6">
                <div className="flex items-center gap-3.5">
                  <div className="relative h-12 w-12 overflow-hidden rounded-full border border-[#E5E7EB] bg-[#F4F2ED]">
                    <SafeImage
                      src={active.avatar}
                      alt={active.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-heading text-base font-bold text-[#101E32]">
                      {active.name}
                    </p>
                    {active.designation && (
                      <p className="text-xs font-medium text-[#147D78]">
                        {active.designation}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous testimonial"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101E32] transition-colors hover:border-[#147D78] hover:text-[#147D78] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next testimonial"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101E32] transition-colors hover:border-[#147D78] hover:text-[#147D78] cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Pagination Dots */}
              <div className="mt-5 flex items-center gap-1.5">
                {testimonialsData.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-label={`View testimonial from ${t.name}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex
                        ? "w-7 bg-[#147D78]"
                        : "w-2 bg-[#E5E7EB] hover:bg-[#687586]/40"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

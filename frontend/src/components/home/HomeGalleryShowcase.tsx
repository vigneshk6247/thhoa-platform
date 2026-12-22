"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { GalleryPhoto } from "@/types";
import { cn } from "@/lib/utils";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import {
  ClipReveal,
  HOME_EASE,
  InteractiveMediaFrame,
} from "@/components/home/HomeMotion";

export function HomeGalleryShowcase({ photos }: { photos: GalleryPhoto[] }) {
  const lenis = useLenis();
  const reducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const galleryCategories = [
    "All",
    ...Array.from(new Set(photos.map((photo) => photo.category))),
  ];

  const filteredPhotos = useMemo(() => {
    return selectedCategory === "All"
      ? photos
      : photos.filter((p) => p.category === selectedCategory);
  }, [photos, selectedCategory]);
  const activePhoto = lightboxIndex !== null ? filteredPhotos[lightboxIndex] : null;
  const activeImages = activePhoto?.images?.length ? activePhoto.images : activePhoto ? [activePhoto.image] : [];

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrev = useCallback(() => {
    setSlideIndex((previous) => (previous - 1 + activeImages.length) % activeImages.length);
  }, [activeImages.length]);

  const showNext = useCallback(() => {
    setSlideIndex((previous) => (previous + 1) % activeImages.length);
  }, [activeImages.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    document.body.style.overflow = "hidden";
    lenis?.stop();
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      lenis?.start();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showPrev, showNext, lenis]);

  return (
    <div>
      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter homepage gallery photos"
        className="flex flex-wrap gap-2.5"
      >
        {galleryCategories.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setSelectedCategory(category);
                setLightboxIndex(null);
              }}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm cursor-pointer",
                isActive
                  ? "bg-[#101E32] text-white shadow-sm"
                  : "border border-[#E5E7EB] bg-white text-[#687586] hover:border-[#147D78]/40 hover:text-[#101E32]"
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Horizontal Showcase Mode */}
      {selectedCategory === "All" && !reducedMotion ? (
        <div className="marquee-group relative mt-6 overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#FAF8F4]/70 py-5">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#FAF8F4] to-transparent sm:w-16" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#FAF8F4] to-transparent sm:w-16" />

          <div className="flex w-max animate-marquee-slow gap-5 px-3">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex shrink-0 items-stretch gap-5"
              >
                {photos.map((photo, idx) => (
                  <button
                    key={`${dup}-${photo.id}`}
                    type="button"
                    tabIndex={dup === 1 ? -1 : 0}
                    onClick={() => { setLightboxIndex(idx); setSlideIndex(0); }}
                    className="group relative w-[280px] shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#182C45] text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D6A94F]/70 hover:shadow-xl sm:w-[340px] cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <InteractiveMediaFrame className="!absolute inset-0">
                        <SafeImage
                          src={photo.image}
                          alt={photo.title}
                          fill
                          sizes="340px"
                          className="object-cover"
                        />
                      </InteractiveMediaFrame>
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101E32]/90 via-[#101E32]/20 to-transparent"
                        aria-hidden="true"
                      />
                      <span className="pointer-events-none absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#101E32] opacity-0 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:opacity-100">
                        <Expand className="h-4 w-4" />
                      </span>
                      <div className="pointer-events-none absolute inset-x-4 bottom-3.5 transition-transform duration-300 group-hover:-translate-y-0.5">
                        <span className="inline-block rounded-full bg-[#147D78] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          {photo.category}
                        </span>
                        <h3 className="mt-1.5 line-clamp-1 font-heading text-sm font-bold text-white">
                          {photo.title}
                        </h3>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ))}
          </div>

          <p className="mt-4 px-6 text-center text-[11px] font-medium text-[#687586]">
            Hover to pause gallery stream • Click any photograph to inspect in
            full view
          </p>
        </div>
      ) : (
        /* Filtered / Reduced-Motion Horizontal Touch & Grid Strip */
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPhotos.map((photo, idx) => (
            <ClipReveal
              key={photo.id}
              direction="bottom"
              delay={Math.min(idx * 0.05, 0.2)}
              duration={0.7}
            >
              <button
                type="button"
                onClick={() => { setLightboxIndex(idx); setSlideIndex(0); }}
                className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#182C45] text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
              >
                <InteractiveMediaFrame className="!absolute inset-0">
                  <SafeImage
                    src={photo.image}
                    alt={photo.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                </InteractiveMediaFrame>
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101E32]/85 via-[#101E32]/20 to-transparent"
                  aria-hidden="true"
                />
                <span className="pointer-events-none absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#101E32] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <Expand className="h-4 w-4" />
                </span>
                <div className="pointer-events-none absolute inset-x-4 bottom-4">
                  <span className="inline-block rounded-full bg-[#147D78] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {photo.category}
                  </span>
                  <h3 className="mt-1.5 font-heading text-sm font-bold text-white">
                    {photo.title}
                  </h3>
                </div>
              </button>
            </ClipReveal>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#101E32]/90 p-4 backdrop-blur-sm"
            onClick={closeLightbox}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.25, ease: HOME_EASE }}
              className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#101E32] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div className="flex items-center gap-3">
                  <Badge variant="goldSolid">{activePhoto.category}</Badge>
                  <span className="text-xs font-medium text-slate-300">
                    {slideIndex + 1} / {activeImages.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative aspect-[16/10] w-full bg-[#0b1625]">
                {activeImages[slideIndex] && (
                  <SafeImage
                    src={activeImages[slideIndex]}
                    alt={`${activePhoto.title} ${slideIndex + 1}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 896px"
                    className="object-contain"
                  />
                )}

                {activeImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous photograph"
                      className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#101E32]/85 text-white border border-white/20 hover:bg-[#147D78] cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next photograph"
                      className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#101E32]/85 text-white border border-white/20 hover:bg-[#147D78] cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="p-6 text-white">
                <h3 className="font-heading text-lg font-bold">
                  {activePhoto.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {activePhoto.caption}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

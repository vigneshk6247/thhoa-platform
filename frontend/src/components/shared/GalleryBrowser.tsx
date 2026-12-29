"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLenis } from "lenis/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { GalleryPhoto } from "@/types";
import { cn } from "@/lib/utils";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { tnhoaService } from "@/services/api";
import { EmptyState } from "@/components/shared/EmptyState";

interface GalleryBrowserProps {
  photos: GalleryPhoto[];
  limit?: number;
  albumDetail?: boolean;
}

export function GalleryBrowser({ photos, limit, albumDetail = false }: GalleryBrowserProps) {
  const lenis = useLenis();
  const [items, setItems] = useState<GalleryPhoto[]>(photos);
  const albumSlug = albumDetail ? photos[0]?.slug : undefined;
  useEffect(() => {
    let active = true;
    void tnhoaService.getGallery().then((latest) => {
      if (!active) return;
      setItems(albumSlug
        ? latest.photos.filter((photo) => photo.slug === albumSlug)
        : latest.photos);
    });
    return () => {
      active = false;
    };
  }, [albumSlug]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const galleryCategories = [
    "All",
    ...Array.from(new Set(items.map((photo) => photo.category))),
  ];

  const filteredPhotos = useMemo(() => {
    const matches =
      selectedCategory === "All"
        ? items
        : items.filter((p) => p.category === selectedCategory);
    return limit ? matches.slice(0, limit) : matches;
  }, [items, selectedCategory, limit]);
  const activePhoto = lightboxIndex !== null ? filteredPhotos[lightboxIndex] : null;
  const activeImages = activePhoto?.images?.length ? activePhoto.images : activePhoto ? [activePhoto.image] : [];
  const selectedAlbum = filteredPhotos[0];
  const albumImages = albumDetail && selectedAlbum
    ? (selectedAlbum.images?.length ? selectedAlbum.images : [selectedAlbum.image])
    : [];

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
      {/* Category Filters */}
      {!albumDetail && (
        <div
          role="tablist"
          aria-label="Filter gallery photos by category"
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
                  "rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer",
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
      )}

      {/* Masonry-Style Responsive Composition */}
      {filteredPhotos.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No published gallery items"
            description="New official photographs will appear here when they are published."
          />
        </div>
      ) : albumDetail && selectedAlbum ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {albumImages.map((image, index) => (
            <motion.button
              key={`${image}-${index}`}
              type="button"
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              onClick={() => { setLightboxIndex(0); setSlideIndex(index); }}
              aria-label={`Open photo ${index + 1} from ${selectedAlbum.title}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] cursor-pointer"
            >
              <SafeImage
                src={image}
                alt={`${selectedAlbum.title} ${index + 1}`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-transform group-hover:scale-110">
                <Expand className="h-4 w-4" />
              </span>
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="mt-8 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {filteredPhotos.map((photo, index) => (
            <motion.figure
              key={photo.id || `${photo.image}-${photo.title}-${index}`}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs"
            >
              <button
                type="button"
                onClick={() => { setLightboxIndex(index); setSlideIndex(0); }}
                aria-label={`Open ${photo.title} in lightbox`}
                className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] cursor-pointer"
              >
                <div
                  className={cn(
                    "relative w-full overflow-hidden bg-[#182C45]",
                    photo.aspect === "portrait"
                      ? "aspect-[3/4]"
                      : photo.aspect === "square"
                        ? "aspect-square"
                        : "aspect-[16/11]"
                  )}
                >
                  <SafeImage
                    src={photo.image}
                    alt={photo.title}
                    fill
                    loading={
                      photo.image === "/images/Seetharaman.png"
                        ? "eager"
                        : "lazy"
                    }
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#101E32]/85 via-[#101E32]/15 to-transparent opacity-80 transition-opacity group-hover:opacity-95"
                    aria-hidden="true"
                  />
                  <span className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-transform group-hover:scale-110">
                    <Expand className="h-4 w-4" />
                  </span>
                  <div className="absolute right-4 bottom-4 left-4">
                    <Badge variant="goldSolid" className="mb-2 text-[10px]">
                      {photo.category}
                    </Badge>
                    <figcaption className="font-heading text-sm font-bold text-white sm:text-base">
                      {photo.title}
                    </figcaption>
                  </div>
                </div>
              </button>
            </motion.figure>
          ))}
        </div>
      )}

      {/* Accessible Lightbox */}
      <AnimatePresence>
        {activePhoto && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1422]/92 p-4 backdrop-blur-md"
            onClick={closeLightbox}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#101E32] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 text-white">
                <div className="flex items-center gap-3">
                  <Badge variant="goldSolid">{activePhoto.category}</Badge>
                  <span className="text-xs text-slate-300">{slideIndex + 1} / {activeImages.length}</span>
                </div>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative aspect-[16/10] w-full bg-[#09121e]">
                {activeImages[slideIndex] && (
                  <SafeImage
                    src={activeImages[slideIndex]}
                    alt={`${activePhoto.title} ${slideIndex + 1}`}
                    fill
                    sizes="90vw"
                    className="object-contain"
                  />
                )}

                {activeImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-3 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-[#101E32]/80 text-white border border-white/15 transition-colors hover:bg-[#147D78] cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-3 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-[#101E32]/80 text-white border border-white/15 transition-colors hover:bg-[#147D78] cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="border-t border-white/10 px-6 py-4 text-white">
                <h3 className="font-heading text-lg font-bold">
                  {activePhoto.title}
                </h3>
                <p className="mt-1 text-sm text-slate-300">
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

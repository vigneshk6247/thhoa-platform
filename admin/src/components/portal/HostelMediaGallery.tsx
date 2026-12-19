"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  ImagePlus,
  Images,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import {
  MAX_HOSTEL_PHOTOS,
  normalizeHostelPhotos,
} from "@/services/hostel.service";
import type { HostelPhotoItem, HostelRecord } from "@/types/portal";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LightboxEntry {
  id: string;
  kind: "LOGO" | "PHOTO";
  label: string;
  src: string;
  fileKey?: string;
}

interface HostelMediaGalleryProps {
  hostel: HostelRecord;
  compact?: boolean;
  editable?: boolean;
  onReplaceLogo?: (file: File) => void | Promise<void>;
  onDeleteLogo?: () => void | Promise<void>;
  onAddPhotos?: (files: FileList) => void | Promise<void>;
  onReplacePhoto?: (photoId: string, file: File) => void | Promise<void>;
  onDeletePhoto?: (photoId: string) => void | Promise<void>;
}

export function HostelMediaGallery({
  hostel,
  compact = false,
  editable = false,
  onReplaceLogo,
  onDeleteLogo,
  onAddPhotos,
  onReplacePhoto,
  onDeletePhoto,
}: HostelMediaGalleryProps) {
  const photos: HostelPhotoItem[] = normalizeHostelPhotos(hostel);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const addPhotosInputRef = useRef<HTMLInputElement>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement>(null);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);

  const lightboxEntries: LightboxEntry[] = [
    ...(hostel.logoPreviewUrl
      ? [
          {
            id: "logo",
            kind: "LOGO" as const,
            label: `${hostel.name} — Hostel Logo`,
            src: hostel.logoPreviewUrl,
            fileKey: hostel.logoFileKey,
          },
        ]
      : []),
    ...photos.map((p, idx) => ({
      id: p.id,
      kind: "PHOTO" as const,
      label: p.label || `Hostel Photo ${idx + 1}`,
      src: p.previewUrl,
      fileKey: p.fileKey,
    })),
  ];

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [resolvedFull, setResolvedFull] = useState<{
    fileKey: string;
    url: string;
  } | null>(null);

  const activeEntry =
    lightboxIndex !== null && lightboxEntries[lightboxIndex]
      ? lightboxEntries[lightboxIndex]
      : null;

  useEffect(() => {
    const key = activeEntry?.fileKey;
    if (!key) return;
    let cancelled = false;
    let objUrl: string | null = null;
    getOriginalFileFromIdb(key).then((stored) => {
      if (cancelled || !stored?.blob) return;
      objUrl = URL.createObjectURL(stored.blob);
      setResolvedFull({ fileKey: key, url: objUrl });
    });
    return () => {
      cancelled = true;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [activeEntry?.fileKey, activeEntry?.id]);

  const resolvedFullUrl =
    activeEntry?.fileKey && resolvedFull?.fileKey === activeEntry.fileKey
      ? resolvedFull.url
      : null;

  const openEntryById = (id: string) => {
    const idx = lightboxEntries.findIndex((e) => e.id === id);
    if (idx >= 0) setLightboxIndex(idx);
  };

  const triggerReplacePhoto = (photoId: string) => {
    setReplacingPhotoId(photoId);
    replacePhotoInputRef.current?.click();
  };

  const remainingSlots = Math.max(0, MAX_HOSTEL_PHOTOS - photos.length);

  return (
    <div className="space-y-3">
      {/* Hidden File Pickers when editable */}
      {editable && (
        <>
          <input
            ref={logoInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file && onReplaceLogo) void onReplaceLogo(file);
            }}
          />
          <input
            ref={addPhotosInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            multiple
            className="sr-only"
            onChange={(e) => {
              const files = e.target.files;
              if (files && files.length > 0 && onAddPhotos) {
                void onAddPhotos(files);
              }
              e.target.value = "";
            }}
          />
          <input
            ref={replacePhotoInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file && replacingPhotoId && onReplacePhoto) {
                void onReplacePhoto(replacingPhotoId, file);
              }
              setReplacingPhotoId(null);
            }}
          />
        </>
      )}

      {/* Header Row: Logo + Gallery Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-3">
        <div className="flex items-center gap-3 min-w-0">
          {hostel.logoPreviewUrl ? (
            <button
              type="button"
              onClick={() => openEntryById("logo")}
              title="Preview Hostel Logo"
              className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#D6A94F]/50 bg-white shadow-2xs cursor-pointer"
            >
              <SafeImage
                src={hostel.logoPreviewUrl}
                alt={`${hostel.name} Logo`}
                fill
                sizes="48px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#D6A94F]/50 bg-white text-[#101E32]">
              <Building2 className="h-5 w-5 text-[#147D78]" />
            </div>
          )}

          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#101E32]">
              {hostel.logoPreviewUrl ? "Hostel Logo & Gallery" : "Hostel Photo Gallery"}
            </p>
            <p className="text-[11px] text-[#687586]">
              {photos.length} / {MAX_HOSTEL_PHOTOS} photographs
              {hostel.logoPreviewUrl ? " • Logo attached" : " • No logo"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {editable && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-[11px]"
                onClick={() => logoInputRef.current?.click()}
              >
                <RefreshCw className="h-3 w-3" />
                <span>{hostel.logoPreviewUrl ? "Replace Logo" : "Upload Logo"}</span>
              </Button>
              {hostel.logoPreviewUrl && onDeleteLogo && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-[11px] text-red-600 hover:bg-red-50"
                  onClick={onDeleteLogo}
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete Logo</span>
                </Button>
              )}
            </>
          )}
          <Badge variant={photos.length > 0 ? "teal" : "muted"}>
            <Images className="h-3 w-3" />
            <span>
              {photos.length}/{MAX_HOSTEL_PHOTOS} Photos
            </span>
          </Badge>
        </div>
      </div>

      {/* Responsive Photo Gallery Grid */}
      {photos.length === 0 && !editable ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-[#FAF8F4]/70 px-4 py-5 text-center text-xs text-[#687586]">
          No hostel photographs uploaded yet.
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-2.5",
            compact
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-3 md:grid-cols-5"
          )}
        >
          {photos.map((photo, index) => (
            <div
              key={photo.id}
              className="group overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xs transition-all hover:border-[#147D78]/50"
            >
              <button
                type="button"
                onClick={() => openEntryById(photo.id)}
                className={cn(
                  "relative block w-full overflow-hidden bg-[#F4F2ED] cursor-pointer",
                  compact ? "h-24" : "h-28"
                )}
              >
                <SafeImage
                  src={photo.previewUrl}
                  alt={photo.label || `Hostel Photo ${index + 1}`}
                  fill
                  sizes="220px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-[#101E32]/80 px-2 py-0.5 text-[10px] font-bold text-white opacity-90 transition-opacity group-hover:opacity-100">
                  <Eye className="h-2.5 w-2.5" />
                  Preview
                </span>
              </button>

              <div className="flex items-center justify-between gap-1 px-2.5 py-1.5">
                <p className="truncate text-[11px] font-bold text-[#101E32]">
                  {photo.label || `Photo ${index + 1}`}
                </p>
                {editable && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title="Replace photo"
                      aria-label={`Replace ${photo.label}`}
                      onClick={() => triggerReplacePhoto(photo.id)}
                      className="rounded p-1 text-[#147D78] hover:bg-[#147D78]/10 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </button>
                    {onDeletePhoto && (
                      <button
                        type="button"
                        title="Delete photo"
                        aria-label={`Delete ${photo.label}`}
                        onClick={() => onDeletePhoto(photo.id)}
                        className="rounded p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {editable && remainingSlots > 0 && onAddPhotos && (
            <button
              type="button"
              onClick={() => addPhotosInputRef.current?.click()}
              className={cn(
                "flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#147D78]/40 bg-[#FAF8F4] p-3 text-center text-[#101E32] transition-colors hover:border-[#147D78] hover:bg-[#147D78]/5 cursor-pointer",
                compact ? "min-h-[120px]" : "min-h-[136px]"
              )}
            >
              <ImagePlus className="h-5 w-5 text-[#147D78]" />
              <span className="text-[11px] font-bold">Add Photo</span>
              <span className="text-[10px] text-[#687586]">
                {remainingSlots} slot{remainingSlots === 1 ? "" : "s"} left
              </span>
            </button>
          )}
        </div>
      )}

      {/* Lightbox Image Preview Modal */}
      <Dialog.Root
        open={lightboxIndex !== null && Boolean(activeEntry)}
        onOpenChange={(open) => !open && setLightboxIndex(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-[#0B1728]/85 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[80] max-h-[92dvh] w-[95vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-3xl border border-white/15 bg-[#101E32] text-white shadow-2xl">
            {activeEntry && (
              <div>
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div className="min-w-0">
                    <Dialog.Title className="truncate font-heading text-base font-extrabold">
                      {activeEntry.label}
                    </Dialog.Title>
                    <p className="text-xs text-slate-300">
                      {hostel.name} • Image {(lightboxIndex ?? 0) + 1} of{" "}
                      {lightboxEntries.length}
                    </p>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close image preview"
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                <div className="relative flex min-h-[200px] max-h-[65vh] items-center justify-center bg-[#0B1728] p-3 sm:min-h-[300px] sm:p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvedFullUrl ?? activeEntry.src}
                    alt={activeEntry.label}
                    className="max-h-[58vh] w-auto max-w-full rounded-2xl object-contain"
                  />

                  {lightboxEntries.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous image"
                        onClick={() =>
                          setLightboxIndex((prev) =>
                            prev === null
                              ? 0
                              : (prev - 1 + lightboxEntries.length) %
                                lightboxEntries.length
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2 text-white backdrop-blur-xs transition-colors hover:bg-white/25 cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next image"
                        onClick={() =>
                          setLightboxIndex((prev) =>
                            prev === null
                              ? 0
                              : (prev + 1) % lightboxEntries.length
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2 text-white backdrop-blur-xs transition-colors hover:bg-white/25 cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3">
                  <div className="flex flex-wrap gap-2">
                    {editable && activeEntry.kind === "LOGO" && (
                      <>
                        <Button
                          type="button"
                          variant="outlineLight"
                          size="sm"
                          onClick={() => logoInputRef.current?.click()}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Replace Logo</span>
                        </Button>
                        {onDeleteLogo && (
                          <Button
                            type="button"
                            variant="outlineLight"
                            size="sm"
                            onClick={() => {
                              onDeleteLogo();
                              setLightboxIndex(null);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-300" />
                            <span>Delete Logo</span>
                          </Button>
                        )}
                      </>
                    )}
                    {editable && activeEntry.kind === "PHOTO" && (
                      <>
                        <Button
                          type="button"
                          variant="outlineLight"
                          size="sm"
                          onClick={() => triggerReplacePhoto(activeEntry.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Replace Photo</span>
                        </Button>
                        {onDeletePhoto && (
                          <Button
                            type="button"
                            variant="outlineLight"
                            size="sm"
                            onClick={() => {
                              onDeletePhoto(activeEntry.id);
                              setLightboxIndex(null);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-300" />
                            <span>Delete Photo</span>
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="gold"
                    size="sm"
                    onClick={() => setLightboxIndex(null)}
                  >
                    Close Preview
                  </Button>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

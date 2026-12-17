"use client";

import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  Building2,
  Eye,
  ImagePlus,
  Images,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { saveOriginalFileToIdb } from "@/lib/indexedDbFiles";
import { MAX_HOSTEL_PHOTOS } from "@/services/hostel.service";
import type { HostelPhotoItem } from "@/types/portal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ACCEPTED_IMAGES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function encodeCompactHostelImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Image decode failed"));
    };
    img.src = objectUrl;
  });
}

export async function buildHostelPhotoItem(
  file: File,
  label: string
): Promise<HostelPhotoItem | null> {
  if (!ACCEPTED_IMAGES.includes(file.type)) {
    toast.error(`"${file.name}" is unsupported. Use JPG, JPEG, PNG, or WEBP.`);
    return null;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    toast.error(`"${file.name}" exceeds the 5 MB image limit.`);
    return null;
  }

  let previewUrl = URL.createObjectURL(file);
  try {
    const compact = await encodeCompactHostelImage(file);
    URL.revokeObjectURL(previewUrl);
    previewUrl = compact;
  } catch {
    // Keep object URL fallback
  }

  const fileKey = `hst-img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await saveOriginalFileToIdb(fileKey, file, file.name, file.type);

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
    fileKey,
    previewUrl,
    uploadedAt: new Date().toISOString(),
  };
}

export interface HostelLogoValue {
  previewUrl: string;
  fileName: string;
  fileKey?: string;
}

interface HostelPhotosUploaderProps {
  logo: HostelLogoValue | undefined;
  onLogoChange: (next: HostelLogoValue | undefined) => void;
  photos: HostelPhotoItem[];
  onPhotosChange: (next: HostelPhotoItem[]) => void;
}

export function HostelPhotosUploader({
  logo,
  onLogoChange,
  photos,
  onPhotosChange,
}: HostelPhotosUploaderProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [dragOver, setDragOver] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [previewModal, setPreviewModal] = useState<{
    label: string;
    src: string;
  } | null>(null);

  const handleLogoPick = async (file: File | undefined) => {
    if (!file) return;
    const item = await buildHostelPhotoItem(file, "Hostel Logo");
    if (!item) return;
    onLogoChange({
      previewUrl: item.previewUrl,
      fileName: item.fileName,
      fileKey: item.fileKey,
    });
  };

  const handleAddFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remaining = MAX_HOSTEL_PHOTOS - photos.length;
    if (remaining <= 0) {
      toast.warning(`Maximum ${MAX_HOSTEL_PHOTOS} hostel photographs allowed.`);
      return;
    }

    const picked = Array.from(fileList);
    if (picked.length > remaining) {
      toast.warning(
        `Only ${remaining} more photo slot(s) available (max ${MAX_HOSTEL_PHOTOS} photos). Extra files were skipped.`
      );
    }

    const slice = picked.slice(0, remaining);
    const created: HostelPhotoItem[] = [];
    for (let i = 0; i < slice.length; i += 1) {
      const idx = photos.length + created.length + 1;
      const item = await buildHostelPhotoItem(slice[i], `Hostel Photo ${idx}`);
      if (item) created.push(item);
    }

    if (created.length > 0) {
      onPhotosChange([...photos, ...created].slice(0, MAX_HOSTEL_PHOTOS));
    }
  };

  const handleReplacePhoto = async (
    photoId: string,
    file: File | undefined
  ) => {
    if (!file) return;
    const existing = photos.find((p) => p.id === photoId);
    const item = await buildHostelPhotoItem(
      file,
      existing?.label ?? "Hostel Photo"
    );
    if (!item) return;
    onPhotosChange(
      photos.map((p) => (p.id === photoId ? { ...item, id: photoId } : p))
    );
    toast.success("Hostel photograph replaced.");
  };

  const handleDeletePhoto = (photoId: string) => {
    onPhotosChange(photos.filter((p) => p.id !== photoId));
  };

  const handleLabelChange = (photoId: string, label: string) => {
    onPhotosChange(
      photos.map((p) => (p.id === photoId ? { ...p, label } : p))
    );
  };

  const remaining = MAX_HOSTEL_PHOTOS - photos.length;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Hostel Logo Uploader */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4]/70 p-4 lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-heading text-sm font-bold text-[#101E32]">
                Hostel Logo
              </p>
              <p className="text-[11px] text-[#687586]">
                Optional • JPG, PNG, WEBP (max 5 MB)
              </p>
            </div>
            <Badge variant="muted">Optional</Badge>
          </div>

          <input
            ref={logoInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="sr-only"
            onChange={(e) => {
              void handleLogoPick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {!logo ? (
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E5E7EB] bg-white px-4 py-6 text-center transition-colors hover:border-[#147D78] cursor-pointer"
            >
              <Building2 className="h-7 w-7 text-[#147D78]" />
              <span className="mt-2 text-xs font-semibold text-[#101E32]">
                Upload Hostel Logo
              </span>
              <span className="mt-0.5 text-[11px] text-[#687586]">
                Displayed in hostel gallery
              </span>
            </button>
          ) : (
            <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-3">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo.previewUrl}
                  alt="Hostel logo preview"
                  className="h-16 w-16 shrink-0 rounded-xl border border-[#E5E7EB] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#101E32]">
                    {logo.fileName}
                  </p>
                  <p className="text-[11px] text-[#147D78]">Logo attached</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPreviewModal({
                      label: "Hostel Logo",
                      src: logo.previewUrl,
                    })
                  }
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Replace</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => onLogoChange(undefined)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Hostel Photos Gallery Uploader (Max 5) */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4]/70 p-4 lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-heading text-sm font-bold text-[#101E32]">
                Hostel Photographs (Max {MAX_HOSTEL_PHOTOS})
              </p>
              <p className="text-[11px] text-[#687586]">
                Upload building exterior, name board, rooms, or reception photos
                (JPG, PNG, WEBP up to 5 MB each).
              </p>
            </div>
            <Badge
              variant={photos.length >= MAX_HOSTEL_PHOTOS ? "goldSolid" : "teal"}
            >
              <Images className="h-3 w-3" />
              <span>
                {photos.length} / {MAX_HOSTEL_PHOTOS} Photos
              </span>
            </Badge>
          </div>

          <input
            ref={addInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            multiple
            className="sr-only"
            onChange={(e) => {
              void handleAddFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (replacingId) {
                void handleReplacePhoto(replacingId, file);
              }
              setReplacingId(null);
            }}
          />

          {remaining > 0 && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => addInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  addInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void handleAddFiles(e.dataTransfer.files);
              }}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition-colors cursor-pointer",
                dragOver
                  ? "border-[#147D78] bg-[#147D78]/8"
                  : "border-[#E5E7EB] bg-white hover:border-[#147D78]/60"
              )}
            >
              <UploadCloud className="h-6 w-6 text-[#147D78]" />
              <p className="mt-1.5 text-xs font-semibold text-[#101E32]">
                Drag &amp; drop up to {remaining} photo
                {remaining === 1 ? "" : "s"}, or{" "}
                <span className="text-[#147D78] underline">browse</span>
              </p>
            </div>
          )}

          {photos.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white"
                >
                  <div className="relative h-28 w-full bg-[#F4F2ED]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.previewUrl}
                      alt={photo.label || `Hostel Photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded-md bg-[#101E32]/80 px-2 py-0.5 text-[10px] font-bold text-white">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="space-y-2 p-2.5">
                    <Input
                      value={photo.label}
                      onChange={(e) =>
                        handleLabelChange(photo.id, e.target.value)
                      }
                      placeholder={`Photo ${idx + 1} label`}
                      className="h-8 px-2.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() =>
                          setPreviewModal({
                            label: photo.label || `Hostel Photo ${idx + 1}`,
                            src: photo.previewUrl,
                          })
                        }
                      >
                        <Eye className="h-3 w-3" />
                        <span>Preview</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => {
                          setReplacingId(photo.id);
                          replaceInputRef.current?.click();
                        }}
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Replace</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[11px] text-red-600 hover:bg-red-50"
                        onClick={() => handleDeletePhoto(photo.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {remaining > 0 && (
                <button
                  type="button"
                  onClick={() => addInputRef.current?.click()}
                  className="flex min-h-[160px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#147D78]/40 bg-white p-3 text-center text-[#101E32] transition-colors hover:border-[#147D78] hover:bg-[#147D78]/5 cursor-pointer"
                >
                  <ImagePlus className="h-5 w-5 text-[#147D78]" />
                  <span className="text-xs font-bold">Add Photo</span>
                  <span className="text-[11px] text-[#687586]">
                    {remaining} remaining
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog.Root
        open={Boolean(previewModal)}
        onOpenChange={(open) => !open && setPreviewModal(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[80] max-h-[92dvh] w-[92vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-3xl bg-white p-4 shadow-2xl sm:p-5">
            {previewModal && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                  <Dialog.Title className="font-heading text-base font-extrabold text-[#101E32]">
                    {previewModal.label}
                  </Dialog.Title>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close preview"
                      className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="flex max-h-[65vh] items-center justify-center rounded-2xl bg-[#F4F2ED] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewModal.src}
                    alt={previewModal.label}
                    className="max-h-[58vh] w-auto rounded-xl object-contain"
                  />
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

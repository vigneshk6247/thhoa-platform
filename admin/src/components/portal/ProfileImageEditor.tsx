"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import NextImage from "next/image";
import { Camera, ImagePlus, LoaderCircle, Move, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/shared/SafeImage";

const CROP_SIZE = 256;
const OUTPUT_SIZE = 512;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface SourceImage {
  fileName: string;
  image: HTMLImageElement;
}

interface ProfileImageEditorProps {
  name: string;
  photo?: string;
  disabled?: boolean;
  onUpload: (file: File) => Promise<void>;
  onRemove?: () => Promise<void>;
}

export function ProfileImageEditor({
  name,
  photo,
  disabled = false,
  onUpload,
  onRemove,
}: ProfileImageEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cropRef = useRef<HTMLDivElement>(null);
  const sourceUrlRef = useRef<string | null>(null);
  const dragRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<SourceImage | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
  }, []);

  const clearSource = () => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    sourceUrlRef.current = null;
    setSource(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const chooseImage = (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.has(file.type)) {
      toast.error("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Choose an image smaller than 10 MB.");
      return;
    }

    const url = URL.createObjectURL(file);
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    sourceUrlRef.current = url;
    const image = new Image();
    image.onload = () => {
      if (sourceUrlRef.current !== url) return;
      setSource({ fileName: file.name, image });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setOpen(true);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      if (sourceUrlRef.current === url) sourceUrlRef.current = null;
      toast.error("The selected image could not be opened.");
    };
    image.src = url;
  };

  const baseScale = source
    ? Math.max(CROP_SIZE / source.image.width, CROP_SIZE / source.image.height)
    : 1;
  const renderedWidth = source ? source.image.width * baseScale * zoom : CROP_SIZE;
  const renderedHeight = source ? source.image.height * baseScale * zoom : CROP_SIZE;
  const maxOffsetX = Math.max(0, (renderedWidth - CROP_SIZE) / 2);
  const maxOffsetY = Math.max(0, (renderedHeight - CROP_SIZE) / 2);

  const clampOffset = (x: number, y: number) => ({
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, x)),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, y)),
  });

  const handleZoom = (value: number) => {
    if (!source) return;
    setZoom(value);
    const scale =
      Math.max(CROP_SIZE / source.image.width, CROP_SIZE / source.image.height) *
      value;
    setOffset((current) => ({
      x: Math.max(
        -(source.image.width * scale - CROP_SIZE) / 2,
        Math.min((source.image.width * scale - CROP_SIZE) / 2, current.x)
      ),
      y: Math.max(
        -(source.image.height * scale - CROP_SIZE) / 2,
        Math.min((source.image.height * scale - CROP_SIZE) / 2, current.y)
      ),
    }));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!source) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setOffset(
      clampOffset(
        drag.offsetX + event.clientX - drag.x,
        drag.offsetY + event.clientY - drag.y
      )
    );
  };

  const createCroppedFile = async () => {
    if (!source) throw new Error("Choose an image before saving.");
    const scale = baseScale * zoom;
    const imageLeft = (CROP_SIZE - renderedWidth) / 2 + offset.x;
    const imageTop = (CROP_SIZE - renderedHeight) / 2 + offset.y;
    const sourceX = Math.max(0, -imageLeft / scale);
    const sourceY = Math.max(0, -imageTop / scale);
    const sourceSize = Math.min(
      CROP_SIZE / scale,
      source.image.width - sourceX,
      source.image.height - sourceY
    );
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image editing is not supported by this browser.");
    context.drawImage(
      source.image,
      sourceX,
      sourceY,
      sourceSize,
      sourceSize,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE
    );
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error("Could not crop the selected image.")),
        "image/png"
      );
    });
    const baseName = source.fileName.replace(/\.[^.]+$/, "") || "profile";
    return new File([blob], `${baseName}-profile.png`, { type: "image/png" });
  };

  const save = async () => {
    setSaving(true);
    try {
      await onUpload(await createCroppedFile());
      setOpen(false);
      clearSource();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload profile image.");
    } finally {
      setSaving(false);
    }
  };

  const changeOpen = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen && !saving) clearSource();
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow-sm">
        <SafeImage
          src={photo || "/images/user-icon.webp"}
          alt={`${name} profile image`}
          fill
          sizes="80px"
          className="object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-heading text-base font-extrabold text-[#101E32]">Profile Image</h2>
        <p className="mt-1 text-xs text-[#687586]">
          JPEG, PNG, or WebP up to 10 MB. Crop, zoom, and reposition before uploading.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            chooseImage(file);
          }}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || saving}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="h-3.5 w-3.5" />
            {photo ? "Change image" : "Upload image"}
          </Button>
          {photo && onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || saving}
              className="text-red-600 hover:bg-red-50"
              onClick={() => void onRemove()}
            >
              Remove
            </Button>
          )}
        </div>
      </div>

      <Dialog.Root open={open} onOpenChange={changeOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-[#0B1728]/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-[80] max-h-[92vh] w-[94vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                  Adjust profile image
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-[#687586]">
                  Drag to reposition, then adjust the zoom.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close image editor"
                  className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED]"
                  disabled={saving}
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            <div
              ref={cropRef}
              className="relative mx-auto mt-5 h-64 w-64 touch-none overflow-hidden rounded-2xl bg-[#101E32] cursor-move"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
              aria-label="Drag image to reposition crop"
            >
              {source ? (
                <NextImage
                  src={source.image.src}
                  alt="Selected image crop preview"
                  width={Math.ceil(renderedWidth)}
                  height={Math.ceil(renderedHeight)}
                  unoptimized
                  draggable={false}
                  className="pointer-events-none absolute max-w-none select-none"
                  style={{
                    width: renderedWidth,
                    height: renderedHeight,
                    left: `calc(50% + ${offset.x}px)`,
                    top: `calc(50% + ${offset.y}px)`,
                    transform: "translate(-50%, -50%)",
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-white">
                  <ImagePlus className="h-8 w-8" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/70" />
              <Move className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 text-white drop-shadow" />
            </div>

            <label className="mt-5 block text-xs font-bold text-[#101E32]" htmlFor="profile-image-zoom">
              Zoom
            </label>
            <input
              id="profile-image-zoom"
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => handleZoom(Number(event.target.value))}
              className="mt-2 w-full accent-[#147D78]"
            />
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" disabled={saving} onClick={() => changeOpen(false)}>
                Cancel
              </Button>
              <Button type="button" variant="teal" disabled={!source || saving} onClick={() => void save()}>
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                {saving ? "Uploading..." : "Use this image"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

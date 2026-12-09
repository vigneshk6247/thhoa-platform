"use client";

import { useRef, useState } from "react";
import {
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { DocumentKind, UploadedDocumentMeta } from "@/types/portal";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface DocumentDropzoneProps {
  kind: DocumentKind;
  label: string;
  helperText: string;
  required?: boolean;
  acceptPdf?: boolean;
  value?: UploadedDocumentMeta;
  error?: string;
  onChange: (doc: UploadedDocumentMeta | undefined) => void;
}

const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const PDF_TYPES = ["application/pdf"];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function createCompactDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 480;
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
        const dataUrl = canvas.toDataURL("image/jpeg", 0.65);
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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("FileReader returned non-string result"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function DocumentDropzone({
  kind,
  label,
  helperText,
  required = false,
  acceptPdf = false,
  value,
  error,
  onChange,
}: DocumentDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const allowedTypes = acceptPdf ? [...IMAGE_TYPES, ...PDF_TYPES] : IMAGE_TYPES;
  const acceptAttr = acceptPdf
    ? ".jpg,.jpeg,.png,.webp,.pdf"
    : ".jpg,.jpeg,.png,.webp";

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);

    if (!allowedTypes.includes(file.type)) {
      setLocalError(
        acceptPdf
          ? "Unsupported format. Upload JPG, JPEG, PNG, WEBP, or PDF."
          : "Unsupported format. Upload JPG, JPEG, PNG, or WEBP."
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setLocalError("File exceeds the 5 MB demo upload limit.");
      return;
    }

    if (value?.previewUrl && value.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(value.previewUrl);
    }

    let previewUrl = URL.createObjectURL(file);
    // Store compact data URLs for images and small PDFs so previews work across tabs & reloads
    if (IMAGE_TYPES.includes(file.type)) {
      try {
        const compact = await createCompactDataUrl(file);
        URL.revokeObjectURL(previewUrl);
        previewUrl = compact;
      } catch {
        // Fall back to in-memory blob URL
      }
    } else if (PDF_TYPES.includes(file.type) && file.size <= 1.2 * 1024 * 1024) {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        URL.revokeObjectURL(previewUrl);
        previewUrl = dataUrl;
      } catch {
        // Fall back to in-memory blob URL
      }
    }

    onChange({
      kind,
      label,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      uploadedAt: new Date().toISOString(),
      required,
      expiryDate: value?.expiryDate,
      previewUrl,
    });
  };

  const handleRemove = () => {
    if (value?.previewUrl && value.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(value.previewUrl);
    }
    setLocalError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onChange(undefined);
  };

  const displayError = localError || error;
  const isImage = value?.mimeType.startsWith("image/");

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-heading text-sm font-bold text-[#101E32]">
            {label}
          </span>
          <p className="mt-0.5 text-xs text-[#687586]">{helperText}</p>
        </div>
        <Badge variant={required ? "gold" : "muted"}>
          {required ? "Required" : "Optional"}
        </Badge>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        className="sr-only"
        aria-label={label}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!value ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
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
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors cursor-pointer",
            dragOver
              ? "border-[#147D78] bg-[#147D78]/8"
              : "border-[#E5E7EB] bg-[#F4F2ED]/50 hover:border-[#147D78]/60 hover:bg-[#F4F2ED]"
          )}
        >
          <UploadCloud className="h-7 w-7 text-[#147D78]" />
          <p className="mt-2.5 text-xs font-semibold text-[#101E32]">
            Drag &amp; drop file here, or{" "}
            <span className="text-[#147D78] underline">browse</span>
          </p>
          <p className="mt-1 text-[11px] text-[#687586]">
            {acceptPdf
              ? "Supports JPG, JPEG, PNG, WEBP, PDF (max 5 MB)"
              : "Supports JPG, JPEG, PNG, WEBP (max 5 MB)"}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            {isImage && value.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value.previewUrl}
                alt={`${label} preview`}
                className="h-16 w-16 shrink-0 rounded-xl border border-[#E5E7EB] object-cover bg-white"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#147D78]">
                {value.mimeType === "application/pdf" ? (
                  <FileText className="h-7 w-7" />
                ) : (
                  <ImageIcon className="h-7 w-7" />
                )}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#101E32]">
                {value.fileName}
              </p>
              <p className="mt-0.5 text-xs text-[#687586]">
                {formatBytes(value.fileSize)} • In-memory demo preview
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Replace</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </Button>
          </div>
        </div>
      )}

      {displayError && (
        <p className="mt-2 text-xs font-medium text-red-600">{displayError}</p>
      )}
    </div>
  );
}

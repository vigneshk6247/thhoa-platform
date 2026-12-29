"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SafeImageProps extends Omit<ImageProps, "onError"> {
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export function SafeImage({
  src,
  alt,
  className,
  fallbackLabel,
  fallbackClassName,
  ...props
}: SafeImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps["src"] | null>(null);

  if (failedSource === src || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex h-full w-full flex-col items-center justify-center bg-[#182C45] p-6 text-center text-white/80",
          fallbackClassName
        )}
      >
        <Building2 className="mb-2 h-8 w-8 text-[#D6A94F]" />
        <span className="text-xs font-medium tracking-wide">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailedSource(src)}
      unoptimized={
        typeof src === "string" &&
        /^(https?:\/\/|blob:|data:)/i.test(src)
      }
      {...props}
    />
  );
}

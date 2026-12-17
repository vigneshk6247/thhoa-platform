"use client";

import { useEffect, useState } from "react";
import type { ImageProps } from "next/image";
import { apiDownload } from "@/services/api-client";
import type { MemberAccount } from "@/types/portal";
import { SafeImage } from "@/components/shared/SafeImage";

interface MemberProfilePhotoProps extends Omit<ImageProps, "src" | "alt" | "onError"> {
  member: Pick<
    MemberAccount,
    "ownerPhoto" | "ownerPhotoDocumentId" | "profilePhotoUrl"
  >;
  alt: string;
}

export function MemberProfilePhoto({
  member,
  alt,
  ...imageProps
}: MemberProfilePhotoProps) {
  const [resolvedPhoto, setResolvedPhoto] = useState<{
    documentId: string;
    url: string;
  } | null>(null);
  const documentId = member.ownerPhotoDocumentId;

  useEffect(() => {
    if (!documentId) return;
    let active = true;
    let objectUrl: string | undefined;
    void apiDownload(
      `/applications/documents/${encodeURIComponent(documentId)}/preview`
    )
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) {
          setResolvedPhoto({ documentId, url: objectUrl });
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [documentId]);

  const src =
    member.profilePhotoUrl ??
    (documentId && resolvedPhoto?.documentId === documentId
      ? resolvedPhoto.url
      : undefined) ??
    member.ownerPhoto ??
    "/images/user-icon.webp";

  return <SafeImage src={src} alt={alt} {...imageProps} />;
}

import { apiDownload } from "@/services/api-client";

export function adminProfilePhotoEndpoint(
  userId: string,
  isCurrentUser: boolean,
  photoSource?: string
): string {
  const endpoint = isCurrentUser
    ? "/me/profile-photo"
    : `/admin/profile-photos/${encodeURIComponent(userId)}`;
  const version = photoSource
    ? new URL(photoSource, "https://tnhoa.invalid").searchParams.get("v")
    : null;
  return version ? `${endpoint}?v=${encodeURIComponent(version)}` : endpoint;
}

export async function loadAdminProfileImage(
  userId: string,
  isCurrentUser: boolean,
  photoSource?: string
): Promise<HTMLImageElement | null> {
  const blob = await apiDownload(
    adminProfilePhotoEndpoint(userId, isCurrentUser, photoSource)
  );
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function loadMemberProfileImage(
  documentId: string
): Promise<HTMLImageElement | null> {
  const blob = await apiDownload(
    `/applications/documents/${encodeURIComponent(documentId)}/preview`
  );
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

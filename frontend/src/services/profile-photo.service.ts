import { apiDownload } from "@/services/api-client";

export async function loadAdminProfileImage(
  userId: string,
  isCurrentUser: boolean
): Promise<HTMLImageElement | null> {
  const endpoint = isCurrentUser
    ? "/me/profile-photo"
    : `/admin/profile-photos/${encodeURIComponent(userId)}`;
  const blob = await apiDownload(endpoint);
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

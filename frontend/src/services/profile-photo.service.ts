import { apiDownload } from "@/services/api-client";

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

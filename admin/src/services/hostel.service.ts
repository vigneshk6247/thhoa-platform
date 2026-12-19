import type { HostelFormInput } from "@/schemas/membership";
import type { HostelPhotoItem, HostelRecord } from "@/types/portal";
import { getOriginalFileFromIdb } from "@/lib/indexedDbFiles";
import { apiRequest } from "@/services/api-client";

export const MAX_HOSTEL_PHOTOS = 5;

export function normalizeHostelPhotos(
  hostel: Pick<
    HostelRecord,
    "id" | "photos" | "buildingPhotoUrl" | "nameBoardPhotoUrl" | "updatedAt"
  >
): HostelPhotoItem[] {
  if (Array.isArray(hostel.photos)) {
    return hostel.photos.slice(0, MAX_HOSTEL_PHOTOS);
  }
  const derived: HostelPhotoItem[] = [];
  if (hostel.buildingPhotoUrl) {
    derived.push({
      id: `${hostel.id}-building`,
      label: "Building Exterior",
      fileName: "building-exterior.jpg",
      mimeType: "image/jpeg",
      previewUrl: hostel.buildingPhotoUrl,
      uploadedAt: hostel.updatedAt,
    });
  }
  if (hostel.nameBoardPhotoUrl) {
    derived.push({
      id: `${hostel.id}-nameboard`,
      label: "Hostel Name Board",
      fileName: "hostel-nameboard.jpg",
      mimeType: "image/jpeg",
      previewUrl: hostel.nameBoardPhotoUrl,
      uploadedAt: hostel.updatedAt,
    });
  }
  return derived;
}

export const hostelService = {
  async createHostel(
    data: HostelFormInput & {
      district: string;
      category: "MENS" | "WOMENS";
    }
  ) {
    const { hostel } = await apiRequest<{ hostel: { id?: string; _id?: string } }>(
      "/hostels",
      { method: "POST", body: JSON.stringify(data) }
    );
    const id = hostel.id ?? hostel._id;
    if (!id) throw new Error("The API returned a hostel without an ID.");
    return id;
  },

  async updateHostel(
    hostelId: string,
    data: HostelFormInput & {
      district: string;
      category: "MENS" | "WOMENS";
    }
  ) {
    await apiRequest(`/hostels/${encodeURIComponent(hostelId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async reviewHostel(
    hostelId: string,
    decision: "APPROVED" | "REJECTED",
    reason?: string
  ) {
    await apiRequest(`/hostels/${encodeURIComponent(hostelId)}/review`, {
      method: "POST",
      body: JSON.stringify({ decision, reason }),
    });
  },

  async uploadHostelDocument(
    hostelId: string,
    kind: "passportPhoto" | "nameBoardPhoto" | "aadhaarCard" | "hostelLicence" | "OTHER",
    fileKey: string,
    media?: {
      mediaType: "LOGO" | "PHOTO";
      mediaId: string;
      label: string;
    }
  ) {
    const original = await getOriginalFileFromIdb(fileKey);
    if (!original) {
      throw new Error("The selected file is no longer available. Please upload it again.");
    }
    const formData = new FormData();
    formData.append("kind", kind);
    if (media) {
      formData.append("mediaType", media.mediaType);
      formData.append("mediaId", media.mediaId);
      formData.append("label", media.label);
    }
    formData.append("file", original.blob, original.fileName);
    const { document } = await apiRequest<{
      document: { id: string; kind: string };
    }>(`/hostels/${encodeURIComponent(hostelId)}/documents`, {
      method: "POST",
      body: formData,
    });
    return document;
  },

  deleteHostelMedia(hostelId: string, mediaId: string) {
    return apiRequest<void>(
      `/hostels/${encodeURIComponent(hostelId)}/media/${encodeURIComponent(mediaId)}`,
      { method: "DELETE" }
    );
  },

  deleteHostelDocument(documentId: string) {
    return apiRequest<void>(
      `/hostels/documents/${encodeURIComponent(documentId)}`,
      { method: "DELETE" }
    );
  },

  createHostelRecord(
    ownerId: string,
    data: HostelFormInput,
    media: {
      logoPreviewUrl?: string;
      logoFileName?: string;
      logoFileKey?: string;
      buildingPhotoUrl?: string;
      nameBoardPhotoUrl?: string;
      photos?: HostelPhotoItem[];
    },
    payment?: {
      paymentRef?: string;
      feePaid?: number;
      district?: string;
      certificateNumber?: string;
      isPrimaryBranch?: boolean;
    }
  ): HostelRecord {
    const now = new Date().toISOString();
    const cappedPhotos = media.photos
      ? media.photos.slice(0, MAX_HOSTEL_PHOTOS)
      : undefined;
    const firstPhoto = cappedPhotos?.[0]?.previewUrl ?? media.buildingPhotoUrl;
    const secondPhoto = cappedPhotos?.[1]?.previewUrl ?? media.nameBoardPhotoUrl;

    return {
      id: `hst-${Date.now()}`,
      ownerId,
      name: data.name,
      category: data.category,
      bedCapacity: data.bedCapacity,
      district: payment?.district,
      area: data.area,
      address: data.address,
      pinCode: data.pinCode,
      contactNumber: data.contactNumber,
      additionalInfo: data.additionalInfo,
      logoPreviewUrl: media.logoPreviewUrl,
      logoFileName: media.logoFileName,
      logoFileKey: media.logoFileKey,
      buildingPhotoUrl: firstPhoto ?? "/images/tem1.png",
      nameBoardPhotoUrl: secondPhoto ?? "/images/post1.jpeg",
      photos:
        cappedPhotos ??
        [
          {
            id: `hst-photo-${Date.now()}-1`,
            label: "Building Exterior",
            fileName: "building-exterior.jpg",
            mimeType: "image/jpeg",
            previewUrl: firstPhoto ?? "/images/tem1.png",
            uploadedAt: now,
          },
          {
            id: `hst-photo-${Date.now()}-2`,
            label: "Hostel Name Board",
            fileName: "hostel-nameboard.jpg",
            mimeType: "image/jpeg",
            previewUrl: secondPhoto ?? "/images/post1.jpeg",
            uploadedAt: now,
          },
        ],
      paymentRef: payment?.paymentRef,
      feePaid: payment?.feePaid ?? 0,
      registrationStatus: "ACTIVE",
      certificateNumber: payment?.certificateNumber,
      registeredDate: now.slice(0, 10),
      isPrimaryBranch: payment?.isPrimaryBranch ?? false,
      createdAt: now,
      updatedAt: now,
    };
  },
};

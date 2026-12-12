import type { HostelFormInput } from "@/schemas/membership";
import type { HostelPhotoItem, HostelRecord } from "@/types/portal";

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

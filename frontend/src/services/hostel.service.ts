import type { HostelFormInput } from "@/schemas/membership";
import type { HostelRecord } from "@/types/portal";

export const hostelService = {
  createHostelRecord(
    ownerId: string,
    data: HostelFormInput,
    media: {
      logoPreviewUrl?: string;
      buildingPhotoUrl?: string;
      nameBoardPhotoUrl?: string;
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
      buildingPhotoUrl: media.buildingPhotoUrl ?? "/images/tem1.png",
      nameBoardPhotoUrl: media.nameBoardPhotoUrl ?? "/images/post1.jpeg",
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

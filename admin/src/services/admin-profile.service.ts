import { apiRequest } from "@/services/api-client";
import type { AuthUser } from "@/services/auth.service";

export const adminProfileService = {
  async uploadProfilePhoto(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const { user } = await apiRequest<{ user: AuthUser }>("/me/profile-photo", {
      method: "POST",
      body: formData,
    });
    return user;
  },

  async removeProfilePhoto() {
    const { user } = await apiRequest<{ user: AuthUser }>("/me/profile-photo", {
      method: "DELETE",
    });
    return user;
  },
};

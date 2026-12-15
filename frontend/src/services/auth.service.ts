import { apiRequest } from "@/services/api-client";
import type { AdminScope } from "@/types/portal";

export interface AuthUser {
  id: string;
  email: string;
  ownerName: string;
  phone?: string;
  role: "MEMBER" | "AREA_ADMIN" | "ADMIN" | "SUPER_ADMIN";
  assignedAreas?: string[];
  scope?: AdminScope;
}

interface AuthResponse {
  user: AuthUser;
}

export const authService = {
  requestRegistrationOtp(data: {
    email: string;
    password: string;
    ownerName: string;
    phone: string;
  }) {
    return apiRequest<{ email: string; expiresInSeconds: number }>(
      "/auth/register",
      { method: "POST", body: JSON.stringify(data) }
    );
  },

  resendRegistrationOtp(email: string) {
    return apiRequest<{ message: string; expiresInSeconds: number }>(
      "/auth/resend-otp",
      { method: "POST", body: JSON.stringify({ email }) }
    );
  },

  async verifyRegistrationOtp(email: string, otp: string) {
    const response = await apiRequest<AuthResponse>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });
    return response.user;
  },

  async login(email: string, password: string) {
    const response = await apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return response.user;
  },

  async currentUser() {
    const response = await apiRequest<AuthResponse>("/auth/me");
    return response.user;
  },

  async currentProfile() {
    const response = await apiRequest<AuthResponse>("/me/profile");
    return response.user;
  },

  logout() {
    return apiRequest<void>("/auth/logout", { method: "POST" });
  },
};

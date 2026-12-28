import { apiRequest } from "@/services/api-client";
import type { AdminScope } from "@/types/portal";

export interface AuthUser {
  id: string;
  email: string;
  ownerName: string;
  phone?: string;
  role: "MEMBER" | "AREA_ADMIN" | "ADMIN" | "SUPER_ADMIN";
  designation?: string;
  memberIdNumber?: string;
  registeredArea?: string;
  createdAt?: string;
  profilePhotoUrl?: string;
  assignedAreas?: string[];
  scope?: AdminScope;
}

interface AuthResponse {
  user: AuthUser;
}

let currentUserRequest: Promise<AuthUser> | null = null;

export const authService = {
  requestPasswordReset(email: string) {
    return apiRequest<{ message: string; expiresInSeconds: number; resendAfterSeconds: number }>(
      "/auth/forgot-password",
      { method: "POST", body: JSON.stringify({ email }) }
    );
  },

  resetPassword(input: { email: string; otp: string; password: string }) {
    return apiRequest<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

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

  requestEmailChangeOtp(email: string) {
    return apiRequest<{ message: string; email: string; expiresInSeconds: number }>(
      "/auth/email-change/request",
      { method: "POST", body: JSON.stringify({ email }) }
    );
  },

  async verifyEmailChangeOtp(email: string, otp: string) {
    const response = await apiRequest<AuthResponse & { message: string }>(
      "/auth/email-change/verify",
      { method: "POST", body: JSON.stringify({ email, otp }) }
    );
    return response.user;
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

  async currentUser(): Promise<AuthUser> {
    if (!currentUserRequest) {
      currentUserRequest = apiRequest<AuthResponse>("/auth/me").then(
        (response) => response.user
      );
    }
    const request = currentUserRequest;
    try {
      return await request;
    } finally {
      if (currentUserRequest === request) currentUserRequest = null;
    }
  },

  async currentProfile() {
    const response = await apiRequest<AuthResponse>("/me/profile");
    return response.user;
  },

  logout() {
    return apiRequest<void>("/auth/logout", { method: "POST" });
  },
};

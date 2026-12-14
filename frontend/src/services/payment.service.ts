import { apiRequest } from "@/services/api-client";
import type { PaymentStatus } from "@/types/portal";

interface PaymentOrder {
  paymentId: string;
  provider: "DUMMY" | "RAZORPAY";
  status: string;
  amountPaise: number;
  currency: string;
  simulateEndpoint?: string;
  keyId?: string;
  orderId?: string;
  name?: string;
  description?: string;
  prefill?: { name: string; email: string; contact: string };
  notice?: string;
}

export interface MembershipPlanPricing {
  ordinaryAnnualFee: number;
  eliteLifetimeFee: number;
  branchFee: number;
  paymentMode: "dummy" | "razorpay";
}

let membershipPricingRequest: Promise<MembershipPlanPricing> | undefined;

export interface BranchPaymentInput {
  name: string;
  category?: "MENS" | "WOMENS";
  bedCapacity: number;
  district: string;
  area: string;
  address: string;
  pinCode: string;
  contactNumber: string;
  additionalInfo?: string;
}

export interface DemoPaymentResult {
  paymentRef?: string;
  hostelId?: string;
  paymentStatus: PaymentStatus;
  amount: number;
  processedAt: string;
}

export const paymentService = {
  getMembershipPlanPricing(): Promise<MembershipPlanPricing> {
    if (!membershipPricingRequest) {
      membershipPricingRequest = apiRequest<{
        plans: Array<{ tier: string; amountPaise: number }>;
        branchFeePaise: number;
        paymentMode: "dummy" | "razorpay";
      }>("/public/membership/plans").then(({ plans, branchFeePaise, paymentMode }) => {
        const annual = plans.find((item) => item.tier === "ORDINARY_ANNUAL");
        const elite = plans.find((item) => item.tier === "ELITE_LIFETIME");
        if (!annual || !elite) {
          throw new Error("Membership pricing is not configured.");
        }
        return {
          ordinaryAnnualFee: annual.amountPaise / 100,
          eliteLifetimeFee: elite.amountPaise / 100,
          branchFee: branchFeePaise / 100,
          paymentMode,
        };
      }).catch((error) => {
        membershipPricingRequest = undefined;
        throw error;
      });
    }
    return membershipPricingRequest;
  },

  async getEliteMembershipPlan(): Promise<{ fee: number; paymentMode: "dummy" | "razorpay" }> {
    const pricing = await this.getMembershipPlanPricing();
    return { fee: pricing.eliteLifetimeFee, paymentMode: pricing.paymentMode };
  },

  createApplicationOrder(applicationId: string) {
    return apiRequest<PaymentOrder>(
      `/payments/applications/${encodeURIComponent(applicationId)}/order`,
      { method: "POST", body: JSON.stringify({}) }
    );
  },

  createBranchOrder(input: BranchPaymentInput) {
    return apiRequest<PaymentOrder>("/payments/branches/order", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  createSubscriptionOrder() {
    return apiRequest<PaymentOrder>("/payments/membership/subscription-order", {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  async simulatePayment(
    paymentId: string,
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ): Promise<DemoPaymentResult> {
    const result = await apiRequest<{
      paymentId: string;
      status: "SUCCESS" | "FAILED" | "CANCELLED";
      amountPaise: number;
      processedAt: string;
      hostelId?: string;
      simulated: true;
    }>(`/payments/${encodeURIComponent(paymentId)}/simulate`, {
      method: "POST",
      body: JSON.stringify({ outcome }),
    });
    return {
      paymentRef: result.paymentId,
      hostelId: result.hostelId,
      paymentStatus: result.status,
      amount: result.amountPaise / 100,
      processedAt: result.processedAt,
    };
  },

  verifyRazorpayPayment(data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    return apiRequest<{
      paymentId: string;
      status: "SUCCESS";
      applicationStatus: string;
      hostelId?: string;
    }>("/payments/razorpay/verify", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

};

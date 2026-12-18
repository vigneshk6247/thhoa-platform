import { apiRequest } from "@/services/api-client";

interface PaymentOrder {
  paymentId: string;
  provider: "RAZORPAY";
  status: string;
  amountPaise: number;
  currency: string;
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
  paymentMode: "razorpay";
  razorpayConfigured: boolean;
}

let membershipPricingRequest: Promise<MembershipPlanPricing> | undefined;

export interface BranchPaymentInput {
  name: string;
  category: "MENS" | "WOMENS";
  bedCapacity: number;
  district: string;
  area: string;
  address: string;
  pinCode: string;
  contactNumber: string;
  additionalInfo?: string;
}

export const paymentService = {
  getMembershipPlanPricing(): Promise<MembershipPlanPricing> {
    if (!membershipPricingRequest) {
      membershipPricingRequest = apiRequest<{
        plans: Array<{ tier: string; amountPaise: number }>;
        branchFeePaise: number;
        paymentMode: "razorpay";
        razorpayConfigured: boolean;
      }>("/public/membership/plans").then(({ plans, branchFeePaise, paymentMode, razorpayConfigured }) => {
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
          razorpayConfigured,
        };
      }).catch((error) => {
        membershipPricingRequest = undefined;
        throw error;
      });
    }
    return membershipPricingRequest;
  },

  async getEliteMembershipPlan(): Promise<{ fee: number; paymentMode: "razorpay"; razorpayConfigured: boolean }> {
    const pricing = await this.getMembershipPlanPricing();
    return {
      fee: pricing.eliteLifetimeFee,
      paymentMode: pricing.paymentMode,
      razorpayConfigured: pricing.razorpayConfigured,
    };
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

  cancelPayment(paymentId: string) {
    return apiRequest<{ paymentId: string; status: "CANCELLED" }>(
      `/payments/${encodeURIComponent(paymentId)}/cancel`,
      { method: "POST", body: JSON.stringify({}) }
    );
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

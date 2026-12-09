import { ANNUAL_DEMO_MEMBERSHIP_FEE } from "@/data/portalMockData";
import type { PaymentStatus } from "@/types/portal";

export interface DemoPaymentResult {
  paymentRef?: string;
  paymentStatus: PaymentStatus;
  amount: number;
  processedAt: string;
}

export const paymentService = {
  feeAmount: ANNUAL_DEMO_MEMBERSHIP_FEE,

  async simulatePayment(
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ): Promise<DemoPaymentResult> {
    await new Promise((resolve) => setTimeout(resolve, 650));

    if (outcome === "SUCCESS") {
      const suffix = Math.floor(100000 + Math.random() * 900000);
      return {
        paymentRef: `TNHOA-TXN-${suffix}`,
        paymentStatus: "SUCCESS",
        amount: ANNUAL_DEMO_MEMBERSHIP_FEE,
        processedAt: new Date().toISOString(),
      };
    }

    return {
      paymentStatus: outcome,
      amount: ANNUAL_DEMO_MEMBERSHIP_FEE,
      processedAt: new Date().toISOString(),
    };
  },
};

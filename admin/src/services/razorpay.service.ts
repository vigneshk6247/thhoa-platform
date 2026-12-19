import { paymentService } from "@/services/payment.service";

interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOrder {
  paymentId?: string;
  keyId?: string;
  orderId?: string;
  amountPaise: number;
  currency: string;
  name?: string;
  description?: string;
  prefill?: { name: string; email: string; contact: string };
}

interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { name: string; email: string; contact: string };
  handler: (result: RazorpayResult) => void | Promise<void>;
  modal: { ondismiss: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

async function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay Checkout."));
    document.body.appendChild(script);
  });
}

export async function startRazorpayCheckout(
  order: RazorpayCheckoutOrder,
  onVerified: (result: { hostelId?: string }) => Promise<void>,
  onDismiss: () => void | Promise<void>
): Promise<void> {
  const key = order.keyId;
  const orderId = order.orderId;
  if (!key || !orderId) {
    throw new Error("Razorpay order details are incomplete.");
  }
  await loadRazorpayCheckout();
  const Razorpay = window.Razorpay;
  if (!Razorpay) {
    throw new Error("Razorpay Checkout could not be initialized.");
  }

  await new Promise<void>((resolve, reject) => {
    const checkout = new Razorpay({
      key,
      order_id: orderId,
      amount: order.amountPaise,
      currency: order.currency,
      name: order.name ?? "TNHOA",
      description: order.description ?? "TNHOA payment",
      prefill: order.prefill,
      handler: async (result) => {
        try {
          const verification =
            await paymentService.verifyRazorpayPayment(result);
          await onVerified(verification);
          resolve();
        } catch (error) {
          reject(error);
        }
      },
      modal: {
        ondismiss: () => {
          void onDismiss();
          resolve();
        },
      },
    });
    checkout.open();
  });
}

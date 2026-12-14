"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { paymentService } from "@/services/payment.service";

interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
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

function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Could not load Razorpay Checkout.")),
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay Checkout."));
    document.body.appendChild(script);
  });
}

export function DemoPaymentPanel() {
  const router = useRouter();
  const {
    activeApplication,
    processDemoPayment,
    refreshCurrentSession,
  } = usePortal();
  const [processing, setProcessing] = useState<string | null>(null);
  const isElite = activeApplication?.subscriptionTier === "ELITE_LIFETIME";
  const [payableAmount, setPayableAmount] = useState<number | null>(null);
  const [paymentProvider, setPaymentProvider] = useState<
    "DUMMY" | "RAZORPAY" | null
  >(null);
  const [configuredPaymentMode, setConfiguredPaymentMode] = useState<
    "dummy" | "razorpay" | null
  >(null);

  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void paymentService.getMembershipPlanPricing().then((pricing) => {
      if (active) {
        setPayableAmount(isElite ? pricing.eliteLifetimeFee : pricing.ordinaryAnnualFee);
        setConfiguredPaymentMode(pricing.paymentMode);
      }
    }).catch((error) => {
      setPaymentMessage(error instanceof Error ? error.message : "Could not load membership pricing.");
    });
    return () => {
      active = false;
    };
  }, [isElite]);
  const handleAction = async (outcome: "SUCCESS" | "FAILED" | "CANCELLED") => {
    setPaymentMessage(null);
    setProcessing(outcome);
    try {
      if (!activeApplication?.backendApplicationId) {
        throw new Error("No backend application was found. Please submit your registration again.");
      }
      const order = await paymentService.createApplicationOrder(
        activeApplication.backendApplicationId
      );
      setPaymentProvider(order.provider);
      setPayableAmount(order.amountPaise / 100);

      if (order.provider === "DUMMY") {
        const result = await processDemoPayment(outcome, order.paymentId);
        if (!result) throw new Error("No active application found. Please start registration.");
        if (outcome === "SUCCESS") {
          toast.success(`Demo payment successful! Ref: ${result.paymentRef}`);
          router.push("/membership/payment-success");
        } else if (outcome === "FAILED") {
          setPaymentMessage("Demo payment failed. No amount was charged; you may retry.");
          toast.error("Demo payment failed.");
        } else {
          setPaymentMessage("Demo payment cancelled. Your application remains unpaid.");
          toast.info("Demo payment cancelled.");
        }
        return;
      }

      if (outcome !== "SUCCESS") {
        setPaymentMessage("Use the secure Razorpay checkout to pay. You can dismiss checkout to cancel.");
        return;
      }
      await loadRazorpayCheckout();
      if (!window.Razorpay || !order.keyId || !order.orderId) {
        throw new Error("Razorpay Checkout could not be initialized.");
      }
      new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amountPaise,
        currency: order.currency,
        name: order.name ?? "TNHOA",
        description: order.description ?? "Membership payment",
        prefill: order.prefill,
        handler: async (result) => {
          try {
            await paymentService.verifyRazorpayPayment(result);
            await refreshCurrentSession();
            toast.success("Payment verified. Your application is awaiting approval.");
            router.push("/membership/payment-success");
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Payment verification failed.";
            setPaymentMessage(message);
            toast.error(message);
          } finally {
            setProcessing(null);
          }
        },
        modal: {
          ondismiss: () => setProcessing(null),
        },
      }).open();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Payment could not be started.";
      setPaymentMessage(message);
      toast.error(message);
      setProcessing(null);
    }
  };

  if (!activeApplication) {
    return (
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm sm:p-12">
        <AlertCircle className="mx-auto h-10 w-10 text-[#D6A94F]" />
        <h2 className="mt-4 font-heading text-2xl font-extrabold text-[#101E32]">
          No Active Registration Application
        </h2>
        <p className="mt-2 text-sm text-[#687586]">
          Please complete the 4-step hostel owner registration before visiting
          the membership payment page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild variant="gold" size="lg">
            <Link href="/membership/register">Start Registration</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/membership">Back to Membership</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left Application Summary */}
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
          <Badge variant="teal">Application Summary</Badge>
          <h2 className="mt-3 font-heading text-xl font-extrabold text-[#101E32]">
            {activeApplication.hostelName}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#687586]">
            Application Ref: {activeApplication.applicationRef}
          </p>

          <dl className="mt-6 space-y-3 border-t border-[#E5E7EB] pt-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#687586]">Owner</dt>
              <dd className="font-semibold text-[#101E32]">
                {activeApplication.ownerName}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#687586]">Email</dt>
              <dd className="font-semibold text-[#101E32]">
                {activeApplication.email}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#687586]">Area</dt>
              <dd className="font-semibold text-[#101E32]">
                {activeApplication.area}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#687586]">Payment Status</dt>
              <dd>
                <Badge
                  variant={
                    activeApplication.paymentStatus === "SUCCESS"
                      ? "teal"
                      : "gold"
                  }
                >
                  {activeApplication.paymentStatus}
                </Badge>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Right Payment Checkout */}
      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-[#D6A94F]/60 bg-[#101E32] p-7 text-white shadow-xl sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D6A94F] text-[#101E32]">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D6A94F]">
                  {paymentProvider === "RAZORPAY" ? "Secure Payment" : "Membership Payment"}
                </p>
                <h2 className="font-heading text-2xl font-extrabold">
                  {isElite
                    ? "Elite Lifetime Membership Fee"
                    : "Annual Membership Fee (Year Plan)"}
                    {payableAmount === null
                      ? ""
                      : `: ₹${payableAmount.toLocaleString("en-IN")}`}
                </h2>
              </div>
            </div>
            <Badge variant="lightOutline">
              {paymentProvider === "RAZORPAY" ? "Razorpay Checkout" : "Server Payment"}
            </Badge>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
            <p className="leading-relaxed">
              {paymentProvider === "RAZORPAY"
                ? "You will be redirected to Razorpay's secure checkout. Payment is confirmed by the backend, not by the browser redirect."
                : "The backend controls the amount and records simulated outcomes only. No money is charged in demo mode."}
            </p>
          </div>

          {paymentMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-400/40 bg-red-500/15 p-4 text-xs text-red-100"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
              <span>{paymentMessage}</span>
            </div>
          )}

          <div className="mt-7 space-y-3.5">
            <Button
              type="button"
              variant="gold"
              size="lg"
              className="w-full"
              disabled={processing !== null || payableAmount === null}
              onClick={() => handleAction("SUCCESS")}
            >
              {processing === "SUCCESS" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Payment...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {paymentProvider === "RAZORPAY" || configuredPaymentMode === "razorpay"
                      ? "Continue to Secure Payment"
                      : `Simulate Successful Payment${payableAmount === null ? "" : ` (₹${payableAmount.toLocaleString("en-IN")})`}`}
                  </span>
                </>
              )}
            </Button>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="outlineLight"
                size="default"
                disabled={processing !== null || payableAmount === null || paymentProvider === "RAZORPAY" || configuredPaymentMode === "razorpay"}
                onClick={() => handleAction("FAILED")}
              >
                {processing === "FAILED" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-300" />
                )}
                <span>Simulate Failed Payment</span>
              </Button>

              <Button
                type="button"
                variant="outlineLight"
                size="default"
                disabled={processing !== null || payableAmount === null || paymentProvider === "RAZORPAY"}
                onClick={() => handleAction("CANCELLED")}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Cancel Payment</span>
              </Button>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-5 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#147D78]" />
            <span>
              Successful payment sets status to{" "}
              <strong className="text-white">PENDING_APPROVAL</strong> (not
              auto-approved).
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

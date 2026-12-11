"use client";

import { useState } from "react";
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
import {
  ANNUAL_DEMO_MEMBERSHIP_FEE,
  ELITE_DEMO_MEMBERSHIP_FEE,
} from "@/data/portalMockData";
import { usePortal } from "@/components/providers/PortalProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function DemoPaymentPanel() {
  const router = useRouter();
  const { activeApplication, processDemoPayment } = usePortal();
  const [processing, setProcessing] = useState<string | null>(null);
  const isElite = activeApplication?.subscriptionTier === "ELITE_LIFETIME";
  const payableAmount = isElite
    ? ELITE_DEMO_MEMBERSHIP_FEE
    : ANNUAL_DEMO_MEMBERSHIP_FEE;

  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const handleAction = async (outcome: "SUCCESS" | "FAILED" | "CANCELLED") => {
    setPaymentMessage(null);
    setProcessing(outcome);
    const result = await processDemoPayment(outcome);
    setProcessing(null);

    if (!result) {
      toast.error("No active application found. Please start registration.");
      return;
    }

    if (outcome === "SUCCESS") {
      toast.success(`Demo payment successful! Ref: ${result.paymentRef}`);
      router.push("/membership/payment-success");
      return;
    }

    if (outcome === "FAILED") {
      setPaymentMessage(
        "Simulated Payment Failed: No amount was charged. You may retry simulating a successful payment."
      );
      toast.error("Simulated payment failed.");
      return;
    }

    setPaymentMessage(
      "Simulated Payment Cancelled: Your application remains unpaid in demo mode."
    );
    toast.info("Simulated payment cancelled.");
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
          the demo payment page.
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

      {/* Right Demo Payment Simulation */}
      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-[#D6A94F]/60 bg-[#101E32] p-7 text-white shadow-xl sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D6A94F] text-[#101E32]">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D6A94F]">
                  Demo Payment Simulation
                </p>
                <h2 className="font-heading text-2xl font-extrabold">
                  {isElite
                    ? "Elite Lifetime Membership Fee"
                    : "Annual Membership Fee (Year Plan)"}
                  : ₹{payableAmount.toLocaleString("en-IN")}
                </h2>
              </div>
            </div>
            <Badge variant="lightOutline">Demo Mode Only</Badge>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
            <p className="leading-relaxed">
              This is a frontend payment simulation with no real payment gateway
              (no Razorpay, UPI, or card processing). Choose one of the demo
              outcomes below to test the application lifecycle.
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
              disabled={processing !== null}
              onClick={() => handleAction("SUCCESS")}
            >
              {processing === "SUCCESS" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Simulating Payment...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    Simulate Successful Payment (₹
                    {payableAmount.toLocaleString("en-IN")})
                  </span>
                </>
              )}
            </Button>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="outlineLight"
                size="default"
                disabled={processing !== null}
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
                disabled={processing !== null}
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
              Successful demo payment sets status to{" "}
              <strong className="text-white">PENDING_APPROVAL</strong> (not
              auto-approved).
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

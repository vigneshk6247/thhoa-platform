"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, CreditCard, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { paymentService } from "@/services/payment.service";
import { startRazorpayCheckout } from "@/services/razorpay.service";

export function RazorpayPaymentPanel() {
  const router = useRouter();
  const { activeApplication, refreshCurrentSession } = usePortal();
  const [processing, setProcessing] = useState(false);
  const [payableAmount, setPayableAmount] = useState<number | null>(null);
  const [razorpayConfigured, setRazorpayConfigured] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isElite = activeApplication?.subscriptionTier === "ELITE_LIFETIME";

  useEffect(() => {
    let active = true;
    void paymentService.getMembershipPlanPricing().then((pricing) => {
      if (active) {
        setPayableAmount(isElite ? pricing.eliteLifetimeFee : pricing.ordinaryAnnualFee);
        setRazorpayConfigured(pricing.razorpayConfigured);
      }
    }).catch((error) => {
      if (active) setMessage(error instanceof Error ? error.message : "Could not load membership pricing.");
    });
    return () => {
      active = false;
    };
  }, [isElite]);

  const handlePayment = async () => {
    setMessage(null);
    if (!activeApplication?.backendApplicationId) {
      setMessage("No backend application was found. Please submit your registration again.");
      return;
    }
    setProcessing(true);
    try {
      const order = await paymentService.createApplicationOrder(activeApplication.backendApplicationId);
      await startRazorpayCheckout(
        order,
        async () => {
          await refreshCurrentSession();
          toast.success("Payment verified. Your application is awaiting approval.");
          router.push("/membership/payment-success");
        },
        async () => {
          await paymentService.cancelPayment(order.paymentId).catch(() => undefined);
          setMessage("Payment cancelled. No membership approval was made.");
          toast.info("Payment cancelled.");
        }
      );
    } catch (error) {
      const text = error instanceof Error ? error.message : "Payment could not be started.";
      setMessage(text);
      toast.error(text);
    } finally {
      setProcessing(false);
    }
  };

  if (!activeApplication) {
    return (
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm sm:p-12">
        <AlertCircle className="mx-auto h-10 w-10 text-[#D6A94F]" />
        <h2 className="mt-4 font-heading text-2xl font-extrabold text-[#101E32]">No Active Registration Application</h2>
        <p className="mt-2 text-sm text-[#687586]">Complete the registration before making the membership payment.</p>
        <Button asChild variant="gold" size="lg" className="mt-6">
          <Link href="/membership/register">Start Registration</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-sm">
          <Badge variant="teal">Application Summary</Badge>
          <h2 className="mt-3 font-heading text-xl font-extrabold text-[#101E32]">{activeApplication.hostelName}</h2>
          <p className="mt-1 text-xs font-medium text-[#687586]">Application Ref: {activeApplication.applicationRef}</p>
          <dl className="mt-6 space-y-3 border-t border-[#E5E7EB] pt-5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#687586]">Owner</dt><dd className="font-semibold">{activeApplication.ownerName}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#687586]">Area</dt><dd className="font-semibold">{activeApplication.area}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#687586]">Payment Status</dt><dd><Badge variant={activeApplication.paymentStatus === "SUCCESS" ? "teal" : "gold"}>{activeApplication.paymentStatus}</Badge></dd></div>
          </dl>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-[#D6A94F]/60 bg-[#101E32] p-7 text-white shadow-xl sm:p-10">
          <div className="flex items-center gap-3 border-b border-white/10 pb-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D6A94F] text-[#101E32]"><CreditCard className="h-5 w-5" /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D6A94F]">Secure Payment</p>
              <h2 className="font-heading text-2xl font-extrabold">
                {isElite ? "Elite Lifetime Membership" : "Annual Membership"}
                {payableAmount !== null ? `: ₹${payableAmount.toLocaleString("en-IN")}` : ""}
              </h2>
            </div>
          </div>

          {razorpayConfigured === false && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/15 p-4 text-xs text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Razorpay is not configured. The administrator must set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the backend environment.</span>
            </div>
          )}

          {message && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-400/40 bg-red-500/15 p-4 text-xs text-red-100">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <Button type="button" variant="gold" size="lg" className="mt-7 w-full" disabled={processing || payableAmount === null || razorpayConfigured !== true} onClick={handlePayment}>
            {processing ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Opening Razorpay...</span></> : <><CheckCircle2 className="h-4 w-4" /><span>Continue to Secure Payment</span></>}
          </Button>

          <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-5 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 text-[#147D78]" />
            <span>Only a verified captured payment changes this application to <strong className="text-white">WAITING_FOR_APPROVAL</strong>.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

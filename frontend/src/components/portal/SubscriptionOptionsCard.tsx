"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { membershipTiers } from "@/data/membership";
import {
  formatDisplayDate,
  isLifetimeSubscriptionEligible,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";
import { paymentService } from "@/services/payment.service";
import { startRazorpayCheckout } from "@/services/razorpay.service";
import { usePortal } from "@/components/providers/PortalProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SubscriptionTier } from "@/types/portal";

interface SubscriptionOptionsCardProps {
  mode?: "member" | "admin";
}

export function SubscriptionOptionsCard({
  mode = "member",
}: SubscriptionOptionsCardProps) {
  const {
    activeMember,
    activeAdmin,
    areaAdmins,
    members,
    refreshCurrentSession,
  } = usePortal();

  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [payingRegistration, setPayingRegistration] = useState(false);
  const [registrationPaymentMessage, setRegistrationPaymentMessage] =
    useState<string | null>(null);
  const [elitePlan, setElitePlan] = useState<{
    fee: number;
    paymentMode: "razorpay";
    razorpayConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void paymentService.getEliteMembershipPlan().then((plan) => {
      if (active) setElitePlan(plan);
    }).catch((error) => {
      toast.error(error instanceof Error ? error.message : "Could not load membership pricing.");
    });
    return () => {
      active = false;
    };
  }, []);

  const linkedMember =
    mode === "admin" && activeAdmin
      ? resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members)
      : activeMember;

  // Super Admin, Official Admins, Area Admins, and promoted Area Admin members are all Lifetime Subscription members
  const isOfficialLifetimeMember = isLifetimeSubscriptionEligible({
    adminRole: mode === "admin" ? activeAdmin?.role : undefined,
    member: linkedMember,
    areaAdmins,
  });

  const currentTier: SubscriptionTier = isOfficialLifetimeMember
    ? "ELITE_LIFETIME"
    : activeMember?.subscriptionTier ?? "ORDINARY_ANNUAL";

  const ordinaryTier = membershipTiers.find((t) => t.id === "ordinary");
  const eliteTier = membershipTiers.find((t) => t.id === "elite");

  const roleTitle =
    mode === "admin" && activeAdmin
      ? activeAdmin.role === "SUPER_ADMIN"
        ? "Super Admin (State Treasurer)"
        : activeAdmin.role === "ADMIN"
          ? activeAdmin.designation || activeAdmin.title
          : "Area Executive Admin"
      : isOfficialLifetimeMember
        ? "Member • Area Executive Admin"
        : "Association Member";

  const handleLifetimePurchase = async () => {
    setPurchasing(true);
    try {
      const order = await paymentService.createSubscriptionOrder();
      await startRazorpayCheckout(
        order,
        async () => {
          await refreshCurrentSession();
          toast.success("Elite Lifetime Subscription activated.");
          setPurchaseOpen(false);
        },
        async () => {
          await paymentService.cancelPayment(order.paymentId).catch(() => undefined);
          toast.info("Payment cancelled.");
          setPurchaseOpen(false);
        }
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not complete the subscription payment.");
    } finally {
      setPurchasing(false);
    }
  };

  const handleRegistrationPayment = async () => {
    if (!activeMember?.backendApplicationId) {
      const message =
        "Your registration application could not be found. Please contact TNHOA support.";
      setRegistrationPaymentMessage(message);
      toast.error(message);
      return;
    }

    setRegistrationPaymentMessage(null);
    setPayingRegistration(true);
    try {
      const order = await paymentService.createApplicationOrder(
        activeMember.backendApplicationId
      );
      await startRazorpayCheckout(
        order,
        async () => {
          await refreshCurrentSession();
          toast.success("Payment verified. Your application is awaiting approval.");
        },
        async () => {
          await paymentService.cancelPayment(order.paymentId).catch(() => undefined);
          toast.info("Payment cancelled.");
        }
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not start registration payment.";
      setRegistrationPaymentMessage(message);
      toast.error(message);
    } finally {
      setPayingRegistration(false);
    }
  };

  if (
    mode === "member" &&
    activeMember &&
    activeMember.paymentStatus !== "SUCCESS"
  ) {
    return (
      <section className="rounded-3xl border border-[#D6A94F]/50 bg-white p-5 shadow-2xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#D6A94F]/15 text-[#9B721D]">
                <CreditCard className="h-5 w-5" />
              </span>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Registration Payment Pending
              </h2>
              <Badge variant="gold">{activeMember.paymentStatus ?? "UNPAID"}</Badge>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#687586]">
              Complete your membership registration payment to continue with
              document verification and approval.
            </p>
            <p className="mt-2 break-all text-xs font-semibold text-[#147D78]">
              Application Ref: {activeMember.applicationRef}
            </p>
          </div>
          <Button
            type="button"
            variant="gold"
            className="w-full sm:w-auto"
            disabled={payingRegistration || elitePlan?.razorpayConfigured === false}
            onClick={() => void handleRegistrationPayment()}
          >
            {payingRegistration ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Opening secure payment…</span>
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" />
                <span>Pay Now</span>
              </>
            )}
          </Button>
        </div>
        {elitePlan?.razorpayConfigured === false && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            Online payments are temporarily unavailable. Please contact the
            association office.
          </p>
        )}
        {registrationPaymentMessage && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {registrationPaymentMessage}
          </p>
        )}
      </section>
    );
  }

  // All Admin / Area Admin / Super Admin & Promoted Area Admin views: Lifetime Subscription Member (no switch option)
  if (isOfficialLifetimeMember || currentTier === "ELITE_LIFETIME") {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-[#D6A94F]/50 bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#D6A94F]/15 text-[#9B721D]">
                  <Crown className="h-5 w-5" />
                </span>
                <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                  Lifetime Subscription Membership
                </h2>
                <Badge variant="goldSolid">
                  <Sparkles className="h-3 w-3" />
                  <span>Lifetime Member</span>
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-[#687586]">
                {isOfficialLifetimeMember
                  ? `As an ${roleTitle}, you hold a permanent TNHOA Lifetime Subscription with full institutional privileges.`
                  : "Your TNHOA account is active under the Elite Lifetime Subscription with no annual renewal required."}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D6A94F]/40 bg-[#D6A94F]/10 px-4 py-2.5 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#9B721D]">
                Subscription Status
              </p>
              <p className="mt-0.5 font-heading text-sm font-extrabold text-[#101E32]">
                Elite Lifetime Active
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-3xl border border-[#D6A94F]/45 bg-[#101E32] p-6 text-white shadow-lg sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D6A94F] text-[#101E32]">
                  <Crown className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-heading text-xl font-extrabold text-white">
                    {eliteTier?.name ?? "Elite Membership"}
                  </h3>
                  <p className="text-xs text-[#D6A94F]">
                    {isOfficialLifetimeMember
                      ? `Included Lifetime Status — ${roleTitle}`
                      : eliteTier?.subtitle ?? "Lifetime Association Membership"}
                  </p>
                </div>
              </div>

              <Badge variant="goldSolid">
                <CheckCircle2 className="h-3 w-3" />
                <span>Lifetime Validity</span>
              </Badge>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Member / Bearer
                </p>
                <p className="mt-1 font-heading text-sm font-bold text-white">
                  {mode === "admin"
                    ? activeAdmin?.name ?? "Administrator"
                    : activeMember?.ownerName ?? "Member"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Designation / Role
                </p>
                <p className="mt-1 font-heading text-sm font-bold text-[#D6A94F]">
                  {roleTitle}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Plan Value / Validity
                </p>
                <p className="mt-1 font-heading text-sm font-bold text-white">
                  {isOfficialLifetimeMember
                    ? "Lifetime Eligible (₹20,000 Tier)"
                    : `${eliteTier?.fee ?? "₹20,000"} • Lifetime`}
                </p>
              </div>
            </div>

            <ul className="mt-6 grid gap-2.5 text-xs text-white/85 sm:grid-cols-2">
              {(eliteTier?.features ?? []).map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A94F]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Standard Member on Year Plan (ORDINARY_ANNUAL): Display active year plan + option to purchase Elite Lifetime pack
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#147D78]/10 text-[#147D78]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                My Membership Subscription
              </h2>
              <Badge variant="teal">Annual Year Plan Active</Badge>
            </div>
            <p className="mt-1.5 text-xs text-[#687586]">
              Your account is currently subscribed to the Ordinary Annual Year
              Plan selected at registration. Purchase the Elite Lifetime Pack
              below anytime for permanent lifetime validity.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/65 px-4 py-2.5 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#687586]">
              Current Registered Plan
            </p>
            <p className="mt-0.5 font-heading text-sm font-extrabold text-[#101E32]">
              Ordinary Year Plan (Annual)
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {/* Active Annual Plan */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#147D78] bg-[#147D78]/[0.04] p-6 ring-1 ring-[#147D78]/20">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#147D78]" />
                  <h3 className="font-heading text-base font-extrabold text-[#101E32]">
                    {ordinaryTier?.name ?? "Ordinary Membership"} (Year Plan)
                  </h3>
                </div>
                <Badge variant="teal">Active Plan</Badge>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-heading text-2xl font-extrabold text-[#101E32]">
                  {activeMember?.amountPaid
                    ? `₹${activeMember.amountPaid.toLocaleString("en-IN")}`
                    : "₹3,000"}
                </span>
                <span className="text-xs text-[#687586]">
                  paid on registration • annual renewal cycle
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#147D78]">
                {activeMember?.subscriptionTier === "ELITE_LIFETIME"
                  ? "Lifetime • No expiry or annual renewal"
                  : activeMember?.validityDate
                    ? `Valid until ${formatDisplayDate(activeMember.validityDate)}`
                    : ordinaryTier?.validity ?? "(Renewable Every December–January)"}
              </p>

              <ul className="mt-4 space-y-2 text-xs text-[#596575]">
                {(ordinaryTier?.features ?? []).slice(0, 5).map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147D78]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-[#E5E7EB] pt-4">
              <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#147D78]/10 px-4 py-2.5 text-xs font-bold text-[#147D78]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Current Registered Year Plan</span>
              </div>
            </div>
          </div>

          {/* Upgrade / Purchase Lifetime Pack */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D6A94F] bg-[#101E32] p-6 text-white shadow-lg">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-[#D6A94F]" />
                  <h3 className="font-heading text-base font-extrabold text-white">
                    {eliteTier?.name ?? "Elite Membership"} (Lifetime)
                  </h3>
                </div>
                <Badge variant="goldSolid">Upgrade Pack</Badge>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-heading text-2xl font-extrabold text-[#D6A94F]">
                  {elitePlan ? `₹${elitePlan.fee.toLocaleString("en-IN")}` : "Loading fee…"}
                </span>
                <span className="text-xs text-white/70">
                  one-time lifetime membership pack
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#D6A94F]">
                Lifetime Validity • Zero Annual Renewal Fees
              </p>

              <ul className="mt-4 space-y-2 text-xs text-white/85">
                {(eliteTier?.features ?? []).slice(0, 5).map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6A94F]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-white/15 pt-4">
              <Button
                type="button"
                variant="gold"
                size="default"
                className="w-full"
                onClick={() => setPurchaseOpen(true)}
              >
                <CreditCard className="h-4 w-4" />
                <span>
                  Purchase Lifetime Pack
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase Lifetime Pack Razorpay Dialog */}
      {purchaseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-3 sm:p-4">
          <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-[#D6A94F]/45 bg-[#101E32] p-4 text-white shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6">
            <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Crown className="h-5 w-5 text-[#D6A94F]" />
                <h3 className="break-words font-heading text-base font-extrabold text-white">
                  Purchase Lifetime Subscription Pack
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !purchasing && setPurchaseOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-200">
              <p>
                Upgrade{" "}
                <strong className="text-white">
                  {activeMember?.hostelName ?? "your hostel"}
                </strong>{" "}
                ({activeMember?.ownerName ?? "Member"}) from the Annual Year
                Plan to permanent{" "}
                <strong className="text-[#D6A94F]">
                  Elite Lifetime Subscription
                </strong>
                .
              </p>
              <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
                <span>Payable Amount</span>
                <strong className="font-heading text-lg text-[#D6A94F]">
                  {elitePlan ? `₹${elitePlan.fee.toLocaleString("en-IN")}` : "Loading fee…"}
                </strong>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <Button
                type="button"
                variant="gold"
                disabled={purchasing || !elitePlan || !elitePlan.razorpayConfigured}
                onClick={handleLifetimePurchase}
              >
                {purchasing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Payment...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {!elitePlan?.razorpayConfigured
                        ? "Razorpay Not Configured"
                        : "Continue to Secure Payment"}
                    </span>
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-slate-300 hover:bg-white/10 hover:text-white"
                disabled={purchasing}
                onClick={() => setPurchaseOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

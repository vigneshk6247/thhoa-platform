"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { getMembershipPlanLabel, getMembershipValidityLabel, isMemberApproved } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { paymentService, type MembershipPlanPricing } from "@/services/payment.service";
import { MemberShell } from "@/components/member/MemberShell";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { AreaCredentialsSection } from "@/components/portal/AreaCredentialsSection";
import { Badge } from "@/components/ui/badge";

export default function MemberMembershipPage() {
  const { activeMember } = usePortal();
  const [pricing, setPricing] = useState<MembershipPlanPricing | null>(null);

  useEffect(() => {
    let active = true;
    void paymentService.getMembershipPlanPricing().then((result) => {
      if (active) setPricing(result);
    }).catch((error) => {
      if (active) {
        setPricing(null);
        toast.error(error instanceof Error ? error.message : "Could not load membership pricing.");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isPaid = activeMember?.paymentStatus === "SUCCESS";
  const isApproved = activeMember ? isMemberApproved(activeMember) : false;

  const lifecycle = [
    {
      step: "01",
      title: "Application Submitted",
      description:
        "Owner profile, primary hostel details, and required verification documents submitted.",
      status: "Completed",
      done: true,
    },
    {
      step: "02",
      title: "Payment Successful",
      description: pricing
        ? `${getMembershipPlanLabel(activeMember?.subscriptionTier)} payment of ₹${(activeMember?.subscriptionTier === "ELITE_LIFETIME" ? pricing.eliteLifetimeFee : pricing.ordinaryAnnualFee).toLocaleString("en-IN")} is processed by the configured payment gateway.`
        : "Membership payment is processed by the configured payment gateway.",
      status: isPaid ? "Completed" : "Pending",
      done: isPaid,
    },
    {
      step: "03",
      title: "Document Verification",
      description:
        "Association office bearers review owner identity, hostel name board photo, and licence details.",
      status: isApproved ? "Verified" : "In Review",
      done: isApproved,
    },
    {
      step: "04",
      title: "Admin Approval",
      description:
        "Super Admin authorization granting full registered member status.",
      status: isApproved ? "Approved" : "Awaiting Approval",
      done: isApproved,
    },
    {
      step: "05",
      title: "Active Membership",
      description:
        "Full access to Digital Membership Certificate, Common Member ID Card, and multi-hostel branch management.",
      status: isApproved ? "Active" : "Locked Until Approval",
      done: isApproved,
    },
  ];

  return (
    <MemberShell
      title="Membership Status, Certificate & Digital ID"
      subtitle="Review your lifecycle status, membership ID, area certificate, and common Digital ID Card."
    >
      {activeMember && (
        <div className="w-full min-w-0 space-y-4 sm:space-y-5">
          {/* Reference Banner */}
          <div className="grid w-full min-w-0 grid-cols-1 gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-2 sm:gap-4 sm:p-5 xl:grid-cols-3 xl:p-6">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                Membership / Application Ref
              </p>
              <p className="mt-1.5 break-words font-heading text-lg font-extrabold text-[#101E32]">
                {activeMember.membershipNumber ?? activeMember.applicationRef}
              </p>
              {activeMember.membershipNumber && (
                <p className="text-xs text-[#687586]">
                  App Ref: {activeMember.applicationRef}
                </p>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                Payment Reference
              </p>
              <p className="mt-1.5 break-words font-heading text-lg font-extrabold text-[#147D78]">
                {activeMember.paymentRef ?? "Not yet recorded"}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                Current Membership Status
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <MembershipStatusBadge status={activeMember.membershipStatus} />
                <Badge variant="muted">
                  {activeMember?.subscriptionTier === "ELITE_LIFETIME"
                    ? `Plan: Elite Lifetime${pricing ? ` • ₹${pricing.eliteLifetimeFee.toLocaleString("en-IN")}` : ""}`
                    : `Plan: Ordinary Annual${pricing ? ` • ₹${pricing.ordinaryAnnualFee.toLocaleString("en-IN")}/yr` : ""}`}
                </Badge>
              </div>
            </div>
          </div>

          {isApproved && <AreaCredentialsSection member={activeMember} />}

          {/* 5-Stage Lifecycle */}
          <div className="w-full min-w-0 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:p-5 xl:p-6">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Membership Approval Lifecycle
            </h2>

            <div className="mt-4 space-y-3 sm:mt-5 sm:space-y-4">
              {lifecycle.map((item) => (
                <div
                  key={item.step}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 lg:flex-row lg:items-center lg:gap-4 sm:p-4 ${
                    item.done
                      ? "border-[#147D78]/35 bg-[#147D78]/8"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/50"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-heading text-xs font-extrabold ${
                        item.done
                          ? "bg-[#147D78] text-white"
                          : "bg-[#101E32] text-[#D6A94F]"
                      }`}
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-base font-bold text-[#101E32]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#687586] sm:text-sm">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 self-start lg:self-center">
                    <Badge variant={item.done ? "teal" : "gold"}>
                      {item.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      <span>{item.status}</span>
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#687586] sm:mt-5">
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[#147D78]" />
                Payment Mode: Secure Razorpay Checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="h-4 w-4 text-[#147D78]" />
                Regd. TN Societies Act, 1975
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#147D78]" />
                Validity: {getMembershipValidityLabel(activeMember.subscriptionTier, activeMember.validityDate)}
              </span>
            </div>
          </div>
        </div>
      )}
    </MemberShell>
  );
}

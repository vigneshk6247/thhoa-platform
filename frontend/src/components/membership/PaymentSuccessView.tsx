"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { usePortal } from "@/components/providers/PortalProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function PaymentSuccessView() {
  const { activeApplication } = usePortal();

  return (
    <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xl">
      <div className="bg-[#101E32] px-7 py-10 text-center text-white sm:px-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#147D78] text-white shadow-lg">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <div className="mt-5 inline-flex">
          <Badge variant="goldSolid">Payment Recorded</Badge>
        </div>
        <h2 className="mt-4 font-heading text-2xl font-extrabold sm:text-3xl">
          Your membership application has been submitted successfully.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
          Thank you for submitting your hostel owner application. It is now
          queued for association document verification and admin approval.
        </p>
      </div>

      <div className="p-7 sm:p-10 space-y-6">
        <div className="grid gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]/60 p-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
              Application Reference
            </p>
            <p className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">
              {activeApplication?.applicationRef ?? "Not available"}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
              Payment Reference
            </p>
            <p className="mt-1 font-heading text-lg font-extrabold text-[#147D78]">
              {activeApplication?.paymentRef ?? "Verified by TNHOA"}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
              Amount Paid
            </p>
            <p className="mt-1 text-sm font-bold text-[#101E32]">
              ₹{(activeApplication?.amountPaid ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
              Payment Status
            </p>
            <div className="mt-1">
              <Badge
                variant={
                  activeApplication?.paymentStatus === "SUCCESS" ? "teal" : "gold"
                }
              >
                {activeApplication?.paymentStatus ?? "—"}
              </Badge>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
              Approval Status
            </p>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="gold">
                <Clock className="h-3 w-3" />
                <span>
                  {activeApplication?.applicationStatus ?? "—"}
                </span>
              </Badge>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
              Submitted For
            </p>
            <p className="mt-1 text-sm font-semibold text-[#101E32]">
              {activeApplication?.hostelName ?? "Registered Hostel"} (
              {activeApplication?.ownerName ?? "Hostel Owner"})
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-[#D6A94F]/40 bg-[#D6A94F]/10 p-4 text-xs text-[#172B43]">
          <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#936c1f]" />
          <p className="leading-relaxed">
            <strong className="text-[#101E32]">Next Step:</strong> Sign in with
            your registered email and password on the Membership Portal to view
            your dashboard, edit your profile, and track approval status. Hostel
            management remains locked until Admin Approval.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
          <Button asChild variant="gold" size="lg">
            <Link href="/membership">
              <span>Go to Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="default">
            <Link href="/">
              <ShieldCheck className="h-4 w-4" />
              <span>Return to Homepage</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

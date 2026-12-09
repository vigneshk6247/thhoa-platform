"use client";

import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { ANNUAL_DEMO_MEMBERSHIP_FEE } from "@/data/portalMockData";
import { isMemberApproved } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { MembershipStatusBadge } from "@/components/portal/MembershipStatusBadge";
import { DigitalCertificate } from "@/components/portal/DigitalCertificate";
import { DigitalIdCard } from "@/components/portal/DigitalIdCard";
import { Badge } from "@/components/ui/badge";

export default function MemberMembershipPage() {
  const { activeMember } = usePortal();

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
      description: `Annual demo membership fee of ₹${ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")} recorded in simulation mode.`,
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
        "Full access to Digital Membership Certificate, Digital ID Card, and multi-hostel branch management.",
      status: isApproved ? "Active" : "Locked Until Approval",
      done: isApproved,
    },
  ];

  return (
    <MemberShell
      title="Membership Status, Certificate & Digital ID"
      subtitle="Review your lifecycle status, membership number, and downloadable credentials."
    >
      {activeMember && (
        <div className="space-y-6">
          {/* Reference Banner */}
          <div className="grid gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:grid-cols-3 sm:p-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                Membership / Application Ref
              </p>
              <p className="mt-1.5 font-heading text-lg font-extrabold text-[#101E32]">
                {activeMember.membershipNumber ?? activeMember.applicationRef}
              </p>
              {activeMember.membershipNumber && (
                <p className="text-xs text-[#687586]">
                  App Ref: {activeMember.applicationRef}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                Payment Reference
              </p>
              <p className="mt-1.5 font-heading text-lg font-extrabold text-[#147D78]">
                {activeMember.paymentRef ?? "Not yet recorded"}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#687586]">
                Current Membership Status
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <MembershipStatusBadge status={activeMember.membershipStatus} />
                <Badge variant="muted">
                  Fee: ₹{ANNUAL_DEMO_MEMBERSHIP_FEE.toLocaleString("en-IN")}/yr
                </Badge>
              </div>
            </div>
          </div>

          {isApproved && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
                <h2 className="mb-4 inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                  <Award className="h-5 w-5 text-[#D6A94F]" />
                  <span>Digital Membership Certificate</span>
                </h2>
                <DigitalCertificate member={activeMember} />
              </div>

              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
                <h2 className="mb-4 inline-flex items-center gap-2 font-heading text-lg font-extrabold text-[#101E32]">
                  <CreditCard className="h-5 w-5 text-[#147D78]" />
                  <span>Digital Member ID Card</span>
                </h2>
                <DigitalIdCard member={activeMember} />
              </div>
            </div>
          )}

          {/* 5-Stage Lifecycle */}
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
              Membership Approval Lifecycle
            </h2>

            <div className="mt-6 space-y-4">
              {lifecycle.map((item) => (
                <div
                  key={item.step}
                  className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
                    item.done
                      ? "border-[#147D78]/35 bg-[#147D78]/8"
                      : "border-[#E5E7EB] bg-[#F4F2ED]/50"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-heading text-xs font-extrabold ${
                        item.done
                          ? "bg-[#147D78] text-white"
                          : "bg-[#101E32] text-[#D6A94F]"
                      }`}
                    >
                      {item.step}
                    </span>
                    <div>
                      <h3 className="font-heading text-base font-bold text-[#101E32]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#687586] sm:text-sm">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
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

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#E5E7EB] pt-5 text-xs text-[#687586]">
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[#147D78]" />
                Payment Mode: Frontend Demo Simulation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="h-4 w-4 text-[#147D78]" />
                Regd. TN Societies Act, 1975
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#147D78]" />
                Validity: {activeMember.validityDate ?? "Pending Approval"}
              </span>
            </div>
          </div>
        </div>
      )}
    </MemberShell>
  );
}

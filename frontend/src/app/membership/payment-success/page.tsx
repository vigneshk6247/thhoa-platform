import type { Metadata } from "next";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { PaymentSuccessView } from "@/components/membership/PaymentSuccessView";

export const metadata: Metadata = {
  title: "Application Submitted — Pending Approval",
  description:
    "Your TNHOA membership application has been submitted in demo mode and is awaiting admin approval.",
  alternates: { canonical: "/membership/payment-success" },
};

export default function MembershipPaymentSuccessPage() {
  return (
    <>
      <PageHero
        eyebrow="Submission Confirmation"
        title="Application Submitted Successfully"
        description="Your demo fee has been recorded and your membership application is now pending verification and approval."
        breadcrumbs={[
          { label: "Membership", href: "/membership" },
          { label: "Submission Confirmed" },
        ]}
        badge="Pending Approval"
      />

      <section className="bg-[#F4F2ED] py-12 sm:py-16">
        <Container>
          <PaymentSuccessView />
        </Container>
      </section>
    </>
  );
}

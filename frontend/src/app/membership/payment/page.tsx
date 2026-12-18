import type { Metadata } from "next";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { RazorpayPaymentPanel } from "@/components/membership/RazorpayPaymentPanel";

export const metadata: Metadata = {
  title: "Membership Payment",
  description:
    "Complete your TNHOA membership application payment using the configured payment provider.",
  alternates: { canonical: "/membership/payment" },
};

export default function MembershipPaymentPage() {
  return (
    <>
      <PageHero
        eyebrow="Step 5 — Membership Payment"
        title="Complete Membership Payment"
        description="Pay the server-calculated membership fee to submit your application for review."
        breadcrumbs={[
          { label: "Membership", href: "/membership" },
          { label: "Register", href: "/membership/register" },
          { label: "Payment" },
        ]}
        badge="Secure Payment"
      />

      <section className="bg-[#F4F2ED] py-12 sm:py-16">
        <Container className="max-w-5xl">
          <RazorpayPaymentPanel />
        </Container>
      </section>
    </>
  );
}

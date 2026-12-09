import type { Metadata } from "next";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { DemoPaymentPanel } from "@/components/membership/DemoPaymentPanel";

export const metadata: Metadata = {
  title: "Demo Membership Payment",
  description:
    "Simulated ₹3,000/year TNHOA membership application payment step (frontend demo mode).",
  alternates: { canonical: "/membership/payment" },
};

export default function MembershipPaymentPage() {
  return (
    <>
      <PageHero
        eyebrow="Step 5 — Demo Fee Simulation"
        title="Annual Membership Fee: ₹3,000"
        description="Simulate a payment outcome to complete your demo membership submission."
        breadcrumbs={[
          { label: "Membership", href: "/membership" },
          { label: "Register", href: "/membership/register" },
          { label: "Demo Payment" },
        ]}
        badge="Simulation Only"
      />

      <section className="bg-[#F4F2ED] py-12 sm:py-16">
        <Container className="max-w-5xl">
          <DemoPaymentPanel />
        </Container>
      </section>
    </>
  );
}

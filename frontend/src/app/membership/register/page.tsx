import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { RegistrationWizard } from "@/components/membership/RegistrationWizard";

export const metadata: Metadata = {
  title: "Hostel Owner Registration",
  description:
    "4-step Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA) membership registration, document upload, and review.",
  alternates: { canonical: "/membership/register" },
};

export default function MembershipRegisterPage() {
  return (
    <>
      <PageHero
        eyebrow="New Member Application"
        title="Hostel Owner Membership Registration"
        description="Complete all four steps — Owner Details, Hostel Details, Document Uploads, and Application Review — before proceeding to the demo fee."
        breadcrumbs={[
          { label: "Membership", href: "/membership" },
          { label: "Register" },
        ]}
        badge="4-Step Onboarding"
      />

      <section className="bg-[#F4F2ED] py-12 sm:py-16">
        <Container className="max-w-4xl">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#687586] shadow-sm">
                Loading registration form...
              </div>
            }
          >
            <RegistrationWizard />
          </Suspense>
        </Container>
      </section>
    </>
  );
}

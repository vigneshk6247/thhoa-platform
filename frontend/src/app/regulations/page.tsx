import type { Metadata } from "next";
import { tnhoaService } from "@/services/api";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { RegulationsBrowser } from "@/components/regulations/RegulationsBrowser";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "Rules & Regulations / Bylaws",
  description:
    "Official TNHOA Rules, Regulations, and Bylaws covering membership renewal, operational benchmarks, licensing compliance, branch reporting, and member protection.",
  alternates: { canonical: "/regulations" },
};

export const dynamic = "force-dynamic";

export default async function RegulationsPage() {
  const { metadata: regMeta, items } = await tnhoaService.getRegulations();

  return (
    <>
      <PageHero
        eyebrow="Governance & Bylaws"
        title="Association Rules & Regulations"
        description="All members of the Tamil Nadu IT Hostel & PG Owners Welfare Association adhere to these bylaws to maintain discipline, statutory compliance, and collective welfare."
        breadcrumbs={[{ label: "Rules & Regulations" }]}
        badge="Published Regulations"
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container className="max-w-5xl">
          <RegulationsBrowser
            items={items}
            lastUpdated={regMeta.lastUpdated}
            disclaimer={regMeta.disclaimer}
          />
        </Container>
      </section>

      <CTASection />
    </>
  );
}

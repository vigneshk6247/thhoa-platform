import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { StatisticsSection } from "@/components/home/StatisticsSection";
import { AboutSection } from "@/components/home/AboutSection";
import { MissionSection } from "@/components/home/MissionSection";
import { AchievementsSection } from "@/components/home/AchievementsSection";
import { ServicesSection } from "@/components/home/ServicesSection";
import { MembershipSection } from "@/components/home/MembershipSection";
import { CommitteeSection } from "@/components/home/CommitteeSection";
import { EventsSection } from "@/components/home/EventsSection";
import { NewsSection } from "@/components/home/NewsSection";
import { GallerySection } from "@/components/home/GallerySection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { CTASection } from "@/components/home/CTASection";

export const metadata: Metadata = {
  title: "TNHOA | Tamil Nadu IT Hostel & PG Owners Welfare Association",
  description:
    "A stronger voice for every Hostel & PG owner in Tamil Nadu. Legally registered welfare association representing 1,600+ members and 10,000+ hostels & PGs.",
  alternates: {
    canonical: "/",
  },
};


export default function HomePage() {
  return (
    <>
      <HeroSection />
      <StatisticsSection />
      <AboutSection />
      <CommitteeSection />
      <MissionSection />
      <AchievementsSection />
      <ServicesSection />
      <MembershipSection />
      <EventsSection />
      <NewsSection />
      <GallerySection />
      <TestimonialsSection />
      <CTASection />
    </>
  );
}

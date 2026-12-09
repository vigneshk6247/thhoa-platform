import type { Metadata } from "next";
import { ComingSoonExperience } from "@/components/shared/ComingSoonExperience";

export const metadata: Metadata = {
  title: "Digital Membership Portal — Coming Soon",
  description:
    "We are preparing a better digital membership experience for Tamil Nadu's IT Hostel and PG owners. Our membership portal will be available soon.",
  alternates: { canonical: "/membership-coming-soon" },
};

export default function MembershipComingSoonPage() {
  return <ComingSoonExperience />;
}

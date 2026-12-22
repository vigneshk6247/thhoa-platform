import type { MembershipTier } from "@/types";

export const membershipTiers: MembershipTier[] = [
  {
    id: "ordinary",
    name: "Annual Membership",
    subtitle: "Annual Association Membership",
    fee: "₹3,000",
    feePeriod: "per branch / year",
    validity: "Renewable Every December–January",
    eligibility: "Men's and Women's hostel & PG owners complying with association rules.",
    featured: false,
    badge: "Annual Membership Benefits",
    description: "Annual membership with association support and collective representation.",
    features: [
      "Official TNHOA membership recognition",
      "Local body and inspection guidance",
      "License and approval documentation assistance",
      "Official circulars and meeting participation",
    ],
    notes: [
      "Separate annual fee applies for branches in different locations.",
      "Renewal is required every year during December–January.",
    ],
  },
  {
    id: "elite",
    name: "Elite Membership",
    subtitle: "Lifetime Association Membership",
    fee: "₹20,000",
    feePeriod: "per branch / lifetime",
    validity: "Lifetime Validity",
    eligibility: "Established hostel & PG owners committed to long-term association support.",
    featured: true,
    badge: "Lifetime Membership Benefits",
    description: "Lifetime membership with priority association support.",
    features: [
      "Lifetime validity per registered branch",
      "Priority licensing and civic escalation support",
      "Single Window documentation guidance",
      "Priority zonal and state-level representation",
    ],
    notes: ["One-time fee is per branch.", "All branches must be disclosed to the zonal team."],
  },
];

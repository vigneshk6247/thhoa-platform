import {
  MembershipComparisonRow,
  MembershipFAQ,
  MembershipTier,
} from "@/types";

export const membershipTiers: MembershipTier[] = [
  {
    id: "ordinary",
    name: "Ordinary Membership",
    subtitle: "Annual Association Membership",
    fee: "₹2,000",
    feePeriod: "per branch / year",
    validity: "Annual (Renewable Dec–Jan)",
    eligibility:
      "Men's and Ladies' hostel & PG owners complying with association rules and mandatory statutory standards.",
    featured: false,
    badge: "Annual Plan",
    description:
      "Essential annual membership providing access to association support, regulatory guidance, and collective representation.",
    features: [
      "Official TNHOA membership recognition",
      "Support in local body issues & inspections",
      "Assistance with hostel license & approval documentation",
      "Guidance on rent benchmarks, EB charges & holidays",
      "Official circulars, meeting notices & AGM participation",
      "Collective protection for legally compliant operations",
    ],
    notes: [
      "Separate ₹2,000 fee applies for branches in different locations.",
      "Multiple branches within the same locality require no additional fee.",
      "Renewal is mandatory every year during the December–January window.",
    ],
  },
  {
    id: "elite",
    name: "Elite Membership",
    subtitle: "Lifetime Association Membership",
    fee: "₹20,000",
    feePeriod: "per branch / lifetime",
    validity: "Lifetime Validity",
    eligibility:
      "Established Men's and Ladies' hostel & PG owners committed to long-term industry compliance and association leadership.",
    featured: true,
    badge: "Lifetime Priority",
    description:
      "Comprehensive lifetime membership offering uninterrupted institutional support, long-term benefits, and priority association assistance.",
    features: [
      "Lifetime validity per registered branch without annual renewal hassle",
      "Priority association support for licensing & civic escalations",
      "Full access to Single Window licensing documentation guidance",
      "Direct representation in zonal & state-level industry discussions",
      "Complete access to safety workshops, circulars & AGM voting rights",
      "Strong long-term collective protection & peer network",
    ],
    notes: [
      "One-time published fee of ₹20,000 per branch (subject to official association confirmation).",
      "All branches operated by a member must be disclosed to the zonal team.",
    ],
  },
];

export const membershipComparison: MembershipComparisonRow[] = [
  {
    feature: "Published Fee",
    ordinary: "₹2,000 per branch / year",
    elite: "₹20,000 per branch (one-time)",
  },
  {
    feature: "Validity & Renewal",
    ordinary: "Annual (renewed Dec–Jan)",
    elite: "Lifetime validity",
  },
  {
    feature: "Multi-Branch Policy",
    ordinary: "Separate fee per distinct location; same area exempt",
    elite: "Per branch lifetime coverage",
  },
  {
    feature: "Local Body & Inspection Guidance",
    ordinary: "Included",
    elite: "Priority Support",
  },
  {
    feature: "License & Approval Assistance",
    ordinary: "Included",
    elite: "Priority Documentation Guidance",
  },
  {
    feature: "Circulars, AGM & Zonal Meetings",
    ordinary: "Mandatory Participation",
    elite: "Mandatory Participation + Priority Engagement",
  },
  {
    feature: "Collective Protection & Representation",
    ordinary: "Full Association Backing",
    elite: "Full Association Backing (Priority)",
  },
];

export const membershipFaqs: MembershipFAQ[] = [
  {
    id: "eligibility",
    question: "Who is eligible to apply for TNHOA membership?",
    answer:
      "Owners of Men's and Ladies' IT hostels and PG accommodations in Tamil Nadu who operate legally and agree to comply with all association bylaws, licensing norms, CCTV/biometric standards where applicable, and resident register maintenance are eligible.",
  },
  {
    id: "multi-branch",
    question: "How are fees structured if I operate multiple hostel branches?",
    answer:
      "Under Ordinary Membership, if a member operates branches in different locations, a separate ₹2,000 annual fee applies per branch. If multiple branches are located within the same locality/area, no additional fee is required. Every branch must be reported to the zonal team.",
  },
  {
    id: "portal-status",
    question: "Can I register or pay membership fees online right now?",
    answer:
      "Our new digital membership onboarding portal is currently in preparation and will launch soon. Clicking 'Become a Member' directs you to the Membership Portal Coming Soon page. For immediate assistance, please contact the TNHOA helpline at +91 99400 96721.",
  },
  {
    id: "fee-verification",
    question: "Are the listed membership fees final?",
    answer:
      "The fees shown (₹2,000/year for Ordinary and ₹20,000 lifetime for Elite) reflect the figures currently published by TNHOA on tnhoa.in. Prospective members should verify current fee schedules and bank account details directly with the association prior to remittance.",
  },
  {
    id: "meetings",
    question: "Are there mandatory obligations after becoming a member?",
    answer:
      "Yes. As outlined in our Rules & Regulations, members are expected to attend local monthly zonal meetings, the Annual General Body Meeting (AGM), adhere to official circulars/voice notes, maintain valid government licenses, and report any branch openings, closings, or shifts.",
  },
];

export const membershipFeeVerificationNotice =
  "Note: Membership fee figures reflect published association information and should be verified directly with TNHOA office bearers prior to remittance.";

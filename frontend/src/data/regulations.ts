import { RegulationItem } from "@/types";

export const regulationsMetadata = {
  lastUpdated: "Published on tnhoa.in (Verify current bylaws with Office Bearers)",
  disclaimer:
    "Association rules, operational benchmarks, and bylaws are framed for member discipline and collective welfare. They do not substitute for, override, or replace applicable Central, State, Municipal, Police, or Fire Safety laws and statutory regulations.",
};

export const regulationsData: RegulationItem[] = [
  {
    id: "membership-fees-and-renewal",
    number: "01",
    title: "Membership Fees and Renewal",
    summary:
      "Annual fee structure, renewal timeline, and branch-wise applicability.",
    details: [
      "Annual membership fee is ₹2,000 per branch, payable to the association's official bank account during the December–January renewal period.",
      "Renewal is mandatory every year; failure to renew on time may lead to automatic cancellation of membership.",
      "If a member operates multiple branches in different locations, separate fees apply for each branch.",
      "If a member operates multiple branches within the same locality, no extra fee is required.",
    ],
  },
  {
    id: "hostel-rent-and-operational-guidelines",
    number: "02",
    title: "Hostel Rent and Operational Guidelines",
    summary:
      "Uniform operational benchmarks to maintain quality and prevent unhealthy competition.",
    details: [
      "Standard rent guidelines are framed to maintain uniformity and avoid unhealthy competition across member properties.",
      "Published benchmark minimum hostel rent is fixed at ₹6,000 per inmate (inclusive of food), with electricity charged at a minimum ₹14 per unit, subject to periodic association revision.",
      "Owners must responsibly factor in staff salaries and recurring operational expenses when setting property tariffs.",
      "Official revisions and operational updates are shared exclusively through the official association WhatsApp group.",
    ],
  },
  {
    id: "communication-and-compliance",
    number: "03",
    title: "Communication and Compliance",
    summary:
      "Adherence to official directives, circulars, and General Body participation.",
    details: [
      "Members must follow all instructions and collective decisions communicated through the State President's official voice notes, association circulars, and official WhatsApp channels.",
      "Staying updated with official announcements and attending the Annual General Body Meeting (AGM) is mandatory for every member.",
    ],
  },
  {
    id: "meetings-and-participation",
    number: "04",
    title: "Meetings and Participation",
    summary:
      "Mandatory attendance at local monthly Executive & Zonal Committee meetings.",
    details: [
      "Members must attend monthly meetings conducted locally by the Executive Committee or Zonal Committee.",
      "Meetings cover local civic issues, regulatory policy updates, and ongoing association activities.",
      "Non-attendance without a valid reason is treated as non-cooperation with the association.",
    ],
  },
  {
    id: "meeting-frequency",
    number: "05",
    title: "Meeting Frequency",
    summary: "Minimum annual cadence of zonal, monthly, and general body sessions.",
    details: [
      "The association conducts a minimum of ten (10) official meetings every year, encompassing zonal, monthly, and general body sessions.",
      "All members are expected to actively participate and cooperate in official meetings and collective activities.",
    ],
  },
  {
    id: "licenses-and-legal-compliance",
    number: "06",
    title: "Licenses and Legal Compliance",
    summary:
      "Mandatory statutory licensing and safety compliance for all men's and women's hostels.",
    details: [
      "Obtaining and maintaining all required government licenses and statutory approvals is mandatory for both men's and women's hostels.",
      "Members must ensure full compliance with local body regulations, police verification and fire safety norms, and health, safety, and welfare requirements.",
      "Mandatory operational safeguards include valid licenses, functional CCTV systems, biometric access where applicable, visible name boards, and proper resident registers.",
    ],
  },
  {
    id: "association-assistance",
    number: "07",
    title: "Association Assistance",
    summary:
      "Guidance and liaison support extended by Office Bearers for licensing and documentation.",
    details: [
      "Office Bearers and Executive Committee members assist and guide members in applying for hostel licenses, completing documentation, and liaising with relevant government departments.",
      "This institutional assistance is extended strictly to members who comply with association rules and statutory legal requirements.",
    ],
  },
  {
    id: "hostel-branch-reporting",
    number: "08",
    title: "Hostel Branch Reporting",
    summary:
      "Mandatory disclosure of all operating branches and prior intimation of changes.",
    details: [
      "All hostel branches operated by a member must be properly reported and registered with the association's zonal team.",
      "Any opening, closing, or shifting of a branch must be informed in advance.",
      "Failure to disclose branch details is treated as a violation of association rules.",
    ],
  },
  {
    id: "member-protection-and-support",
    number: "09",
    title: "Member Protection and Support",
    summary:
      "Collective representation against unlawful threats and local operational difficulties.",
    details: [
      "The association extends collective support and representation to members facing local body issues, unlawful threats, or operational difficulties.",
      "Protection and representation are conditional upon the member operating the hostel legally and in full compliance with applicable laws and association bylaws.",
    ],
  },
  {
    id: "disciplinary-authority",
    number: "10",
    title: "Disciplinary Authority & Membership Cancellation",
    summary:
      "Authority to suspend or cancel membership for violations and appeal procedure.",
    details: [
      "The State Secretary holds authority to suspend, cancel, or dismiss membership in cases of rule violations, fee non-payment, licensing breaches, bringing disrepute to the association, or repeated non-attendance.",
      "A written notice is issued prior to permanent cancellation, except in cases of serious misconduct.",
      "Cancelled members are not entitled to any fee refund, and may submit a written appeal to the Office Bearers within the specified period; the Office Bearers' decision is final and binding.",
    ],
  },
];

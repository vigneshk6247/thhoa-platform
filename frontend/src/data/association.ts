import {
  AchievementItem,
  ServiceItem,
  StatItem,
  ValueItem,
} from "@/types";

export const associationConfig = {
  shortName: "TNHOA",
  fullName: "Tamil Nadu IT Hostel & PG Owners Welfare Association",
  tagline: "One Association. One Community. One Strong Voice.",
  heroHeadline: "A Stronger Voice for Every Hostel & PG Owner.",
  heroSubheadline:
    "Building a safer, stronger and more united hostel industry across Tamil Nadu.",
  establishedYear: 2020,
  registrationAct: "Tamil Nadu Societies Registration Act, 1975",
  registrationNumber: "404/2020",
  siteUrl: "https://tnhoa.in",
  logo: {
    src: "/images/tamilNadu_Hostel.png",
    alt: "Tamil Nadu IT Hostel & PG Owners Welfare Association Official Seal",
  },
  contact: {
    phone: "+91 99400 96721",
    whatsappNumber: "919940096721",
    whatsappHref: "https://wa.me/919940096721",
    email: "info@tnithostelpgassociation.com",
    addressLine1: "No. 43, Annai Indira Nagar,",
    addressLine2: "Thoraipakkam, Chennai – 600097",
    fullAddress:
      "No. 43, Annai Indira Nagar, Thoraipakkam, Chennai – 600097.",
    officeHours: "09:00 AM – 06:00 PM",
    googleMapsLink:
      "https://www.google.com/maps/place/43,+Annai+Indra+Nagar+Main+Rd,+Annani+Indira+Nagar,+Muttukkaranchavadi,+Thoraipakkam,+Chennai,+Tamil+Nadu+600097/@12.9289178,80.2313453,17z/data=!3m1!4b1!4m6!3m5!1s0x3a525cf644168baf:0xd566a2aa996b70db!8m2!3d12.9289126!4d80.2339202!16s%2Fg%2F11h028vk8d?entry=ttu",
    googleMapsEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.670096477063!2d80.2339202!3d12.928912599999997!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a525cf644168baf%3A0xd566a2aa996b70db!2s43%2C%20Annai%20Indra%20Nagar%20Main%20Rd%2C%20Annani%20Indira%20Nagar%2C%20Muttukkaranchavadi%2C%20Thoraipakkam%2C%20Chennai%2C%20Tamil%20Nadu%20600097!5e0!3m2!1sen!2sin!4v1769516706330!5m2!1sen!2sin",
  },
  activeDistricts: [
    "Chennai",
    "Kanchipuram",
    "Chengalpattu",
    "Thiruvallur",
  ],
  foundingMembers: [
    "A. Seetharaman",
    "R. V. Subbaiah",
    "G. Karthick",
    "R. Srinivasalu",
    "Laka Srinivasalu",
    "P. Chinna Raja",
  ],
  overviewParagraphs: [
    "Before the formation of the association, many hostel and PG owners faced pressure, threats, and unfair demands from local bodies and anti-social elements, especially owners operating away from their native regions.",
    "Recognising these issues early, six founding members — A. Seetharaman, R. V. Subbaiah, G. Karthick, R. Srinivasalu, Laka Srinivasalu, and P. Chinna Raja — came together in 2020 to form a single, unified body to protect owners' interests and resolve industry-wide challenges collectively.",
    "Legally registered under the Tamil Nadu Societies Registration Act, 1975 (Registration No: 404/2020), the association works closely with government and local authorities to ensure safe, transparent, and peaceful business operations primarily across Chennai, Kanchipuram, Chengalpattu, and Thiruvallur districts, with a growing presence across Tamil Nadu.",
  ],
  vision:
    "To ensure that hostel and PG owners across Tamil Nadu can operate their businesses peacefully, without fear, and with the constructive support of government and local authorities — fostering a safe, transparent, and stable accommodation ecosystem for IT professionals and working communities.",
  missionSummary:
    "To unite hostel and PG owners under a legally registered welfare body that resolves operational and regulatory challenges, upholds ethical and transparent industry practices, promotes safety and hygiene standards, and provides collective representation.",
  objectives: [
    "Protect hostel and PG owners from unlawful threats, harassment, and unfair local pressures through collective strength.",
    "Facilitate smooth compliance with government licensing, fire safety, police, and local body regulations.",
    "Promote uniform, ethical operational standards covering rent structures, electricity billing, hygiene, and resident safety.",
    "Conduct regular zonal, monthly, and annual general body meetings to address ground-level issues and disseminate policy updates.",
    "Represent the collective interests of Tamil Nadu's IT hostel and PG sector before state government departments and civic bodies.",
  ],
};

export const associationStats: StatItem[] = [
  {
    id: "members",
    value: 2000,
    suffix: "+",
    label: "Members",
    sublabel: "Registered hostel & PG owners united across districts",
  },
  {
    id: "hostels",
    value: 10000,
    suffix: "+",
    label: "Hostels & PGs",
    sublabel: "Properties represented across IT corridors & urban hubs",
  },
  {
    id: "established",
    value: 2020,
    label: "Established",
    sublabel: "Registered under TN Societies Registration Act (No. 404/2020)",
    formatAsYear: true,
  },
];

export const missionValues: ValueItem[] = [
  {
    id: "unity",
    title: "Unity",
    summary:
      "Bringing together owners across native and regional backgrounds into one cohesive, mutually supportive statewide body.",
    iconName: "Users",
  },
  {
    id: "owner-welfare",
    title: "Owner Welfare",
    summary:
      "Standing firmly beside members against unfair local pressures so owners can run operations peacefully and with dignity.",
    iconName: "HeartHandshake",
  },
  {
    id: "legal-compliance",
    title: "Legal Compliance",
    summary:
      "Guiding every men's and women's hostel toward proper statutory licenses, fire NOCs, and civic documentation.",
    iconName: "Scale",
  },
  {
    id: "safety",
    title: "Safety",
    summary:
      "Enforcing mandatory safeguards including CCTV surveillance, biometric access where applicable, name boards, and resident registers.",
    iconName: "ShieldCheck",
  },
  {
    id: "transparency",
    title: "Transparency",
    summary:
      "Promoting fair rent benchmarks, transparent electricity billing guidance, and clear communication via official circulars.",
    iconName: "Eye",
  },
  {
    id: "collective-representation",
    title: "Collective Representation",
    summary:
      "Engaging constructively with the Tamil Nadu Government, police, and municipal corporations on policy and regulatory frameworks.",
    iconName: "Landmark",
  },
];

export const achievements: AchievementItem[] = [
  {
    id: "establishment-2020",
    period: "2020",
    title: "Association Establishment & Legal Registration",
    description:
      "Founded by six committed hostel owners and formally registered under the Tamil Nadu Societies Registration Act, 1975 (Registration No: 404/2020) to unify scattered operators.",
    highlight: "Reg. No: 404/2020",
  },
  {
    id: "collective-representation",
    period: "2020 – Present",
    title: "Organized Collective Representation",
    description:
      "Built a structured statewide network spanning 2,000+ members and nearly 10,000 hostels & PGs across Chennai, Kanchipuram, Chengalpattu, Thiruvallur, and beyond.",
    highlight: "2,000+ Members",
  },
  {
    id: "government-engagement",
    period: "Ongoing",
    title: "Continuous Government & Civic Engagement",
    description:
      "Maintained active dialogue with Tamil Nadu state authorities, local corporations, police, and fire safety departments to resolve inspection, licensing, and operational bottlenecks.",
    highlight: "Statewide Advocacy",
  },
  {
    id: "single-window-system",
    period: "Landmark Milestone",
    title: "Single Window System for Hostel Licenses",
    description:
      "Successfully represented the industry before the Tamil Nadu Government, resulting in the implementation of the Single Window System for Hostel Licenses to streamline statutory approvals.",
    highlight: "Key Policy Win",
  },
];

export const associationServices: ServiceItem[] = [
  {
    id: "membership-services",
    number: "01",
    title: "Membership Services",
    description:
      "Structured Ordinary (annual) and Elite (lifetime) membership tiers tailored for single-branch and multi-branch hostel & PG operators.",
    highlights: [
      "Official association recognition",
      "Branch registration & zonal onboarding",
      "Access to AGM and 10+ annual meetings",
    ],
    iconName: "BadgeCheck",
    href: "/membership",
  },
  {
    id: "owner-support-welfare",
    number: "02",
    title: "Owner Support & Welfare",
    description:
      "Direct assistance in addressing local body issues, operational disputes, and practical guidance on rent structures, EB tariffs, and holidays.",
    highlights: [
      "Local body & inspection support",
      "Uniform rent & EB tariff guidance",
      "Peer community & zonal coordination",
    ],
    iconName: "HandHeart",
    href: "/contact",
  },
  {
    id: "compliance-legal-guidance",
    number: "03",
    title: "Compliance & Legal Guidance",
    description:
      "Step-by-step assistance from Office Bearers and Executive Committee members for hostel licensing, documentation, and statutory safety norms.",
    highlights: [
      "Single Window license documentation help",
      "Police, fire & municipal norm adherence",
      "CCTV, biometric & register standards",
    ],
    iconName: "FileCheck2",
    href: "/regulations",
  },
  {
    id: "government-representation",
    number: "04",
    title: "Government Representation",
    description:
      "Unified advocacy before Tamil Nadu Government departments, civic corporations, and regulatory bodies to safeguard lawful hostel operations.",
    highlights: [
      "Policy submissions & regulatory liaison",
      "Single Window System advocacy",
      "Clarification on government declarations",
    ],
    iconName: "Building2",
    href: "/about",
  },
  {
    id: "industry-awareness",
    number: "05",
    title: "Industry Awareness",
    description:
      "Regular awareness programs, safety workshops, and official circulars keeping owners informed on hygiene, regulatory updates, and best practices.",
    highlights: [
      "Safety & hygiene training workshops",
      "Official circulars & voice note updates",
      "Professional management standards",
    ],
    iconName: "Megaphone",
    href: "/events",
  },
  {
    id: "collective-protection",
    number: "06",
    title: "Collective Protection",
    description:
      "A registered institutional shield protecting compliant members from unlawful threats, intimidation, or arbitrary operational disruptions.",
    highlights: [
      "Rapid escalation via zonal teams",
      "Protection for legally compliant hostels",
      "Strong collective solidarity statewide",
    ],
    iconName: "Shield",
    href: "/regulations#member-protection-and-support",
  },
];

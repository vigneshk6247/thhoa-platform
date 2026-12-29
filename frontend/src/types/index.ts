export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export interface AnnouncementItem {
  id: string;
  badge: string;
  text: string;
  href: string;
  ctaLabel: string;
  isOfficial: boolean;
}

export interface StatItem {
  id: string;
  value: number;
  suffix?: string;
  label: string;
  sublabel: string;
  formatAsYear?: boolean;
}

export interface ValueItem {
  id: string;
  title: string;
  summary: string;
  iconName: string;
}

export interface AchievementItem {
  id: string;
  period: string;
  title: string;
  description: string;
  highlight?: string;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  description: string;
  highlights: string[];
  iconName: string;
  href?: string;
}

export interface MembershipTier {
  id: "ordinary" | "elite";
  name: string;
  subtitle: string;
  fee: string;
  feePeriod: string;
  validity: string;
  eligibility: string;
  featured?: boolean;
  badge?: string;
  description: string;
  features: string[];
  notes: string[];
}

export interface MembershipComparisonRow {
  feature: string;
  ordinary: string;
  elite: string;
}

export interface MembershipFAQ {
  id: string;
  question: string;
  answer: string;
}

export interface CommitteeMember {
  id: string;
  name: string;
  designation: string;
  image: string;
  images?: string[];
  fullImage?: string;
  isFoundingMember: boolean;
  roleOrder: number;
  verifiedNotes?: string;
}

export type EventCategory =
  | "General Body Meeting"
  | "Workshop & Compliance"
  | "Zonal Meet"
  | "Safety & Hygiene";

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  category: EventCategory;
  status: "Dates to Be Announced" | "Past (Archive)";
  displayDate: string;
  displayTime: string;
  location: string;
  coverImage: string;
  description: string;
  agenda: string[];
  galleryId?: string;
  gallerySlug?: string;
  isSampleData: boolean;
}

export type NewsCategory =
  | "Circulars"
  | "Policy & Licensing"
  | "Meeting Notices"
  | "Industry Updates";

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: NewsCategory;
  publishedLabel: string;
  publishedISO: string;
  readingTime: string;
  coverImage: string;
  featured?: boolean;
  isSampleContent: boolean;
  author: string;
  content: string[];
  keyTakeaways: string[];
}

export type GalleryCategory =
  | "Association Meetings"
  | "Workshops & Awareness Programs"
  | "Hostel & PG Facilities"
  | "Member & Community Activities";

export interface GalleryPhoto {
  id: string;
  slug?: string;
  title: string;
  caption: string;
  category: GalleryCategory;
  image: string;
  images?: string[];
  aspect: "landscape" | "portrait" | "square";
}

export interface TestimonialItem {
  id: string;
  name: string;
  designation?: string;
  quote: string;
  avatar: string;
  sourcePage: string;
}

export interface RegulationItem {
  id: string;
  number: string;
  title: string;
  summary: string;
  details: string[];
}
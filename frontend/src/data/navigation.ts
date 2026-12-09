import { AnnouncementItem, NavItem } from "@/types";

export const mainNavigation: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "News", href: "/news" },
  { label: "Membership", href: "/membership" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact Us", href: "/contact" },
];

export const footerQuickLinks: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Executive Committee", href: "/committee" },
  { label: "Events", href: "/events" },
  { label: "News & Circulars", href: "/news" },
  { label: "Membership", href: "/membership" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact Us", href: "/contact" },
];

export const footerGovernanceLinks: NavItem[] = [
  { label: "Rules & Regulations", href: "/regulations" },
  { label: "Membership Portal", href: "/membership" },
  { label: "Compliance Guidelines", href: "/regulations#licenses-and-legal-compliance" },
  { label: "Member Helpline", href: "/contact" },
];

export const announcements: AnnouncementItem[] = [
  {
    id: "single-window-update",
    badge: "Official Milestone",
    text: "Single Window System for Hostel Licenses implemented through continuous representation with the Tamil Nadu Government.",
    href: "/about#achievements",
    ctaLabel: "View Milestone",
    isOfficial: true,
  },
  {
    id: "membership-portal-update",
    badge: "Portal Active (Demo)",
    text: "Hostel & PG Owner Membership Portal is open in demo mode for registration, sign-in, and branch management.",
    href: "/membership",
    ctaLabel: "Open Portal",
    isOfficial: true,
  },
  {
    id: "agm-and-zonal-meetings",
    badge: "Member Notice",
    text: "Members are advised to follow official circulars, President voice notes, and attend scheduled zonal & AGM meetings.",
    href: "/regulations",
    ctaLabel: "Read Bylaws",
    isOfficial: true,
  },
];

export const BECOME_A_MEMBER_HREF = "/membership";
export const MEMBERSHIP_COMING_SOON_HREF = "/membership-coming-soon";

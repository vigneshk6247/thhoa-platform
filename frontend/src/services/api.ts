import {
  achievements,
  associationConfig,
  associationServices,
  associationStats,
  missionValues,
} from "@/data/association";
import { committeeMembers } from "@/data/committee";
import {
  membershipComparison,
  membershipFaqs,
  membershipFeeVerificationNotice,
  membershipTiers,
} from "@/data/membership";
import { announcements, mainNavigation } from "@/data/navigation";
import { apiRequest } from "@/services/api-client";
import { paymentService } from "@/services/payment.service";
import type {
  CommitteeMember,
  EventItem,
  GalleryCategory,
  GalleryPhoto,
  NewsArticle,
  RegulationItem,
  TestimonialItem,
} from "@/types";

const galleryCategories: Array<"All" | GalleryCategory> = [
  "All",
  "Association Meetings",
  "Workshops & Awareness Programs",
  "Hostel & PG Facilities",
  "Member & Community Activities",
];

const regulationsMetadata = {
  lastUpdated: "Published association regulations",
  disclaimer:
    "Association rules do not replace applicable Central, State, Municipal, Police, or Fire Safety laws and statutory regulations.",
};

/**
 * Centralized frontend data service layer.
 * Public content is loaded from the backend; static modules are limited to
 * association branding and presentation copy.
 */
interface PublishedContent {
  id?: string;
  _id?: string;
  slug?: string;
  title: string;
  publishAt?: string;
  createdAt?: string;
  data?: Record<string, unknown>;
}

function recordId(item: PublishedContent): string {
  const id = item.id ?? item._id;
  if (!id) throw new Error("The content API returned an item without an ID.");
  return id;
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

async function getPublishedContent(type: string): Promise<PublishedContent[]> {
  const { items } = await apiRequest<{ items: PublishedContent[] }>(
    `/public/content/${type}`
  );
  return items;
}

export const tnhoaService = {
  getAssociationConfig: () => associationConfig,
  getNavigation: () => mainNavigation,
  getAnnouncements: () => announcements,
  getStats: () => associationStats,
  getValues: () => missionValues,
  getAchievements: () => achievements,
  getServices: () => associationServices,

  async getCommitteeMembers(): Promise<CommitteeMember[]> {
    return [...committeeMembers].sort((a, b) => a.roleOrder - b.roleOrder);
  },

  async getMembershipData() {
    const pricing = await paymentService.getMembershipPlanPricing();
    const annualFee = `₹${pricing.ordinaryAnnualFee.toLocaleString("en-IN")}`;
    const eliteFee = `₹${pricing.eliteLifetimeFee.toLocaleString("en-IN")}`;
    const updatePublishedFees = (text: string) =>
      text
        .replaceAll("₹3,000", annualFee)
        .replaceAll("₹3,000", annualFee)
        .replaceAll("₹20,000", eliteFee);
    return {
      tiers: membershipTiers.map((tier) => ({
        ...tier,
        fee:
          tier.id === "elite"
            ? eliteFee
            : annualFee,
        notes: tier.notes.map(updatePublishedFees),
      })),
      comparison: membershipComparison.map((row) => ({
        ...row,
        ordinary: updatePublishedFees(row.ordinary),
        elite: updatePublishedFees(row.elite),
      })),
      faqs: membershipFaqs.map((faq) => ({
        ...faq,
        answer: updatePublishedFees(faq.answer),
      })),
      feeNotice: updatePublishedFees(membershipFeeVerificationNotice),
    };
  },

  async getEvents(): Promise<EventItem[]> {
    const items = await getPublishedContent("EVENT");
    return items.map((item) => {
      const data = item.data ?? {};
      const status = stringValue(data.status).toUpperCase();
      const date = stringValue(data.date, item.publishAt ?? item.createdAt ?? "");
      const displayDate = stringValue(
        data.displayDate,
        date ? new Date(date).toLocaleDateString("en-IN") : "Date to be announced"
      );
      return {
        id: recordId(item),
        slug: item.slug ?? recordId(item),
        title: item.title,
        category: stringValue(data.category, "General Body Meeting") as EventItem["category"],
        status: status === "COMPLETED" || status === "PAST" ? "Past" : "Upcoming",
        displayDate,
        displayTime: stringValue(data.displayTime, stringValue(data.time)),
        location: stringValue(data.location, stringValue(data.venue)),
        coverImage: stringValue(data.coverImage, stringValue(data.image)),
        description: stringValue(data.description),
        agenda: stringArray(data.agenda),
      };
    });
  },

  async getNews(): Promise<NewsArticle[]> {
    const items = await getPublishedContent("NEWS");
    return items.map((item) => {
      const data = item.data ?? {};
      const publishedISO = stringValue(
        data.publishedISO,
        item.publishAt ?? item.createdAt ?? ""
      ).slice(0, 10);
      const content = stringArray(data.content);
      return {
        id: recordId(item),
        slug: item.slug ?? recordId(item),
        title: item.title,
        excerpt: stringValue(data.excerpt, stringValue(data.summary)),
        category: stringValue(data.category, "Industry Updates") as NewsArticle["category"],
        publishedLabel: stringValue(data.publishedLabel, publishedISO),
        publishedISO,
        readingTime: stringValue(data.readingTime, `${Math.max(1, Math.ceil(content.join(" ").split(/\s+/).length / 220))} min read`),
        coverImage: stringValue(data.coverImage, stringValue(data.image)),
        featured: data.featured === true,
        author: stringValue(data.author, "TNHOA"),
        content,
        keyTakeaways: stringArray(data.keyTakeaways),
      };
    });
  },

  async getNewsBySlug(slug: string): Promise<NewsArticle | undefined> {
    return (await this.getNews()).find((article) => article.slug === slug);
  },

  async getGallery(): Promise<{
    categories: typeof galleryCategories;
    photos: GalleryPhoto[];
  }> {
    const items = await getPublishedContent("GALLERY");
    return {
      categories: galleryCategories,
      photos: items.map((item) => {
        const data = item.data ?? {};
        return {
          id: recordId(item),
          title: item.title,
          caption: stringValue(data.caption, stringValue(data.description)),
          category: stringValue(data.category, "Association Meetings") as GalleryPhoto["category"],
          image: stringValue(data.image, stringValue(data.coverImage)),
          aspect: stringValue(data.aspect, "landscape") as GalleryPhoto["aspect"],
        };
      }),
    };
  },

  async getTestimonials(): Promise<TestimonialItem[]> {
    return [];
  },

  async getRegulations(): Promise<{
    metadata: typeof regulationsMetadata;
    items: RegulationItem[];
  }> {
    const items = await getPublishedContent("REGULATION");
    return {
      metadata: regulationsMetadata,
      items: items.map((item, index) => {
        const data = item.data ?? {};
        return {
          id: recordId(item),
          number: stringValue(data.number, String(index + 1).padStart(2, "0")),
          title: item.title,
          summary: stringValue(data.summary),
          details: stringArray(data.details),
        };
      }),
    };
  },
};

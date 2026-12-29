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
import { regulationsData, regulationsMetadata } from "@/data/regulations";
import { testimonialsData } from "@/data/testimonials";
import { apiUrl } from "@/services/api-client";
import type {
  CommitteeMember,
  EventItem,
  GalleryPhoto,
  NewsArticle,
  RegulationItem,
  TestimonialItem,
} from "@/types";

function reportCmsFailure(resource: string, error: unknown) {
  console.error(`Failed to load public ${resource} from the TNHOA API.`, error);
}

function cmsFetchOptions(): RequestInit {
  return {
    cache: typeof window === "undefined" ? "force-cache" : "no-store",
  };
}

/**
 * Centralized frontend data service layer.
 * Currently backed by local TypeScript data modules.
 * Designed so future Express.js + MongoDB REST endpoints can replace these
 * async accessors without modifying UI components.
 */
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
    return {
      tiers: membershipTiers,
      comparison: membershipComparison,
      faqs: membershipFaqs,
      feeNotice: membershipFeeVerificationNotice,
    };
  },

  async getEvents(homepage = false): Promise<EventItem[]> {
    try {
      const response = await fetch(
        apiUrl(`/public/events${homepage ? "?homepage=true" : ""}`),
        cmsFetchOptions(),
      );
      if (!response.ok) {
        reportCmsFailure("events", new Error(`HTTP ${response.status} from ${response.url}`));
        return [];
      }
      const payload = await response.json() as { items?: Array<{
        id: string;
        slug?: string;
        title: string;
        category?: string;
        eventStatus?: string;
        eventDate?: string;
        dateLabel?: string;
        startTime?: string;
        endTime?: string;
        timeLabel?: string;
        location?: string;
        description?: string;
        agenda?: string[];
        coverDocumentId?: string;
        galleryId?: string;
        gallerySlug?: string;
      }> };
      const items = payload.items?.map((item, index) => {
        const documentId = item.coverDocumentId;
        const isTBA = item.eventStatus === "DATES_TBA";
        const dateLabel = isTBA ? "Schedule TBA" : (item.dateLabel || (item.eventDate ? new Date(item.eventDate).toLocaleDateString("en-IN", { dateStyle: "long" }) : ""));
        const timeLabel = isTBA ? "Schedule TBA" : (item.timeLabel || [item.startTime, item.endTime].filter(Boolean).join(" – "));
        return {
          id: String(item.id || `event-${index}-${String(item.title || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`),
          slug: item.slug ?? String(item.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          title: item.title,
          category: String(item.category ?? "General Body Meeting") as EventItem["category"],
          status: item.eventStatus === "COMPLETED" ? "Past (Archive)" : "Dates to Be Announced",
          displayDate: dateLabel,
          displayTime: timeLabel,
          location: String(item.location ?? ""),
          coverImage: documentId ? apiUrl(`/public/events/cover/${encodeURIComponent(documentId)}`) : "",
          description: String(item.description ?? ""),
          agenda: Array.isArray(item.agenda) ? item.agenda.map(String) : [],
          galleryId: typeof item.galleryId === "string" ? item.galleryId : undefined,
          gallerySlug: typeof item.gallerySlug === "string" ? item.gallerySlug : undefined,
          isSampleData: false,
        } satisfies EventItem;
      });
      return items ?? [];
    } catch (error) {
      reportCmsFailure("events", error);
      return [];
    }
  },

  async getNews(homepage = false): Promise<NewsArticle[]> {
    try {
      const response = await fetch(
        apiUrl(`/public/content/NEWS${homepage ? "?homepage=true" : ""}`),
        cmsFetchOptions(),
      );
      if (!response.ok) {
        reportCmsFailure("news", new Error(`HTTP ${response.status} from ${response.url}`));
        return [];
      }
      const payload = await response.json() as { items?: Array<{ id: string; slug?: string; title: string; data?: Record<string, unknown> }> };
      const items = payload.items?.map((item, index) => {
        const data = item.data ?? {};
        const documentId = typeof data.coverImageDocumentId === "string" ? data.coverImageDocumentId : undefined;
        return {
          id: String(item.id || `news-${index}-${String(item.title || "article").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`),
          slug: typeof data.slug === "string" ? data.slug : item.slug ?? String(item.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          title: item.title,
          excerpt: String(data.excerpt ?? ""),
          category: String(data.category ?? "Policy & Licensing") as NewsArticle["category"],
          publishedLabel: String(data.publishedLabel ?? "TNHOA Bulletin"),
          publishedISO: String(data.publishedISO ?? data.publishAt ?? ""),
          readingTime: String(data.readingTime ?? "3 min read"),
          coverImage: documentId ? apiUrl(`/public/content-media/${encodeURIComponent(documentId)}`) : String(data.coverImage ?? "/images/news1.png"),
          featured: Boolean(data.featured),
          isSampleContent: Boolean(data.isSampleContent),
          author: String(data.author ?? "TNHOA Executive Committee"),
          content: Array.isArray(data.content) ? data.content.map(String) : [],
          keyTakeaways: Array.isArray(data.keyTakeaways) ? data.keyTakeaways.map(String) : [],
        } satisfies NewsArticle;
      });
      return items ?? [];
    } catch (error) {
      reportCmsFailure("news", error);
      return [];
    }
  },

  async getNewsBySlug(slug: string): Promise<NewsArticle | undefined> {
    const articles = await this.getNews();
    return articles.find((article) => article.slug === slug);
  },

  async getGallery(homepage = false): Promise<{
    categories: Array<"All" | GalleryPhoto["category"]>;
    photos: GalleryPhoto[];
  }> {
    try {
      const response = await fetch(
        apiUrl(`/public/content/GALLERY${homepage ? "?homepage=true" : ""}`),
        cmsFetchOptions(),
      );
      if (!response.ok) {
        reportCmsFailure("gallery", new Error(`HTTP ${response.status} from ${response.url}`));
        return { categories: ["All"], photos: [] };
      }
      const payload = await response.json() as { items?: Array<{ id: string; slug?: string; title: string; data?: Record<string, unknown> }> };
      const photos = payload.items?.map((item, index) => {
        const data = item.data ?? {};
        const documentId = typeof data.imageDocumentId === "string" ? data.imageDocumentId : undefined;
        const documentIds = Array.isArray(data.imageDocumentIds)
          ? data.imageDocumentIds.filter((id): id is string => typeof id === "string")
          : documentId ? [documentId] : [];
        const primaryImageIndex = typeof data.primaryImageIndex === "number" &&
          data.primaryImageIndex >= 0 && data.primaryImageIndex < documentIds.length
          ? data.primaryImageIndex
          : 0;
        const primaryDocumentId = typeof data.primaryImageDocumentId === "string" &&
          documentIds.includes(data.primaryImageDocumentId)
          ? data.primaryImageDocumentId
          : documentIds[primaryImageIndex] ?? documentId;
        return {
          id: String(item.id || `gallery-${index}-${String(item.title || "photo").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`),
          slug: item.slug,
          title: item.title,
          caption: String(data.caption ?? ""),
          category: String(data.category ?? "Association Meetings") as GalleryPhoto["category"],
          image: primaryDocumentId ? apiUrl(`/public/content-media/${encodeURIComponent(primaryDocumentId)}`) : String(data.image ?? "/images/gallery1.png"),
          images: documentIds.map((id) => apiUrl(`/public/content-media/${encodeURIComponent(id)}`)),
          aspect: data.aspect === "portrait" || data.aspect === "square" ? data.aspect : "landscape",
        } satisfies GalleryPhoto;
      });
      if (!photos?.length) return { categories: ["All"], photos: [] };
      const categories = ["All", ...Array.from(new Set(photos.map((photo) => photo.category)))] as Array<"All" | GalleryPhoto["category"]>;
      return { categories, photos };
    } catch (error) {
      reportCmsFailure("gallery", error);
      return { categories: ["All"], photos: [] };
    }
  },

  async getTestimonials(): Promise<TestimonialItem[]> {
    return testimonialsData;
  },

  async getRegulations(): Promise<{
    metadata: typeof regulationsMetadata;
    items: RegulationItem[];
  }> {
    return {
      metadata: regulationsMetadata,
      items: regulationsData,
    };
  },
};
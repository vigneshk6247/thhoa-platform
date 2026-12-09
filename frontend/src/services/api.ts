import {
  achievements,
  associationConfig,
  associationServices,
  associationStats,
  missionValues,
} from "@/data/association";
import { committeeMembers } from "@/data/committee";
import { eventsData } from "@/data/events";
import { galleryCategories, galleryPhotos } from "@/data/gallery";
import {
  membershipComparison,
  membershipFaqs,
  membershipFeeVerificationNotice,
  membershipTiers,
} from "@/data/membership";
import { announcements, mainNavigation } from "@/data/navigation";
import { newsArticles } from "@/data/news";
import { regulationsData, regulationsMetadata } from "@/data/regulations";
import { testimonialsData } from "@/data/testimonials";
import type {
  CommitteeMember,
  EventItem,
  GalleryPhoto,
  NewsArticle,
  RegulationItem,
  TestimonialItem,
} from "@/types";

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

  async getEvents(): Promise<EventItem[]> {
    return eventsData;
  },

  async getNews(): Promise<NewsArticle[]> {
    return newsArticles;
  },

  async getNewsBySlug(slug: string): Promise<NewsArticle | undefined> {
    return newsArticles.find((article) => article.slug === slug);
  },

  async getGallery(): Promise<{
    categories: typeof galleryCategories;
    photos: GalleryPhoto[];
  }> {
    return {
      categories: galleryCategories,
      photos: galleryPhotos,
    };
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

import type { MetadataRoute } from "next";
import { associationConfig } from "@/data/association";
import { tnhoaService } from "@/services/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = associationConfig.siteUrl;
  const newsArticles = await tnhoaService.getNews();
  const staticRoutes = [
    "",
    "/about",
    "/membership",
    "/events",
    "/news",
    "/gallery",
    "/committee",
    "/regulations",
    "/contact",
    "/membership-coming-soon",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/news" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.8,
  }));

  const newsEntries: MetadataRoute.Sitemap = newsArticles.map((article) => ({
    url: `${baseUrl}/news/${article.slug}`,
    lastModified: new Date(article.publishedISO),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticEntries, ...newsEntries];
}

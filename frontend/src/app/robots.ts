import type { MetadataRoute } from "next";
import { associationConfig } from "@/data/association";

export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${associationConfig.siteUrl}/sitemap.xml`,
  };
}

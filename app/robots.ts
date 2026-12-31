import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/catalog";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/courses", "/courses/", "/about", "/signin"],
        disallow: ["/admin", "/api/", "/auth/", "/preparation/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

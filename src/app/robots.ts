import type { MetadataRoute } from "next";
import { rootUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/sites", "/settings", "/api/", "/auth/", "/preview/"] }],
    sitemap: `${rootUrl()}/sitemap.xml`,
  };
}

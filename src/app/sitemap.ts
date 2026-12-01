import type { MetadataRoute } from "next";
import { SAMPLE_SITES } from "@/lib/content/samples";
import { publicSiteUrl, rootUrl } from "@/lib/env";

/** Sitemap for the SiteCraft marketing domain. Each customer site has its own at <slug>.<domain>/sitemap.xml. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${rootUrl()}/`, changeFrequency: "weekly", priority: 1 },
    ...SAMPLE_SITES.map((site) => ({ url: publicSiteUrl(site.slug), changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}

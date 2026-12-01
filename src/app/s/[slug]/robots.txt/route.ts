import { publicSiteUrl } from "@/lib/env";
import { getPublishedSite } from "@/lib/sites/server";

export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  const body = site ? `User-agent: *\nAllow: /\n\nSitemap: ${publicSiteUrl(site.slug, site.customDomain)}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

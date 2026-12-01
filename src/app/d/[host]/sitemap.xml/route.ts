import { availableLanguages } from "@/lib/content/i18n";
import { languageUrl } from "@/lib/sites/metadata";
import { getPublishedSiteByDomain } from "@/lib/sites/server";

export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ host: string }> }) {
  const { host } = await params;
  const site = await getPublishedSiteByDomain(decodeURIComponent(host));
  if (!site) return new Response("Not found", { status: 404 });
  const urls = availableLanguages(site.content)
    .map((code) => `<url><loc>${languageUrl(site, code)}</loc><changefreq>weekly</changefreq></url>`)
    .join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

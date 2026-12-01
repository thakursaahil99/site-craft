import { availableLanguages } from "@/lib/content/i18n";
import { languageUrl } from "@/lib/sites/metadata";
import { getPublishedSite } from "@/lib/sites/server";

export const revalidate = 3600;

/** sitemap.xml for one customer site, listing every language version with hreflang alternates. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) return new Response("Not found", { status: 404 });
  const langs = availableLanguages(site.content);
  const lastmod = site.updatedAt ? `<lastmod>${new Date(site.updatedAt).toISOString()}</lastmod>` : "";
  const alternates = langs.map((code) => `<xhtml:link rel="alternate" hreflang="${code}" href="${languageUrl(site, code)}"/>`).join("");
  const urls = langs.map((code) => `<url><loc>${languageUrl(site, code)}</loc>${lastmod}<changefreq>weekly</changefreq>${alternates}</url>`).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

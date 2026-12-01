import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSiteView, pickLanguage } from "@/components/site/public-page";
import { availableLanguages, primaryLang } from "@/lib/content/i18n";
import { SAMPLE_SITES } from "@/lib/content/samples";
import { siteMetadata } from "@/lib/sites/metadata";
import { getPublishedSite } from "@/lib/sites/server";

/** A translated version of a customer site, e.g. little-daylight.<domain>/hi */
export const revalidate = 3600;

export function generateStaticParams() {
  return SAMPLE_SITES.flatMap((site) =>
    availableLanguages(site.content)
      .filter((lang) => lang !== primaryLang(site.content))
      .map((lang) => ({ slug: site.slug, lang })),
  );
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]/[lang]">): Promise<Metadata> {
  const { slug, lang } = await params;
  const site = await getPublishedSite(slug);
  if (!site) return { title: "Site not found", robots: { index: false } };
  return siteMetadata(site, pickLanguage(site, lang));
}

export default async function TranslatedSitePage({ params }: PageProps<"/s/[slug]/[lang]">) {
  const { slug, lang } = await params;
  const site = await getPublishedSite(slug);
  if (!site) notFound();
  return <PublicSiteView site={site} lang={pickLanguage(site, lang)} />;
}

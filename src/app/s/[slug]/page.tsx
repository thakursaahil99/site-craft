import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSiteView } from "@/components/site/public-page";
import { primaryLang } from "@/lib/content/i18n";
import { SAMPLE_SITES } from "@/lib/content/samples";
import { siteMetadata } from "@/lib/sites/metadata";
import { getPublishedSite } from "@/lib/sites/server";

/** Published pages are cached and refreshed on publish / edit via revalidatePath. */
export const revalidate = 3600;

export function generateStaticParams() {
  return SAMPLE_SITES.map((site) => ({ slug: site.slug }));
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  return site ? siteMetadata(site) : { title: "Site not found", robots: { index: false } };
}

export default async function PublicSitePage({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) notFound();
  return <PublicSiteView site={site} lang={primaryLang(site.content)} />;
}

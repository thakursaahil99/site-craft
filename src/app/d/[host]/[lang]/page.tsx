import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSiteView, pickLanguage } from "@/components/site/public-page";
import { siteMetadata } from "@/lib/sites/metadata";
import { getPublishedSiteByDomain } from "@/lib/sites/server";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/d/[host]/[lang]">): Promise<Metadata> {
  const { host, lang } = await params;
  const site = await getPublishedSiteByDomain(decodeURIComponent(host));
  if (!site) return { title: "Site not found", robots: { index: false } };
  return siteMetadata(site, pickLanguage(site, lang));
}

export default async function TranslatedDomainPage({ params }: PageProps<"/d/[host]/[lang]">) {
  const { host, lang } = await params;
  const site = await getPublishedSiteByDomain(decodeURIComponent(host));
  if (!site) notFound();
  return <PublicSiteView site={site} lang={pickLanguage(site, lang)} />;
}

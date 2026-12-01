import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSiteView } from "@/components/site/public-page";
import { primaryLang } from "@/lib/content/i18n";
import { siteMetadata } from "@/lib/sites/metadata";
import { getPublishedSiteByDomain } from "@/lib/sites/server";

/** Customer sites on their own domain (the proxy rewrites unknown hostnames here). */
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/d/[host]">): Promise<Metadata> {
  const { host } = await params;
  const site = await getPublishedSiteByDomain(decodeURIComponent(host));
  return site ? siteMetadata(site) : { title: "Site not found", robots: { index: false } };
}

export default async function CustomDomainPage({ params }: PageProps<"/d/[host]">) {
  const { host } = await params;
  const site = await getPublishedSiteByDomain(decodeURIComponent(host));
  if (!site) notFound();
  return <PublicSiteView site={site} lang={primaryLang(site.content)} />;
}

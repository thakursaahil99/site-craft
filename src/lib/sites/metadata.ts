import type { Metadata } from "next";
import { availableLanguages, primaryLang, resolveLanguage } from "@/lib/content/i18n";
import { publicSiteUrl } from "@/lib/env";
import type { LangCode } from "@/lib/i18n/languages";
import type { PublicSite } from "./server";

/** Address of one language version: the main language lives at "/", others at "/<code>". */
export function languageUrl(site: Pick<PublicSite, "slug" | "customDomain" | "content">, lang: LangCode) {
  const base = publicSiteUrl(site.slug, site.customDomain);
  return lang === primaryLang(site.content) ? `${base}/` : `${base}/${lang}`;
}

/** SEO + Open Graph tags for a customer site, in the language being viewed. */
export function siteMetadata(site: PublicSite, lang: LangCode = primaryLang(site.content)): Metadata {
  const view = resolveLanguage(site.content, lang);
  const { business, meta } = view;
  const url = languageUrl(site, lang);
  const title = meta?.title ?? (business.tagline ? `${business.name} — ${business.tagline}` : business.name);
  const description = meta?.description ?? business.tagline ?? `${business.name}${business.address ? ` · ${business.address}` : ""}`;
  const all = availableLanguages(site.content);
  return {
    metadataBase: new URL(publicSiteUrl(site.slug, site.customDomain)),
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: Object.fromEntries(all.map((code) => [code, languageUrl(site, code)])) },
    applicationName: business.name,
    openGraph: { title, description, url, siteName: business.name, type: "website", locale: `${lang}_IN`, alternateLocale: all.filter((code) => code !== lang).map((code) => `${code}_IN`) },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
    appleWebApp: null,
    manifest: null,
  };
}

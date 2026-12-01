import { notFound } from "next/navigation";
import { availableLanguages, resolveLanguage } from "@/lib/content/i18n";
import { isLangCode, LANGUAGES, type LangCode } from "@/lib/i18n/languages";
import { languageUrl } from "@/lib/sites/metadata";
import type { PublicSite } from "@/lib/sites/server";
import { SiteRenderer } from "./site-renderer";

/** Validates the language in the URL for this site; 404 when the site has no such version. */
export function pickLanguage(site: PublicSite, requested: string): LangCode {
  if (!isLangCode(requested) || !availableLanguages(site.content).includes(requested)) notFound();
  return requested;
}

/** One customer site in one language, with a language switcher when it has several. */
export function PublicSiteView({ site, lang }: { site: PublicSite; lang: LangCode }) {
  const languages = availableLanguages(site.content).map((code) => ({ code, native: LANGUAGES[code].native, href: languageUrl(site, code) }));
  return <SiteRenderer content={resolveLanguage(site.content, lang)} templateId={site.templateId} languages={languages} />;
}

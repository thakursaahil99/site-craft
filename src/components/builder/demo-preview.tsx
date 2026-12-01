"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SiteRenderer } from "@/components/site/site-renderer";
import { availableLanguages, primaryLang, resolveLanguage } from "@/lib/content/i18n";
import { isLangCode, LANGUAGES } from "@/lib/i18n/languages";
import { useUiText } from "@/lib/i18n/use-ui-text";
import { sitesApi } from "@/lib/sites/client";
import type { SiteRecord } from "@/lib/sites/types";

export function DemoPreview({ id }: { id: string }) {
  const { t } = useUiText();
  const [site, setSite] = useState<SiteRecord | null | undefined>(undefined);
  const requested = useSearchParams().get("lang");

  useEffect(() => {
    let active = true;
    sitesApi.get(id).then(
      (loaded) => active && setSite(loaded),
      () => active && setSite(null),
    );
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (site) document.title = site.content.meta?.title ?? site.content.business.name;
  }, [site]);

  if (site === undefined) return <div className="skeleton min-h-dvh" />;
  if (!site) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <p className="text-ink-3">{t("demo.only")}</p>
      </main>
    );
  }
  const all = availableLanguages(site.content);
  const lang = isLangCode(requested) && all.includes(requested) ? requested : primaryLang(site.content);
  const languages = all.map((code) => ({ code, native: LANGUAGES[code].native, href: `/preview/${id}?lang=${code}` }));
  return <SiteRenderer content={resolveLanguage(site.content, lang)} templateId={site.templateId} languages={languages} />;
}

"use client";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, ExternalLink, Languages, Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { useI18n, useSession } from "@/components/providers";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { isTranslationStale, primaryLang, removeTranslation } from "@/lib/content/i18n";
import { LANG_CODES, LANGUAGES, type LangCode } from "@/lib/i18n/languages";
import { languageUrl } from "@/lib/sites/metadata";
import { sitesApi } from "@/lib/sites/client";
import type { SiteRecord } from "@/lib/sites/types";
import { SelectField } from "./fields";
import type { DocApi } from "./use-site-doc";

/** Main language + AI translations. Visitors get a language switcher once a translation exists. */
export function LanguagesTab({ doc, site, onSite, flush, edit }: { doc: DocApi; site: SiteRecord; onSite: (site: SiteRecord) => void; flush: () => Promise<void>; edit: (change: (c: SiteRecord["content"]) => SiteRecord["content"], note?: string) => void }) {
  const { t } = useI18n();
  const { mode } = useSession();
  const toast = useToast();
  const [working, setWorking] = useState<LangCode | null>(null);
  const content = doc.content;
  const main = primaryLang(content);
  const translated = LANG_CODES.filter((code) => code !== main && content.translations?.[code]?.content);
  const available = LANG_CODES.filter((code) => code !== main && !translated.includes(code));

  async function translate(lang: LangCode) {
    setWorking(lang);
    try {
      await flush(); // make sure the latest edits are what gets translated
      onSite(await sitesApi.translate(site.id, lang));
      toast.show(`${LANGUAGES[lang].native} ✓`, { tone: "success" });
    } catch (error) {
      toast.show(error instanceof Error ? error.message : t("g.error"), { tone: "error", duration: 5000 });
    } finally {
      setWorking(null);
    }
  }

  function viewHref(lang: LangCode) {
    return mode === "demo" ? `/preview/${site.id}?lang=${lang}` : languageUrl({ slug: site.slug, customDomain: site.customDomain, content }, lang);
  }

  return (
    <div className="space-y-4">
      <section className="rounded-[1.4rem] bg-white p-4 shadow-soft ring-1 ring-line">
        <SelectField
          label={t("cms.mainLang")}
          value={main}
          options={LANG_CODES.map((code) => ({ value: code, label: `${LANGUAGES[code].native} — ${LANGUAGES[code].name}` }))}
          onChange={(value) => doc.patch({ meta: { lang: value } }, "Changed the main language")}
        />
        <p className="mt-2 text-sm text-ink-3">{t("c.g.mainNote")}</p>
      </section>

      <section className="rounded-[1.4rem] bg-white p-4 shadow-soft ring-1 ring-line">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Languages className="size-5 text-brand" /> {t("cms.languages")}
        </h2>
        <p className="mt-1 text-sm text-ink-3">{t("cms.langHint")}</p>

        <ul className="mt-4 space-y-2.5">
          <AnimatePresence initial={false}>
            {translated.map((lang) => {
              const stale = isTranslationStale(content, lang);
              const at = content.translations?.[lang]?.at;
              const busy = working === lang;
              return (
                <motion.li key={lang} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="rounded-2xl bg-paper-2/70 p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-lg font-bold shadow-soft" lang={lang}>
                      {LANGUAGES[lang].native.slice(0, 2)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold" lang={lang}>
                        {LANGUAGES[lang].native} <span className="text-sm font-medium text-ink-3">{LANGUAGES[lang].name}</span>
                      </p>
                      <p className={cn("flex items-center gap-1 text-xs", stale ? "font-semibold text-amber-600" : "text-success")}>
                        {stale ? <AlertTriangle className="size-3.5" /> : <Check className="size-3.5" />}
                        {stale ? t("cms.stale") : `${t("cms.translated")}${at ? ` · ${new Date(at).toLocaleDateString()}` : ""}`}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={viewHref(lang)} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-bold shadow-soft">
                      <ExternalLink className="size-4" /> {t("cms.viewIn")}
                    </a>
                    <button onClick={() => void translate(lang)} disabled={working !== null} className={cn("inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-bold disabled:opacity-50", stale ? "bg-amber text-ink" : "bg-brand-50 text-brand")}>
                      {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} {busy ? t("cms.translating") : t("cms.retranslate")}
                    </button>
                    <button onClick={() => edit((c) => removeTranslation(c, lang), `Removed ${LANGUAGES[lang].name}`)} disabled={working !== null} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-danger hover:bg-danger/10 disabled:opacity-50">
                      <Trash2 className="size-4" /> {t("cms.remove")}
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        <h3 className="mt-5 mb-2.5 text-sm font-bold tracking-wide text-ink-2 uppercase">{t("cms.addLang")}</h3>
        <div className="grid grid-cols-2 gap-2">
          {available.map((lang, i) => {
            const busy = working === lang;
            return (
              <motion.button
                key={lang}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025 }}
                whileTap={{ scale: 0.95 }}
                disabled={working !== null}
                onClick={() => void translate(lang)}
                className={cn("flex h-14 items-center justify-between gap-2 rounded-2xl bg-white px-3.5 text-left ring-1 ring-line transition hover:ring-brand disabled:opacity-50", busy && "ring-2 ring-brand")}
              >
                <span className="min-w-0">
                  <span className="block truncate font-bold" lang={lang}>
                    {LANGUAGES[lang].native}
                  </span>
                  <span className="block text-xs text-ink-3">{LANGUAGES[lang].name}</span>
                </span>
                {busy ? <Loader2 className="size-4.5 shrink-0 animate-spin text-brand" /> : <Sparkles className="size-4.5 shrink-0 text-amber-600" />}
              </motion.button>
            );
          })}
        </div>
        <AnimatePresence>
          {working && (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 overflow-hidden rounded-xl bg-brand-50 px-3.5 py-3 text-sm font-medium text-brand" role="status">
              {t("cms.translating")} {LANGUAGES[working].native} — {t("c.g.wait")}
            </motion.p>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

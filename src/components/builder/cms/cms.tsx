"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowLeft, Briefcase, Check, CloudUpload, Eye, Images, Languages, LayoutList, Loader2, Search, Undo2 } from "lucide-react";
import { useI18n } from "@/components/providers";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { StringKey } from "@/lib/i18n/strings";
import { BusinessTab, SeoTab } from "./info-tabs";
import { LanguagesTab } from "./languages-tab";
import { MediaTab } from "./media-tab";
import { SectionsTab } from "./sections-tab";
import { useSiteDoc } from "./use-site-doc";

const TABS = [
  { id: "sections", icon: LayoutList, label: "cms.sections" },
  { id: "business", icon: Briefcase, label: "cms.business" },
  { id: "media", icon: Images, label: "cms.media" },
  { id: "seo", icon: Search, label: "cms.seo" },
  { id: "languages", icon: Languages, label: "cms.languages" },
] as const satisfies ReadonlyArray<{ id: string; icon: typeof Search; label: StringKey }>;
type TabId = (typeof TABS)[number]["id"];

/** The content manager: forms for every part of the site, with autosave and undo. */
export function Cms({ id }: { id: string }) {
  const { t } = useI18n();
  const { site, doc, error, save, undo, replace, edit, flush } = useSiteDoc(id);
  const [tab, setTab] = useState<TabId>("sections");

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <AlertTriangle className="mx-auto size-10 text-danger" />
          <p className="mt-4 font-display text-xl font-bold">{error}</p>
          <ButtonLink href="/sites" variant="outline" className="mt-6">
            <ArrowLeft className="size-4" /> {t("sites.title")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (!site || !doc) {
    return (
      <div className="min-h-dvh">
        <div className="flex h-16 items-center gap-3 border-b border-line px-4">
          <div className="skeleton size-10 rounded-full" />
          <div className="skeleton h-5 w-40 rounded-lg" />
        </div>
        <div className="mx-auto max-w-2xl space-y-3 p-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-16 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-paper-2/60 pb-24">
      <div className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-3">
          <Link href={`/sites/${id}`} onClick={() => void flush()} className="grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-soft ring-1 ring-line transition active:scale-95" aria-label={t("common.back")}>
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold">{t("cms.title")}</p>
            <AnimatePresence mode="wait">
              <motion.p key={save} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-1 truncate text-xs text-ink-3">
                {save === "saving" ? (
                  <>
                    <Loader2 className="size-3 animate-spin" /> {t("editor.saving")}
                  </>
                ) : save === "saved" ? (
                  <>
                    <Check className="size-3 text-success" /> {t("editor.saved")}
                  </>
                ) : save === "error" ? (
                  <>
                    <CloudUpload className="size-3 text-danger" /> {t("g.notSaved")}
                  </>
                ) : (
                  site.content.business.name
                )}
              </motion.p>
            </AnimatePresence>
          </div>
          <button onClick={() => void undo()} disabled={!site.canUndo} className="grid size-10 place-items-center rounded-full text-ink-2 transition hover:bg-white disabled:opacity-30" aria-label={t("editor.undo")}>
            <Undo2 className="size-5" />
          </button>
          <ButtonLink href={`/sites/${id}`} size="sm" variant="amber" className="shadow-none">
            <Eye className="size-4" /> {t("editor.preview")}
          </ButtonLink>
        </div>

        <div className="no-scrollbar mx-auto flex max-w-2xl gap-1 overflow-x-auto px-3 pb-2.5" role="tablist">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button key={item.id} role="tab" aria-selected={active} onClick={() => setTab(item.id)} className={cn("relative flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors", active ? "text-white" : "text-ink-2 hover:bg-white")}>
                {active && <motion.span layoutId="cms-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <item.icon className="relative size-4" />
                <span className="relative">{t(item.label)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-3 pt-4">
        <p className="mb-3 px-1 text-xs text-ink-3">{t("cms.hint")}</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            {tab === "sections" && <SectionsTab doc={doc} />}
            {tab === "business" && <BusinessTab doc={doc} />}
            {tab === "media" && <MediaTab doc={doc} siteId={site.id} />}
            {tab === "seo" && <SeoTab doc={doc} site={site} />}
            {tab === "languages" && <LanguagesTab doc={doc} site={site} onSite={replace} flush={flush} edit={edit} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

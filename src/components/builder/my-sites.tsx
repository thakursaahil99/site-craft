"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Globe, LayoutList, Mic, PencilLine, RotateCw, Settings, Sparkles, Trash2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { useI18n } from "@/components/providers";
import { Button, ButtonLink } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { LANGUAGES, type LangCode } from "@/lib/i18n/languages";
import { sitesApi } from "@/lib/sites/client";
import { draftHasContent, loadDraft } from "@/lib/sites/draft";
import type { SiteRecord } from "@/lib/sites/types";
import { SiteThumb } from "./site-thumb";

function timeAgo(iso: string, lang: LangCode) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(LANGUAGES[lang].speech, { numeric: "auto" });
  if (diff < 60) return rtf.format(0, "second");
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  return rtf.format(-Math.round(diff / 86400), "day");
}

export function MySites() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [sites, setSites] = useState<SiteRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSites(await sitesApi.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : t("sites.error"));
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    sitesApi.list().then(
      (list) => active && setSites(list),
      (err: unknown) => active && setError(err instanceof Error ? err.message : "error"),
    );
    void loadDraft().then((draft) => active && setHasDraft(draftHasContent(draft)));
    return () => {
      active = false;
    };
  }, []);

  async function remove(site: SiteRecord) {
    if (confirming !== site.id) {
      setConfirming(site.id);
      window.setTimeout(() => setConfirming((current) => (current === site.id ? null : current)), 3000);
      return;
    }
    setSites((current) => current?.filter((item) => item.id !== site.id) ?? null);
    try {
      await sitesApi.remove(site.id);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t("g.error"), { tone: "error" });
      void load();
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16">
      <div className="flex h-16 items-center justify-between">
        <Link href="/" aria-label={t("g.home")}>
          <Logo />
        </Link>
        <Link href="/settings" className="grid size-10 place-items-center rounded-full bg-white shadow-soft ring-1 ring-line" aria-label={t("common.settings")}>
          <Settings className="size-5" />
        </Link>
      </div>

      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 font-display text-[2.2rem] font-extrabold tracking-tight">
        {t("sites.title")}
      </motion.h1>

      {/* New site CTA */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Link href="/sites/new" className="group relative mt-5 flex items-center gap-4 overflow-hidden rounded-[1.75rem] bg-brand p-5 text-white shadow-glow transition active:scale-[0.98]">
          <span aria-hidden="true" className="absolute -top-10 -right-10 size-40 animate-blob bg-amber/50 blur-2xl" />
          <span aria-hidden="true" className="absolute -bottom-16 left-10 size-40 animate-blob bg-[#8b5cf6]/50 blur-2xl [animation-delay:-5s]" />
          <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
            <Mic className="size-6" />
            <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-amber text-ink">
              <Sparkles className="size-3" />
            </span>
          </span>
          <span className="relative flex-1">
            <span className="block font-display text-xl font-bold">{t("sites.new")}</span>
            <span className="block text-sm text-white/75">{t("sites.newSub")}</span>
          </span>
          <ArrowRight className="relative size-6 transition-transform group-hover:translate-x-1" />
        </Link>
      </motion.div>

      <AnimatePresence>
        {hasDraft && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Link href="/sites/new" className="mt-3 flex items-center gap-3 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-semibold text-ink-2 ring-1 ring-amber/40">
              <PencilLine className="size-4.5 text-amber-600" />
              <span className="flex-1">{t("sites.continueDraft")}</span>
              <ArrowRight className="size-4" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4">
        <InstallPrompt compact />
      </div>

      {/* List */}
      <div className="mt-8">
        {error ? (
          <div className="rounded-3xl bg-white p-6 text-center ring-1 ring-line">
            <AlertTriangle className="mx-auto size-8 text-danger" />
            <p className="mt-3 font-semibold">{t("sites.error")}</p>
            <p className="mt-1 text-sm text-ink-3">{error}</p>
            <Button variant="outline" className="mt-4" onClick={load}>
              <RotateCw className="size-4" /> {t("common.retry")}
            </Button>
          </div>
        ) : !sites ? (
          <div className="grid gap-4">
            {[0, 1].map((i) => (
              <div key={i} className="overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-line">
                <div className="skeleton h-40" />
                <div className="space-y-2 p-4">
                  <div className="skeleton h-5 w-1/2 rounded-lg" />
                  <div className="skeleton h-4 w-1/3 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : sites.length === 0 ? (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[1.75rem] border-2 border-dashed border-line px-6 py-12 text-center">
            <div className="relative mx-auto size-24">
              <motion.div animate={{ rotate: [0, 6, -6, 0] }} transition={{ duration: 5, repeat: Infinity }} className="absolute inset-0 grid place-items-center rounded-[1.6rem] bg-white shadow-card ring-1 ring-line">
                <Globe className="size-10 text-brand" />
              </motion.div>
              <span className="absolute -top-2 -right-2 animate-twinkle text-2xl text-amber">✦</span>
            </div>
            <h2 className="mt-6 font-display text-xl font-bold">{t("sites.emptyTitle")}</h2>
            <p className="mx-auto mt-2 max-w-xs text-ink-3">{t("sites.emptyBody")}</p>
            <ButtonLink href="/sites/new" size="lg" className="mt-6">
              <Mic className="size-5" /> {t("sites.new")}
            </ButtonLink>
          </motion.div>
        ) : (
          <motion.ul className="grid gap-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07 } } }}>
            <AnimatePresence>
              {sites.map((site) => (
                <motion.li
                  key={site.id}
                  layout
                  variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  className="group relative overflow-hidden rounded-[1.75rem] bg-white shadow-soft ring-1 ring-line"
                >
                  <Link href={`/sites/${site.id}`} className="absolute inset-0 z-10" aria-label={`Edit ${site.content.business.name}`} />
                  <div>
                    <div className="relative h-44 overflow-hidden bg-paper-2">
                      <div className="h-full transition-transform duration-700 group-hover:scale-[1.03]">
                        <SiteThumb content={site.content} templateId={site.templateId} />
                      </div>
                      <span className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${site.status === "published" ? "bg-success text-white" : "bg-white/90 text-ink-2 ring-1 ring-line"}`}>
                        {site.status === "published" && <span className="size-1.5 animate-pulse rounded-full bg-white" />}
                        {site.status === "published" ? t("sites.live") : t("sites.draft")}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 p-4 pr-28">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl font-display font-extrabold text-white" style={{ background: site.content.theme?.primary ?? "#3B2FDB" }}>
                        {site.content.business.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{site.content.business.name}</span>
                        <span className="block text-xs text-ink-3">
                          {t("sites.edited")} {timeAgo(site.updatedAt, lang)}
                          {site.status === "published" && ` · ${site.slug}`}
                        </span>
                      </span>
                    </div>
                  </div>
                  <Link href={`/sites/${site.id}/content`} className="absolute right-14 bottom-4 z-20 inline-flex h-9 items-center gap-1.5 rounded-full bg-paper-2 px-3 text-xs font-bold text-ink-2 transition hover:text-brand" aria-label={`${t("cms.openCms")}: ${site.content.business.name}`}>
                    <LayoutList className="size-4" />
                  </Link>
                  <button
                    onClick={() => remove(site)}
                    className={`absolute right-3 bottom-4 z-20 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${confirming === site.id ? "bg-danger text-white" : "bg-paper-2 text-ink-3 hover:text-danger"}`}
                    aria-label={`${t("sites.delete")} ${site.content.business.name}`}
                  >
                    <Trash2 className="size-4" />
                    {confirming === site.id && t("sites.deleteConfirm")}
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>
    </div>
  );
}

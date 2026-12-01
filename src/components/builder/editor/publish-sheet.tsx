"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Check, ChevronDown, Copy, Download, ExternalLink, Globe, Loader2, MessageCircle, PartyPopper, Rocket, X } from "lucide-react";
import { useI18n, useSession } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { resolvedTheme } from "@/lib/content/schema";
import { suggestSlug } from "@/lib/content/slug";
import { publicSiteUrl, SITE_DOMAIN } from "@/lib/env";
import { sitesApi } from "@/lib/sites/client";
import type { SiteRecord } from "@/lib/sites/types";
import { Confetti } from "../generating";
import { makeQrPoster, qrDataUrl } from "./qr";

type SlugState = { state: "idle" | "checking" | "ok" | "bad"; message?: string };

export function PublishSheet({ open, onClose, site, onPublished }: { open: boolean; onClose: () => void; site: SiteRecord; onPublished: (site: SiteRecord) => void }) {
  const { t } = useI18n();
  const { mode } = useSession();
  const toast = useToast();
  const initialSlug = site.status === "published" ? site.slug : suggestSlug(site.content.business.name);
  const [slug, setSlug] = useState(initialSlug);
  const [domain, setDomain] = useState(site.customDomain ?? "");
  const [showDomain, setShowDomain] = useState(Boolean(site.customDomain));
  const [check, setCheck] = useState<SlugState>({ state: "idle" });
  const [busy, setBusy] = useState(false);
  const [liveUrl, setLiveUrl] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Live availability check while typing.
  useEffect(() => {
    if (!open || !slug) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCheck({ state: "checking" });
      try {
        const result = await sitesApi.checkSlug(site.id, slug);
        if (!cancelled) setCheck(result.available ? { state: "ok" } : { state: "bad", message: result.message });
      } catch {
        if (!cancelled) setCheck({ state: "idle" });
      }
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slug, open, site.id]);

  useEffect(() => {
    if (!liveUrl) return;
    void qrDataUrl(liveUrl).then(setQr);
  }, [liveUrl]);

  async function publish() {
    setBusy(true);
    try {
      const result = await sitesApi.publish(site.id, slug, showDomain ? domain : undefined);
      onPublished(result.site);
      setLiveUrl(result.url);
      navigator.vibrate?.([30, 50, 30]);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : t("g.error"), { tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function downloadQr() {
    if (!liveUrl) return;
    const poster = await makeQrPoster({ url: liveUrl, name: site.content.business.name, primary: resolvedTheme(site.content).primary });
    const link = document.createElement("a");
    link.href = poster;
    link.download = `${slug}-qr.png`;
    link.click();
  }

  async function copy() {
    if (!liveUrl) return;
    await navigator.clipboard.writeText(liveUrl).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function unpublish() {
    setBusy(true);
    try {
      onPublished(await sitesApi.unpublish(site.id));
      setLiveUrl(null);
      toast.show(t("g.siteOffline"), { tone: "info" });
    } finally {
      setBusy(false);
    }
  }

  const whatsapp = liveUrl ? `https://wa.me/?text=${encodeURIComponent(`${t("publish.shareText")}: ${site.content.business.name} ✨\n${liveUrl}`)}` : "#";
  const previewHost = mode === "demo" ? "" : `${slug || "your-name"}.${SITE_DOMAIN}`;

  return (
    <Sheet open={open} onClose={onClose} title={liveUrl ? undefined : site.status === "published" ? t("publish.update") : t("publish.title")}>
      <AnimatePresence mode="wait">
        {liveUrl ? (
          <motion.div key="live" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="pb-2 text-center">
            <Confetti count={36} />
            <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }} className="mx-auto mt-2 grid size-16 place-items-center rounded-full bg-success text-white shadow-[0_16px_40px_-14px_rgb(22_163_106/0.7)]">
              <PartyPopper className="size-8" />
            </motion.span>
            <h2 className="mt-4 font-display text-2xl font-extrabold">{t("publish.live")}</h2>
            <p className="text-ink-3">{t("publish.liveSub")}</p>

            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-paper-2 p-2 pl-4">
              <Globe className="size-4.5 shrink-0 text-brand" />
              <span className="min-w-0 flex-1 truncate text-left text-sm font-semibold">{liveUrl.replace(/^https?:\/\//, "")}</span>
              <button onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold shadow-soft">
                {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
                {copied ? t("common.copied") : t("common.copy")}
              </button>
            </div>

            <div className="mt-4 grid gap-2.5">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#1fa855] font-bold text-white shadow-[0_14px_30px_-14px_rgb(31_168_85/0.8)]">
                <MessageCircle className="size-5" /> {t("publish.whatsapp")}
              </a>
              <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white font-semibold ring-1 ring-line">
                <ExternalLink className="size-4.5" /> {t("publish.open")}
              </a>
            </div>

            <div className="mt-5 flex items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 ring-line">
              {qr ? (
                <motion.img initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} src={qr} alt={`QR code for ${liveUrl}`} className="size-28 shrink-0 rounded-xl" />
              ) : (
                <div className="skeleton size-28 shrink-0 rounded-xl" />
              )}
              <div>
                <p className="font-bold">{t("publish.qr")}</p>
                <p className="mt-0.5 text-sm text-ink-3">{t("publish.qrHint")}</p>
                <Button size="sm" variant="dark" className="mt-3" onClick={downloadQr}>
                  <Download className="size-4" /> PNG
                </Button>
              </div>
            </div>
            {mode === "demo" && <p className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-left text-xs font-medium text-ink-2">{t("publish.demoNote")}</p>}
            <button onClick={unpublish} disabled={busy} className="mt-5 text-sm font-semibold text-ink-3 underline underline-offset-4">
              {t("publish.unpublish")}
            </button>
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0 }}>
            <p className="-mt-1 mb-5 text-ink-2">{t("publish.sub")}</p>
            <label className="block text-sm font-bold" htmlFor="slug">
              {t("publish.address")}
            </label>
            <div className={cn("mt-2 flex h-14 items-center overflow-hidden rounded-2xl bg-white ring-1 transition", check.state === "bad" ? "ring-2 ring-danger" : check.state === "ok" ? "ring-2 ring-success" : "ring-line focus-within:ring-2 focus-within:ring-brand")}>
              <span className="pl-4 text-ink-3">https://</span>
              <input
                id="slug"
                value={slug}
                onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-").slice(0, 40))}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-full min-w-0 flex-1 bg-transparent px-0.5 text-base font-bold outline-none"
              />
              <span className="pr-3 text-sm whitespace-nowrap text-ink-3">{mode === "demo" ? "" : `.${SITE_DOMAIN}`}</span>
              <span className="pr-3">
                {check.state === "checking" ? <Loader2 className="size-5 animate-spin text-ink-3" /> : check.state === "ok" ? <Check className="size-5 text-success" /> : check.state === "bad" ? <X className="size-5 text-danger" /> : null}
              </span>
            </div>
            <p className={cn("mt-2 min-h-5 text-sm", check.state === "bad" ? "text-danger" : "text-success")}>{check.state === "bad" ? check.message : check.state === "ok" ? `${t("publish.available")} ${previewHost}` : ""}</p>

            {mode === "cloud" && (
              <div className="mt-3">
                <button onClick={() => setShowDomain(!showDomain)} className="flex w-full items-center justify-between rounded-2xl bg-paper-2 px-4 py-3 text-sm font-semibold" aria-expanded={showDomain}>
                  {t("publish.customDomain")}
                  <motion.span animate={{ rotate: showDomain ? 180 : 0 }}>
                    <ChevronDown className="size-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {showDomain && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="mycafe.in" autoCapitalize="none" className="mt-2 h-12 w-full rounded-2xl bg-white px-4 ring-1 ring-line outline-none focus:ring-2 focus:ring-brand" />
                      <p className="mt-1.5 text-xs text-ink-3">{t("publish.customDomainHint")}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {mode === "demo" && <p className="mt-3 rounded-2xl bg-amber-100 px-4 py-3 text-xs font-medium text-ink-2">{t("publish.demoNote")}</p>}

            <Button size="xl" variant="amber" className="mt-6 w-full" onClick={publish} loading={busy} disabled={check.state === "bad" || check.state === "checking" || !slug}>
              <Rocket className="size-5" /> {site.status === "published" ? t("publish.update") : t("publish.go")}
            </Button>
            {site.status === "published" && (
              <a href={mode === "demo" ? `/preview/${site.id}` : publicSiteUrl(site.slug, site.customDomain)} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-brand">
                <ExternalLink className="size-4" /> {t("publish.open")}
              </a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}

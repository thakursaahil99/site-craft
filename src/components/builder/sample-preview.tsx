"use client";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/components/providers";
import { SiteRenderer } from "@/components/site/site-renderer";
import type { BusinessType } from "@/lib/content/schema";
import { SAMPLE_SITES } from "@/lib/content/samples";
import { templateFor } from "@/lib/content/templates";

/**
 * Wizard side panel (tablet landscape & desktop): a real sample site, rendered by the same
 * SiteRenderer as customer sites, inside a phone frame. Follows the business type being picked.
 */
export function SamplePreview({ type }: { type: BusinessType | null }) {
  const { t } = useI18n();
  const templateId = templateFor(type ?? "cafe");
  const sample = SAMPLE_SITES.find((site) => site.templateId === templateId) ?? SAMPLE_SITES[0];

  return (
    <div className="sticky top-24">
      <p className="mb-4 flex items-center justify-center gap-2 text-sm font-semibold text-ink-3">
        <Sparkles className="size-4 text-amber" />
        {t("wizard.previewNote")}
      </p>
      {/* `transform` makes the frame the containing block, so the site's fixed contact dock stays inside the phone. */}
      <div className="relative mx-auto w-[340px] transform-gpu rounded-[2.6rem] bg-ink p-2.5 shadow-[0_40px_80px_-30px_rgb(20_18_31/0.55),inset_0_0_0_2px_rgb(255_255_255/0.08)]">
        <div className="absolute top-3.5 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" aria-hidden="true" />
        {/* Scrolls with the wheel/touch; the site inside is inert, so its links and buttons can't be used. */}
        <div className="no-scrollbar relative h-[min(640px,calc(100dvh-12rem))] overflow-y-auto overscroll-contain rounded-[2rem] bg-white" aria-hidden="true">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={sample.slug} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.3 }}>
              <div inert>
                <SiteRenderer content={sample.content} templateId={sample.templateId} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { useI18n } from "@/components/providers";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { NAMED_COLORS } from "@/lib/content/colors";
import { resolvedTheme, type SiteContent, type SiteTheme } from "@/lib/content/schema";

const FONT_SAMPLES = [
  { value: "sans", label: "Modern", family: "var(--font-bricolage)" },
  { value: "serif", label: "Classic", family: "var(--font-fraunces)" },
  { value: "rounded", label: "Friendly", family: "var(--font-nunito)" },
] as const;

const STYLE_SAMPLES = [
  { value: "minimal", label: "Minimal", hint: "Clean & calm" },
  { value: "warm", label: "Warm", hint: "Cosy & soft" },
  { value: "bold", label: "Bold", hint: "Loud & proud" },
] as const;

/** Quick design controls. Every tap updates the live preview immediately. */
export function DesignSheet({ open, onClose, content, onChange }: { open: boolean; onClose: () => void; content: SiteContent; onChange: (theme: Partial<SiteTheme>) => void }) {
  const { t } = useI18n();
  const theme = resolvedTheme(content);
  const palettes = NAMED_COLORS.filter((entry, index, all) => all.findIndex((other) => other.primary === entry.primary) === index);

  return (
    <Sheet open={open} onClose={onClose} title={t("editor.design")}>
      <section>
        <h3 className="mb-3 text-sm font-bold tracking-wide text-ink-3 uppercase">{t("editor.colours")}</h3>
        <div className="grid grid-cols-6 gap-3">
          {palettes.map((palette) => {
            const active = theme.primary.toLowerCase() === palette.primary;
            return (
              <motion.button
                key={palette.primary}
                whileTap={{ scale: 0.85 }}
                onClick={() => onChange({ primary: palette.primary, accent: palette.accent })}
                className={cn("relative aspect-square rounded-2xl ring-offset-2 transition", active && "ring-2 ring-ink")}
                style={{ background: `linear-gradient(135deg, ${palette.primary} 55%, ${palette.accent} 55%)` }}
                aria-label={palette.words[0]}
                aria-pressed={active}
              >
                {active && (
                  <motion.span layoutId="palette-check" className="absolute inset-0 grid place-items-center text-white">
                    <Check className="size-5 drop-shadow" strokeWidth={3} />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
        <label className="mt-3 flex items-center gap-3 rounded-2xl bg-paper-2 px-3 py-2 text-sm font-semibold">
          <input type="color" value={theme.primary} onChange={(event) => onChange({ primary: event.target.value })} className="size-9 cursor-pointer rounded-lg border-0 bg-transparent" />
          Custom colour
          <span className="ml-auto font-mono text-xs text-ink-3">{theme.primary}</span>
        </label>
      </section>

      <section className="mt-6">
        <h3 className="mb-3 text-sm font-bold tracking-wide text-ink-3 uppercase">{t("editor.font")}</h3>
        <div className="grid grid-cols-3 gap-2.5">
          {FONT_SAMPLES.map((font) => (
            <motion.button
              key={font.value}
              whileTap={{ scale: 0.95 }}
              onClick={() => onChange({ font: font.value })}
              className={cn("rounded-2xl bg-white p-3 text-center ring-1 ring-line transition", theme.font === font.value && "ring-2 ring-brand bg-brand-50")}
              aria-pressed={theme.font === font.value}
            >
              <span className="block text-3xl font-bold" style={{ fontFamily: font.family }}>
                Aa
              </span>
              <span className="mt-1 block text-xs font-semibold text-ink-2">{font.label}</span>
            </motion.button>
          ))}
        </div>
      </section>

      <section className="mt-6 mb-2">
        <h3 className="mb-3 text-sm font-bold tracking-wide text-ink-3 uppercase">{t("editor.style")}</h3>
        <div className="grid grid-cols-3 gap-2.5">
          {STYLE_SAMPLES.map((style) => (
            <motion.button
              key={style.value}
              whileTap={{ scale: 0.95 }}
              onClick={() => onChange({ style: style.value })}
              className={cn("rounded-2xl bg-white p-3 text-left ring-1 ring-line transition", theme.style === style.value && "ring-2 ring-brand bg-brand-50")}
              aria-pressed={theme.style === style.value}
            >
              <span className={cn("mb-2 block h-8 w-full", style.value === "minimal" ? "rounded-md border-2 border-ink/15" : style.value === "warm" ? "rounded-2xl bg-amber-100" : "rounded-sm bg-ink")} />
              <span className="block text-sm font-bold">{style.label}</span>
              <span className="block text-[0.7rem] text-ink-3">{style.hint}</span>
            </motion.button>
          ))}
        </div>
      </section>
    </Sheet>
  );
}

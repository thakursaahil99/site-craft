"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { LANG_CODES, LANGUAGES } from "@/lib/i18n/languages";
import { useI18n } from "./providers";

/** App-language picker: all 10 supported languages, shown in their own script. Persists in a cookie. */
export function LangToggle({ className, align = "right" }: { className?: string; align?: "left" | "right" }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={cn("relative", className)}>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("settings.language")}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white pr-2.5 pl-3 text-sm font-bold shadow-soft ring-1 ring-line"
      >
        <Languages className="size-4 text-brand" />
        {LANGUAGES[lang].native}
        <ChevronDown className={cn("size-4 text-ink-3 transition-transform", open && "rotate-180")} />
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className={cn("absolute z-50 mt-2 max-h-[70dvh] w-52 origin-top overflow-y-auto rounded-2xl bg-white p-1.5 shadow-card ring-1 ring-line", align === "right" ? "right-0" : "left-0")}
          >
            {LANG_CODES.map((code, i) => (
              <motion.li key={code} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}>
                <button
                  role="option"
                  aria-selected={lang === code}
                  lang={code}
                  onClick={() => {
                    setLang(code);
                    setOpen(false);
                  }}
                  className={cn("flex h-11 w-full items-center justify-between rounded-xl px-3 text-left font-semibold transition", lang === code ? "bg-brand-50 text-brand" : "hover:bg-paper-2")}
                >
                  <span>
                    {LANGUAGES[code].native}
                    <span className="ml-2 text-xs font-medium text-ink-3">{LANGUAGES[code].name}</span>
                  </span>
                  {lang === code && <Check className="size-4" strokeWidth={3} />}
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

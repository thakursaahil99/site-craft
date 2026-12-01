"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, CloudOff, RotateCw, Sparkles } from "lucide-react";
import { useI18n } from "@/components/providers";
import { Button } from "@/components/ui/button";
import type { StringKey } from "@/lib/i18n/strings";

type Status = "working" | "queued" | "error" | "done";

/** The "Crafting your homepage…" screen. Pure feedback — the request runs in the wizard. */
export function Generating({ status, error, hasMenu, hasPhotos, onRetry, onBack }: { status: Status; error?: string; hasMenu: boolean; hasPhotos: boolean; onRetry: () => void; onBack: () => void }) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const messages: StringKey[] = ["wizard.gen1", "wizard.gen2", ...(hasMenu ? (["wizard.gen3"] as StringKey[]) : []), "wizard.gen4", ...(hasPhotos ? (["wizard.gen5"] as StringKey[]) : []), "wizard.gen6"];
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(4);

  useEffect(() => {
    if (status !== "working") return;
    const tick = window.setInterval(() => setIndex((i) => Math.min(i + 1, messages.length - 1)), 2600);
    const grow = window.setInterval(() => setProgress((p) => (p < 92 ? p + (92 - p) * 0.06 : p)), 300);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(grow);
    };
  }, [status, messages.length]);

  const shown = status === "done" ? 100 : progress;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center">
      <div className="relative grid size-40 place-items-center">
        <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="64" cy="64" r={radius} fill="none" stroke="#e4e1ff" strokeWidth="8" />
          <motion.circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke={status === "error" ? "#d92d20" : status === "done" ? "#16a36a" : "url(#gen-gradient)"}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - shown / 100) }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
          <defs>
            <linearGradient id="gen-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3B2FDB" />
              <stop offset="1" stopColor="#FFB020" />
            </linearGradient>
          </defs>
        </svg>
        <AnimatePresence mode="wait">
          {status === "done" ? (
            <motion.span key="done" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="grid size-20 place-items-center rounded-full bg-success text-white">
              <Check className="size-10" strokeWidth={3} />
            </motion.span>
          ) : status === "error" ? (
            <motion.span key="error" initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-20 place-items-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle className="size-9" />
            </motion.span>
          ) : status === "queued" ? (
            <motion.span key="queued" initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-20 place-items-center rounded-full bg-amber-100 text-amber-600">
              <CloudOff className="size-9" />
            </motion.span>
          ) : (
            <motion.span key="working" className="grid size-20 place-items-center rounded-full bg-brand text-white shadow-glow" animate={reduce ? undefined : { rotate: [0, 8, -8, 0], scale: [1, 1.06, 1] }} transition={{ duration: 2.4, repeat: Infinity }}>
              <Sparkles className="size-9" />
            </motion.span>
          )}
        </AnimatePresence>
        {status === "working" &&
          !reduce &&
          [0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className="absolute text-amber"
              style={{ left: `${50 + 46 * Math.cos((i * Math.PI) / 2)}%`, top: `${50 + 46 * Math.sin((i * Math.PI) / 2)}%` }}
              animate={{ opacity: [0, 1, 0], scale: [0.4, 1.1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }}
            >
              ✦
            </motion.span>
          ))}
      </div>

      <h1 className="mt-8 font-display text-[1.8rem] leading-tight font-extrabold tracking-tight">
        {status === "done" ? t("wizard.genDone") : status === "error" ? t("wizard.genError") : t("wizard.genTitle")}
      </h1>

      <div className="mt-3 h-12 max-w-xs">
        <AnimatePresence mode="wait">
          {status === "working" && (
            <motion.p key={messages[index]} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="text-ink-2">
              {t(messages[index])}
            </motion.p>
          )}
          {status === "queued" && (
            <motion.p key="queued" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-ink-2" role="status">
              {t("wizard.queued")}
            </motion.p>
          )}
          {status === "error" && (
            <motion.p key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-ink-2" role="alert">
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {status === "working" && (
        <div className="mt-10 w-full max-w-xs space-y-2.5" aria-hidden="true">
          {[0.9, 0.7, 1, 0.55].map((width, i) => (
            <motion.div key={i} className="skeleton h-3.5 rounded-full" style={{ width: `${width * 100}%` }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.25 }} />
          ))}
        </div>
      )}

      {status === "error" && (
        <div className="mt-6 flex gap-3">
          <Button variant="outline" onClick={onBack}>
            {t("common.back")}
          </Button>
          <Button onClick={onRetry}>
            <RotateCw className="size-4" /> {t("common.retry")}
          </Button>
        </div>
      )}
    </div>
  );
}

/** A quick burst of confetti for big moments (site ready, published). */
export function Confetti({ count = 28 }: { count?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  const colors = ["#3B2FDB", "#FFB020", "#16a36a", "#ff6b4a", "#8b5cf6"];
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const distance = 140 + ((i * 53) % 160);
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 block h-3 w-2 rounded-[2px]"
            style={{ background: colors[i % colors.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
            animate={{ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance + 220, opacity: 0, rotate: 360 + i * 20, scale: 1 }}
            transition={{ duration: 1.6 + (i % 5) * 0.12, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </div>
  );
}

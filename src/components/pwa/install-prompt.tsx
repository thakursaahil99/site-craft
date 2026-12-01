"use client";
import { AnimatePresence, motion } from "motion/react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISS_KEY = "sc-install-dismissed";

/** Android: native install button. iPhone: short "Share → Add to Home Screen" card. */
export function InstallPrompt({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {}
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || dismissed) return;

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    const timer = window.setTimeout(() => {
      if (isIos) {
        setIos(true);
        setHidden(false);
      }
    }, 0);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setHidden(false);
    };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") setHidden(true);
    setDeferred(null);
  };

  return (
    <AnimatePresence>
      {!hidden && (ios || deferred) && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.97 }}
          className={`relative flex items-center gap-3 rounded-2xl bg-white p-3 pr-10 shadow-card ring-1 ring-line ${compact ? "" : "sm:p-4 sm:pr-12"}`}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">{ios ? <SquarePlus className="size-5" /> : <Download className="size-5" />}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{ios ? t("pwa.iosTitle") : t("pwa.installTitle")}</p>
            <p className="text-[0.8rem] text-ink-3">
              {ios ? (
                <>
                  {t("pwa.iosBody")} <Share className="inline size-3.5 align-[-2px]" />
                </>
              ) : (
                t("pwa.installBody")
              )}
            </p>
          </div>
          {!ios && (
            <button onClick={install} className="shrink-0 rounded-xl bg-brand px-3.5 py-2 text-sm font-bold text-white">
              {t("pwa.install")}
            </button>
          )}
          <button onClick={dismiss} className="absolute top-2 right-2 grid size-7 place-items-center rounded-full text-ink-3 hover:bg-paper-2" aria-label={t("g.dismiss")}>
            <X className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

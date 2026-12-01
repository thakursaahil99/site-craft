"use client";
import Link from "next/link";
import { RotateCw, WifiOff } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { useUiText } from "@/lib/i18n/use-ui-text";

/** Offline fallback: the service worker serves this when a page was never opened before. */
export function OfflineScreen() {
  const { t } = useUiText();
  return (
    <main className="bg-dots grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <div className="relative mx-auto mb-6 w-fit">
          <LogoMark className="size-16" />
          <span className="absolute -right-3 -bottom-2 grid size-9 place-items-center rounded-full bg-amber text-ink shadow-amber">
            <WifiOff className="size-4.5" />
          </span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight">{t("offline.title")}</h1>
        <p className="mt-3 text-ink-3">{t("offline.body")}</p>
        <Link href="/sites" className="mt-7 inline-flex h-12 items-center rounded-2xl bg-brand px-6 font-semibold text-white shadow-glow">
          {t("offline.cta")}
        </Link>
      </div>
    </main>
  );
}

export function ErrorScreen({ digest, reset }: { digest?: string; reset: () => void }) {
  const { t } = useUiText();
  return (
    <main className="bg-dots grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <LogoMark className="mx-auto size-14" />
        <h1 className="mt-6 font-display text-2xl font-bold">{t("error.title")}</h1>
        <p className="mt-2 text-ink-3">{t("error.body")}</p>
        {digest && <p className="mt-2 font-mono text-xs text-ink-3">Ref: {digest}</p>}
        <button onClick={reset} className="mt-6 inline-flex h-12 items-center gap-2 rounded-2xl bg-brand px-6 font-semibold text-white shadow-glow">
          <RotateCw className="size-4" /> {t("common.retry")}
        </button>
      </div>
    </main>
  );
}

export function NotFoundScreen() {
  const { t } = useUiText();
  return (
    <main className="bg-dots grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <div className="relative mx-auto w-fit">
          <LogoMark className="size-16" animated />
          <span className="absolute -top-3 -right-6 rotate-12 rounded-lg bg-amber px-2 py-0.5 font-display text-sm font-extrabold">404</span>
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold">{t("nf.title")}</h1>
        <p className="mt-2 text-ink-3">{t("nf.body")}</p>
        <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-2xl bg-brand px-6 font-semibold text-white shadow-glow">
          {t("nf.home")}
        </Link>
      </div>
    </main>
  );
}

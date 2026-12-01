"use client";
import { SerwistProvider } from "@serwist/turbopack/react";
import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { LANG_COOKIE, translate, type Lang, type StringKey } from "@/lib/i18n/strings";
import { ToastProvider } from "./ui/toast";

type I18n = { lang: Lang; setLang: (lang: Lang) => void; t: (key: StringKey) => string };
type Session = { mode: "demo" | "cloud"; email: string | null };

const I18nContext = createContext<I18n | null>(null);
const SessionContext = createContext<Session>({ mode: "demo", email: null });

export function Providers({ children, initialLang, session }: { children: ReactNode; initialLang: Lang; session: Session }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
  }, []);

  const i18n = useMemo<I18n>(() => ({ lang, setLang, t: (key) => translate(lang, key) }), [lang, setLang]);

  return (
    <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
      <MotionConfig reducedMotion="user">
        <SessionContext.Provider value={session}>
          <I18nContext.Provider value={i18n}>
            <ToastProvider>{children}</ToastProvider>
          </I18nContext.Provider>
        </SessionContext.Provider>
      </MotionConfig>
    </SerwistProvider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside Providers");
  return context;
}

export function useSession() {
  return useContext(SessionContext);
}

/** Marks the builder/marketing UI with the current language (drives :lang() styles and screen readers). */
export function LangScope({ children, className }: { children: ReactNode; className?: string }) {
  const { lang } = useI18n();
  return (
    <div lang={lang} className={className}>
      {children}
    </div>
  );
}

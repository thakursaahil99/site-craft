"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, FlaskConical, MailCheck, Mail } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { LangToggle } from "@/components/lang-toggle";
import { useI18n, useSession } from "@/components/providers";
import { Button, ButtonLink } from "@/components/ui/button";
import { getBrowserSupabase } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

/** Welcome + sign in: Google or an email magic link (no SMS OTP). */
export function SignIn({ next, error }: { next: string; error: boolean }) {
  const { t } = useI18n();
  const { mode } = useSession();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [message, setMessage] = useState(error ? t("signin.error") : "");

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function google() {
    setBusy("google");
    setMessage("");
    const { error: oauthError } = await getBrowserSupabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (oauthError) {
      setMessage(oauthError.message);
      setBusy(null);
    }
  }

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    setBusy("email");
    setMessage("");
    const { error: otpError } = await getBrowserSupabase().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo() } });
    setBusy(null);
    if (otpError) setMessage(otpError.message);
    else setSent(true);
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -right-24 size-96 animate-blob bg-brand/25 blur-3xl" />
        <div className="absolute bottom-0 -left-24 size-80 animate-blob bg-amber/30 blur-3xl [animation-delay:-6s]" />
        <div className="bg-dots absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>

      <div className="flex items-center justify-between px-4 pt-4">
        <Link href="/" className="grid size-10 place-items-center rounded-full bg-white shadow-soft ring-1 ring-line" aria-label={t("common.back")}>
          <ArrowLeft className="size-5" />
        </Link>
        <LangToggle />
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 pb-10">
        <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 14 }} className="mb-6 w-fit">
          <LogoMark className="size-16 drop-shadow-[0_18px_30px_rgb(59_47_219/0.45)]" animated />
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="font-display text-[2.1rem] leading-tight font-extrabold tracking-tight">
          {t("signin.title")}
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="mt-2 text-ink-2">
          {t("brand.tagline")}
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }} className="mt-8">
          {mode === "demo" ? (
            <div className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-line">
              <span className="grid size-11 place-items-center rounded-2xl bg-amber-100 text-amber-600">
                <FlaskConical className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-bold">{t("signin.demoTitle")}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">{t("signin.demoBody")}</p>
              <ButtonLink href="/sites" size="lg" className="mt-5 w-full">
                {t("signin.demoCta")} <ArrowRight className="size-5" />
              </ButtonLink>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div key="sent" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-line">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="mx-auto grid size-14 place-items-center rounded-full bg-success/12 text-success">
                    <MailCheck className="size-7" />
                  </motion.span>
                  <p className="mt-4 text-ink-2">{t("signin.sent")}</p>
                  <p className="mt-1 font-bold break-all">{email}</p>
                  <button className="mt-4 text-sm font-semibold text-brand" onClick={() => setSent(false)}>
                    {t("common.back")}
                  </button>
                </motion.div>
              ) : (
                <motion.div key="form" exit={{ opacity: 0 }} className="space-y-4">
                  <Button variant="outline" size="lg" className="w-full" onClick={google} loading={busy === "google"}>
                    <GoogleIcon /> {t("signin.google")}
                  </Button>
                  <div className="flex items-center gap-3 text-xs font-semibold tracking-wide text-ink-3 uppercase">
                    <span className="h-px flex-1 bg-line" /> {t("signin.or")} <span className="h-px flex-1 bg-line" />
                  </div>
                  <form onSubmit={sendLink} className="space-y-3">
                    <label className="block">
                      <span className="sr-only">{t("signin.email")}</span>
                      <span className="relative block">
                        <Mail className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-3" />
                        <input
                          type="email"
                          required
                          inputMode="email"
                          autoComplete="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder={t("signin.email")}
                          className="h-14 w-full rounded-2xl bg-white pr-4 pl-12 text-base shadow-soft ring-1 ring-line transition outline-none focus:ring-2 focus:ring-brand"
                        />
                      </span>
                    </label>
                    <Button type="submit" size="lg" className="w-full" loading={busy === "email"} disabled={!email.includes("@")}>
                      {t("signin.sendLink")}
                    </Button>
                  </form>
                  <p className="text-center text-xs text-ink-3">{t("signin.noSms")}</p>
                </motion.div>
              )}
            </AnimatePresence>
          )}
          <AnimatePresence>
            {message && (
              <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-xl bg-danger/8 px-4 py-3 text-sm font-medium text-danger" role="alert">
                {message}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
      <div className="pb-6 text-center">
        <Logo className="opacity-60" />
      </div>
    </main>
  );
}

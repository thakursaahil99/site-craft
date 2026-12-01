"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Info, Languages, LogOut, Smartphone, User } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { LangToggle } from "@/components/lang-toggle";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { useI18n, useSession } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { TopBar } from "./top-bar";

const LOCAL_PROFILE = "sc-demo-profile";

function Card({ icon: Icon, title, children, i }: { icon: typeof User; title: string; children: React.ReactNode; i: number }) {
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-line">
      <h2 className="mb-4 flex items-center gap-2 font-bold">
        <span className="grid size-8 place-items-center rounded-xl bg-brand-50 text-brand">
          <Icon className="size-4" />
        </span>
        {title}
      </h2>
      {children}
    </motion.section>
  );
}

export function Settings() {
  const { t } = useI18n();
  const { mode, email } = useSession();
  const toast = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (mode === "demo") {
        try {
          const saved = JSON.parse(localStorage.getItem(LOCAL_PROFILE) ?? "{}") as { name?: string; phone?: string };
          if (active) {
            setName(saved.name ?? "");
            setPhone(saved.phone ?? "");
          }
        } catch {}
      } else {
        const supabase = getBrowserSupabase();
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data } = await supabase.from("profiles").select("name, phone").eq("id", auth.user.id).maybeSingle();
          if (active && data) {
            setName(data.name);
            setPhone(data.phone);
          }
        }
      }
      if (active) setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [mode]);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (mode === "demo") localStorage.setItem(LOCAL_PROFILE, JSON.stringify({ name, phone }));
      else {
        const supabase = getBrowserSupabase();
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error(t("g.signInAgain"));
        const { error } = await supabase.from("profiles").upsert({ id: auth.user.id, name: name.trim(), phone: phone.trim() });
        if (error) throw error;
      }
      toast.show(t("settings.saved"), { tone: "success" });
    } catch (error) {
      toast.show(error instanceof Error ? error.message : t("g.error"), { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  const field = "mt-1.5 h-12 w-full rounded-2xl bg-paper-2 px-4 text-base outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-2 focus:ring-brand";

  return (
    <div className="pb-16">
      <TopBar back="/sites" title={t("settings.title")} />
      <div className="mx-auto max-w-lg space-y-4 px-4 pt-5">
        <Card icon={User} title={t("settings.profile")} i={0}>
          {email && <p className="-mt-2 mb-3 text-sm text-ink-3">{email}</p>}
          <form onSubmit={saveProfile} className="space-y-3">
            <label className="block text-sm font-semibold">
              {t("settings.name")}
              <input value={name} onChange={(event) => setName(event.target.value)} disabled={loading} maxLength={80} autoComplete="name" className={field} />
            </label>
            <label className="block text-sm font-semibold">
              {t("settings.phone")}
              <input value={phone} onChange={(event) => setPhone(event.target.value)} disabled={loading} maxLength={20} inputMode="tel" autoComplete="tel" className={field} />
            </label>
            <Button type="submit" loading={saving} disabled={loading} className="w-full">
              {t("common.save")}
            </Button>
          </form>
        </Card>

        <Card icon={Languages} title={t("settings.language")} i={1}>
          <LangToggle />
        </Card>

        <Card icon={Smartphone} title={t("settings.install")} i={2}>
          <InstallPrompt compact />
          <p className="text-sm text-ink-3">{t("settings.installHint")}</p>
        </Card>

        <Card icon={Info} title={t("settings.about")} i={3}>
          <div className="flex items-center gap-3">
            <LogoMark className="size-11" />
            <div className="text-sm text-ink-2">
              <p className="font-bold text-ink">SiteCraft AI</p>
              <p>{t("brand.tagline")}</p>
            </div>
          </div>
        </Card>

        {mode === "cloud" && (
          <form action="/auth/sign-out" method="post">
            <Button type="submit" variant="outline" size="lg" className="w-full text-danger">
              <LogOut className="size-5" /> {t("common.signOut")}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

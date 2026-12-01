"use client";
import { motion, useScroll, useTransform, type Variants } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Camera, ChevronDown, Eye, Languages, Mic, MessageCircle, QrCode, Rocket, ShieldCheck, Sparkles, WifiOff } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LangToggle } from "@/components/lang-toggle";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { useI18n } from "@/components/providers";
import { SiteRenderer } from "@/components/site/site-renderer";
import { ButtonLink } from "@/components/ui/button";
import { SAMPLE_SITES } from "@/lib/content/samples";
import type { StringKey } from "@/lib/i18n/strings";
import { publicSiteUrl } from "@/lib/env";
import { HeroDemo } from "./hero-demo";

const rise: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] } }),
};

function Reveal({ children, i = 0, className }: { children: React.ReactNode; i?: number; className?: string }) {
  return (
    <motion.div variants={rise} custom={i} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className={className}>
      {children}
    </motion.div>
  );
}

const MARQUEE_ICONS = ["☕", "🏡", "🧵", "🥐", "🩺", "🎨", "🛒", "💇"];

export function Landing() {
  const { t } = useI18n();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const phoneY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const blobY = useTransform(scrollYProgress, [0, 1], [0, -80]);

  return (
    <div className="overflow-x-clip">
      {/* Nav */}
      <motion.nav initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6 }} className="sticky top-0 z-40 border-b border-line/60 bg-paper/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="SiteCraft AI home">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <LangToggle />
            <ButtonLink href="/sign-in" variant="outline" size="sm">
              {t("landing.signIn")}
            </ButtonLink>
          </div>
        </div>
      </motion.nav>

      {/* Hero */}
      <header ref={heroRef} className="relative">
        <motion.div style={{ y: blobY }} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-24 -left-24 size-[26rem] animate-blob bg-brand/20 blur-3xl" />
          <div className="absolute top-40 -right-20 size-[22rem] animate-blob bg-amber/30 blur-3xl [animation-delay:-5s]" />
          <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        </motion.div>

        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 pt-10 pb-20 md:grid-cols-[1.1fr_0.9fr] md:pt-20 md:pb-28">
          <div className="min-w-0">
            <p className="hero-rise inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[0.8rem] font-semibold text-ink-2 shadow-soft ring-1 ring-line" style={{ ["--i" as string]: 0 }}>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              {t("landing.eyebrow")}
            </p>
            <h1 className="mt-6 font-display text-[clamp(2.6rem,9vw,4.6rem)] leading-[0.98] font-extrabold tracking-[-0.035em] [overflow-wrap:anywhere] [&:lang(ta)]:text-[clamp(2rem,8vw,3.8rem)] [&:lang(ml)]:text-[clamp(2rem,8vw,3.8rem)] [&:lang(te)]:text-[clamp(2.2rem,8.5vw,4rem)] [&:lang(kn)]:text-[clamp(2.2rem,8.5vw,4rem)]">
              <span className="hero-rise block" style={{ ["--i" as string]: 1 }}>
                {t("landing.title1")}
              </span>
              <span className="hero-rise text-gradient block" style={{ ["--i" as string]: 2 }}>
                {t("landing.title2")}
              </span>
              <span className="hero-rise relative block" style={{ ["--i" as string]: 3 }}>
                {t("landing.title3")}
                <motion.svg viewBox="0 0 300 20" className="absolute -bottom-3 left-0 h-4 w-[min(100%,20rem)] text-amber" aria-hidden="true">
                  <motion.path d="M4 14 Q 80 2 150 10 T 296 8" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: 0.9, ease: "easeInOut" }} />
                </motion.svg>
              </span>
            </h1>
            <p className="hero-rise mt-8 max-w-xl text-lg leading-relaxed text-ink-2" style={{ ["--i" as string]: 4 }}>
              {t("landing.lead")}
            </p>
            <div className="hero-rise mt-8 flex flex-wrap items-center gap-3" style={{ ["--i" as string]: 5 }}>
              <ButtonLink href="/sites/new" size="xl" className="group">
                <Mic className="size-5" />
                {t("landing.cta")}
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </ButtonLink>
              <ButtonLink href="#examples" variant="ghost" size="lg">
                {t("landing.samples")}
                <ChevronDown className="size-4" />
              </ButtonLink>
            </div>
            <p className="hero-rise mt-4 text-sm text-ink-3" style={{ ["--i" as string]: 6 }}>
              ✦ {t("landing.ctaSub")}
            </p>
            <div className="hero-rise mt-6 max-w-md" style={{ ["--i" as string]: 7 }}>
              <InstallPrompt />
            </div>
          </div>

          <motion.div style={{ y: phoneY }} className="relative">
            <FloatingChip className="top-6 -left-2 md:-left-10" delay={1.2} rotate={-6}>
              <Languages className="size-4 text-brand" /> {t("landing.chip1")}
            </FloatingChip>
            <FloatingChip className="top-1/3 -right-1 md:-right-8" delay={1.5} rotate={5}>
              <Camera className="size-4 text-amber-600" /> {t("landing.chip2")}
            </FloatingChip>
            <FloatingChip className="bottom-24 -left-3 md:-left-12" delay={1.8} rotate={4}>
              <QrCode className="size-4 text-success" /> {t("landing.chip3")}
            </FloatingChip>
            <HeroDemo />
          </motion.div>
        </div>
      </header>

      {/* Marquee */}
      <div className="relative border-y border-line bg-white py-4" aria-hidden="true">
        <div className="flex w-max animate-marquee gap-10 pr-10 text-lg font-semibold whitespace-nowrap text-ink-2">
          {[...MARQUEE_ICONS, ...MARQUEE_ICONS].map((icon, i) => (
            <span key={i}>
              {icon} {t(`mq.${(i % MARQUEE_ICONS.length) + 1}` as StringKey)}
            </span>
          ))}
        </div>
      </div>

      {/* Steps */}
      <section className="mx-auto max-w-6xl px-4 py-24" aria-labelledby="steps-title">
        <Reveal>
          <p className="text-center text-sm font-bold tracking-[0.2em] text-brand uppercase">{t("landing.step1")} → {t("landing.step2")} → {t("landing.step3")}</p>
          <h2 id="steps-title" className="mx-auto mt-3 max-w-2xl text-center font-display text-[clamp(2rem,6vw,3.2rem)] leading-tight font-extrabold tracking-tight">
            {t("landing.stepsTitle")}
          </h2>
        </Reveal>
        <div className="relative mt-14 grid gap-5 md:grid-cols-3">
          <svg className="pointer-events-none absolute top-16 left-[16%] hidden h-4 w-[68%] md:block" viewBox="0 0 600 16" preserveAspectRatio="none" aria-hidden="true">
            <motion.path d="M0 8 H600" stroke="#c9c5ff" strokeWidth="3" strokeDasharray="8 10" fill="none" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: "easeInOut" }} />
          </svg>
          {[
            { icon: Mic, title: t("landing.step1"), body: t("landing.step1Body"), tint: "bg-brand text-white" },
            { icon: Eye, title: t("landing.step2"), body: t("landing.step2Body"), tint: "bg-amber text-ink" },
            { icon: Rocket, title: t("landing.step3"), body: t("landing.step3Body"), tint: "bg-ink text-white" },
          ].map((step, i) => (
            <Reveal key={step.title} i={i}>
              <motion.article whileHover={{ y: -6 }} className="relative h-full rounded-[1.75rem] bg-white p-7 shadow-card ring-1 ring-line">
                <span className="absolute top-6 right-7 font-display text-5xl font-extrabold text-ink/5">0{i + 1}</span>
                <motion.span className={`grid size-14 place-items-center rounded-2xl ${step.tint}`} whileHover={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.5 }}>
                  <step.icon className="size-6" />
                </motion.span>
                <h3 className="mt-6 font-display text-2xl font-bold">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-2">{step.body}</p>
              </motion.article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Live template showcase */}
      <section id="examples" className="relative bg-ink py-24 text-white" aria-labelledby="examples-title">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-10 left-1/4 size-80 animate-blob bg-brand/40 blur-3xl" />
          <div className="absolute right-10 bottom-0 size-72 animate-blob bg-amber/20 blur-3xl [animation-delay:-7s]" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 id="examples-title" className="max-w-2xl font-display text-[clamp(2rem,6vw,3.2rem)] leading-tight font-extrabold tracking-tight">
              {t("landing.galleryTitle")}
            </h2>
            <p className="mt-4 max-w-xl text-lg text-white/70">{t("landing.galleryBody")}</p>
          </Reveal>
          <div className="no-scrollbar -mx-4 mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 md:grid md:grid-cols-3 md:overflow-visible">
            {SAMPLE_SITES.map((site, i) => (
              <Reveal key={site.slug} i={i} className="w-[78vw] max-w-[20rem] shrink-0 snap-center md:w-auto md:max-w-none">
                <div className="group relative block">
                  {/* Overlay link (a sibling, not a parent) — the preview itself contains links. */}
                  <a href={publicSiteUrl(site.slug)} className="absolute inset-0 z-10 rounded-[2rem]" aria-label={`Open the ${site.label} example: ${site.content.business.name}`} />
                  <div className="relative aspect-[9/16] overflow-hidden rounded-[2rem] bg-white ring-8 ring-white/10 transition-transform duration-500 group-hover:-translate-y-2 group-hover:rotate-[-1deg]" aria-hidden="true" inert>
                    <div className="pointer-events-none absolute top-0 left-0 w-[390px] origin-top-left scale-[0.72] sm:scale-[0.82] md:scale-[0.8]" style={{ animation: `showcase-scroll ${26 + i * 4}s ease-in-out infinite alternate` }}>
                      <SiteRenderer content={site.content} templateId={site.templateId} />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <p className="font-display text-xl font-bold">{site.content.business.name}</p>
                      <p className="text-sm text-white/60">{site.label}</p>
                    </div>
                    <span className="grid size-11 place-items-center rounded-full bg-white/10 transition group-hover:bg-amber group-hover:text-ink">
                      <ArrowRight className="size-5" />
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-24" aria-labelledby="features-title">
        <Reveal>
          <h2 id="features-title" className="max-w-2xl font-display text-[clamp(2rem,6vw,3.2rem)] leading-tight font-extrabold tracking-tight">
            {t("landing.featuresTitle")}
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <Reveal key={feature.n} i={i % 3}>
              <motion.div whileHover={{ y: -4 }} className="group h-full rounded-3xl bg-white p-6 ring-1 ring-line transition-shadow hover:shadow-card">
                <span className={`grid size-12 place-items-center rounded-2xl ${feature.tint} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6`}>
                  <feature.icon className="size-5.5" />
                </span>
                <h3 className="mt-5 text-lg font-bold">{t(`ft.${feature.n}t` as StringKey)}</h3>
                <p className="mt-1.5 leading-relaxed text-ink-2">{t(`ft.${feature.n}b` as StringKey)}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-24" aria-labelledby="faq-title">
        <Reveal>
          <h2 id="faq-title" className="font-display text-[clamp(2rem,6vw,3rem)] font-extrabold tracking-tight">
            {t("landing.faqTitle")}
          </h2>
        </Reveal>
        <div className="mt-8 grid gap-3">
          {[1, 2, 3, 4, 5].map((n, i) => (
            <Reveal key={n} i={i}>
              <FaqItem q={t(`fq.${n}q` as StringKey)} a={t(`fq.${n}a` as StringKey)} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 pb-20">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-brand px-6 py-16 text-center text-white md:py-24">
            <div aria-hidden="true" className="absolute inset-0">
              <div className="absolute -top-20 -left-10 size-72 animate-blob rounded-full bg-[#6a60f0] blur-2xl" />
              <div className="absolute -right-10 -bottom-24 size-80 animate-blob rounded-full bg-amber/60 blur-2xl [animation-delay:-4s]" />
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="absolute animate-twinkle text-amber" style={{ left: `${8 + i * 12}%`, top: `${15 + ((i * 37) % 70)}%`, animationDelay: `${i * 0.3}s` }}>
                  ✦
                </span>
              ))}
            </div>
            <div className="relative">
              <Sparkles className="mx-auto size-10 text-amber" />
              <h2 className="mx-auto mt-5 max-w-2xl font-display text-[clamp(2rem,6.5vw,3.6rem)] leading-[1.05] font-extrabold tracking-tight">{t("landing.finalTitle")}</h2>
              <p className="mt-4 text-lg text-white/80">{t("landing.finalBody")}</p>
              <ButtonLink href="/sites/new" variant="amber" size="xl" className="mt-8">
                {t("landing.cta")} <ArrowRight className="size-5" />
              </ButtonLink>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2 max-w-xs text-sm text-ink-3">{t("brand.tagline")}</p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-2">
            <Link href="/sites">{t("sites.title")}</Link>
            <Link href="/sites/new">{t("sites.new")}</Link>
            <a href="#examples">{t("landing.examples")}</a>
            <Link href="/settings">{t("common.settings")}</Link>
          </nav>
          <div className="flex items-center gap-3">
            <LangToggle />
            <p className="text-sm text-ink-3">© {new Date().getFullYear()} SiteCraft AI</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FloatingChip({ children, className, delay, rotate }: { children: React.ReactNode; className: string; delay: number; rotate: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 260, damping: 18 }}
      className={`absolute z-30 ${className}`}
    >
      <div className="flex animate-float items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-[0.8rem] font-semibold whitespace-nowrap shadow-card ring-1 ring-line" style={{ ["--r" as string]: `${rotate}deg` }}>
        {children}
      </div>
    </motion.div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <button className="flex w-full items-center justify-between gap-4 px-5 py-4.5 text-left font-semibold" onClick={() => setOpen(!open)} aria-expanded={open}>
        {q}
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-2">
          <ChevronDown className="size-4" />
        </motion.span>
      </button>
      <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
        <p className="px-5 pb-5 leading-relaxed text-ink-2">{a}</p>
      </motion.div>
    </div>
  );
}

const FEATURES = [
  { n: 1, icon: Languages, tint: "bg-brand-50 text-brand" },
  { n: 2, icon: Camera, tint: "bg-amber-100 text-amber-600" },
  { n: 3, icon: MessageCircle, tint: "bg-[#dcfce7] text-success" },
  { n: 4, icon: QrCode, tint: "bg-brand-50 text-brand" },
  { n: 5, icon: WifiOff, tint: "bg-paper-2 text-ink-2" },
  { n: 6, icon: ShieldCheck, tint: "bg-[#fee2e2] text-danger" },
] as const;

"use client";
import { motion } from "motion/react";
import { Globe, MapPin, Search } from "lucide-react";
import { useI18n, useSession } from "@/components/providers";
import { cn } from "@/lib/cn";
import { publicSiteUrl } from "@/lib/env";
import type { SiteRecord } from "@/lib/sites/types";
import { Field, ItemList, Toggle } from "./fields";
import type { DocApi } from "./use-site-doc";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[1.4rem] bg-white p-4 shadow-soft ring-1 ring-line">
      <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/** Name, contact details and opening hours — the facts every section reads from. */
export function BusinessTab({ doc }: { doc: DocApi }) {
  const { t } = useI18n();
  const { business } = doc.content;
  const text = (key: keyof typeof business, label: string, extra?: { type?: "tel" | "email" | "url"; placeholder?: string; multiline?: boolean; hint?: string }) => (
    <Field label={label} resetKey={doc.resetKey} value={business[key] as string | undefined} onCommit={(value) => doc.set(`business.${key}`, value)} {...extra} />
  );
  const hours = business.hours ?? [];

  return (
    <div className="space-y-4">
      <Card title={t("c.b.title")}>
        {text("name", t("c.b.name"), { hint: t("c.b.required") })}
        {text("tagline", t("c.b.tagline"), { placeholder: t("c.b.tagPh") })}
      </Card>
      <Card title={t("c.b.reach")}>
        {text("phone", t("c.b.phone"), { type: "tel", placeholder: "+91 98765 43210" })}
        {text("whatsapp", t("c.b.whatsapp"), { type: "tel", hint: t("c.b.waHint") })}
        {text("email", t("c.b.email"), { type: "email" })}
        {text("address", t("c.b.address"), { multiline: true })}
        {text("mapsUrl", t("c.b.maps"), { type: "url", hint: t("c.b.optional"), placeholder: "https://maps.google.com/…" })}
        <p className="flex items-start gap-2 rounded-xl bg-paper-2 px-3.5 py-3 text-sm text-ink-3">
          <MapPin className="mt-0.5 size-4 shrink-0" /> {t("c.b.mapsNote")}
        </p>
      </Card>
      <Card title={t("c.t.hours")}>
        <ItemList
          items={hours}
          addLabel={t("c.b.addHours")}
          empty={t("c.b.noHours")}
          onAdd={() => {
            if (!business.hours) doc.ensure("business.hours");
            doc.list("business.hours", { type: "add", item: { day: t("c.d.days"), open: "9:00 am", close: "9:00 pm" } });
          }}
          onRemove={(index) => doc.list("business.hours", { type: "remove", index })}
          onMove={(from, to) => doc.list("business.hours", { type: "move", from, to })}
          render={(row, i) => (
            <>
              <Field label={t("c.b.days")} resetKey={doc.resetKey} value={row.day} placeholder="Mon – Fri" onCommit={(v) => doc.set(`business.hours.${i}.day`, v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label={t("c.b.opens")} resetKey={doc.resetKey} value={row.open} placeholder="8:00 am" onCommit={(v) => doc.set(`business.hours.${i}.open`, v)} />
                <Field label={t("c.b.closes")} resetKey={doc.resetKey} value={row.close} placeholder="9:00 pm" onCommit={(v) => doc.set(`business.hours.${i}.close`, v)} />
              </div>
              <Toggle label={t("c.b.closed")} checked={Boolean(row.closed)} onChange={(v) => doc.set(`business.hours.${i}.closed`, v)} />
            </>
          )}
        />
      </Card>
    </div>
  );
}

function Counter({ value = "", max }: { value?: string; max: number }) {
  const over = value.length > max;
  return (
    <span className={cn("tabular-nums", over ? "font-bold text-danger" : value.length >= max * 0.6 ? "text-success" : "text-ink-3")}>
      {value.length}/{max}
    </span>
  );
}

/** Page title and description, with a live "how it looks on Google" preview. */
export function SeoTab({ doc, site }: { doc: DocApi; site: SiteRecord }) {
  const { t } = useI18n();
  const { mode } = useSession();
  const { meta, business } = doc.content;
  const title = meta?.title ?? business.name;
  const description = meta?.description ?? business.tagline ?? "";
  const host = mode === "demo" ? "your-site.example.com" : publicSiteUrl(site.slug, site.customDomain).replace(/^https?:\/\//, "");

  return (
    <div className="space-y-4">
      <Card title={t("cms.snippet")}>
        <motion.div layout className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <div className="flex items-center gap-2 text-[0.8rem] text-ink-2">
            <span className="grid size-7 place-items-center rounded-full bg-paper-2">
              <Globe className="size-3.5" />
            </span>
            <span className="truncate">{host}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[1.15rem] leading-snug text-[#1a0dab]">{title}</p>
          <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-ink-2">{description || t("c.s.descEmpty")}</p>
        </motion.div>
        <p className="flex items-center gap-2 text-xs text-ink-3">
          <Search className="size-3.5" /> {t("c.s.hint")}
        </p>
      </Card>
      <Card title={t("c.s.details")}>
        <div>
          <Field label={t("cms.seoTitle")} resetKey={doc.resetKey} value={meta?.title} placeholder={business.name} maxLength={70} onCommit={(v) => doc.patch({ meta: { title: v } })} />
          <p className="mt-1 text-right text-xs">
            <Counter value={meta?.title} max={60} />
          </p>
        </div>
        <div>
          <Field label={t("cms.seoDesc")} multiline resetKey={doc.resetKey} value={meta?.description} placeholder={business.tagline} maxLength={170} onCommit={(v) => doc.patch({ meta: { description: v } })} />
          <p className="mt-1 text-right text-xs">
            <Counter value={meta?.description} max={160} />
          </p>
        </div>
      </Card>
    </div>
  );
}

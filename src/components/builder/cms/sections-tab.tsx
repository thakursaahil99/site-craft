"use client";
import { AnimatePresence, Reorder, motion, useDragControls } from "motion/react";
import { BedDouble, BookOpenText, ChevronDown, CircleHelp, Clock, Eye, EyeOff, GripVertical, Images, ImageIcon, Plus, MapPin, Megaphone, Sparkles, Trash2, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/components/providers";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import type { StringKey } from "@/lib/i18n/strings";
import type { ContentSection, SectionType } from "@/lib/content/schema";
import { IconButton } from "./fields";
import { SectionForm } from "./section-forms";
import type { DocApi } from "./use-site-doc";

const META: Record<SectionType, { icon: LucideIcon; tint: string }> = {
  hero: { icon: ImageIcon, tint: "bg-brand-50 text-brand" },
  about: { icon: BookOpenText, tint: "bg-[#fff1e6] text-[#b4541a]" },
  services: { icon: Sparkles, tint: "bg-amber-100 text-amber-600" },
  menu: { icon: UtensilsCrossed, tint: "bg-[#e7f5ee] text-[#1f6f4a]" },
  gallery: { icon: Images, tint: "bg-[#e6f3fb] text-[#0f5f8a]" },
  rooms: { icon: BedDouble, tint: "bg-[#f3e8ff] text-[#7e22ce]" },
  contact: { icon: MapPin, tint: "bg-[#fee2e2] text-danger" },
  faq: { icon: CircleHelp, tint: "bg-paper-2 text-ink-2" },
  cta: { icon: Megaphone, tint: "bg-[#dcfce7] text-success" },
  hours: { icon: Clock, tint: "bg-brand-50 text-brand" },
};

type Tr = (key: StringKey) => string;
const defaults = (t: Tr): Record<Exclude<SectionType, "hero">, Record<string, unknown>> => ({
  about: { heading: t("c.t.about"), body: t("c.d.aboutBody") },
  services: { heading: t("c.t.services"), items: [{ name: t("c.d.service") }] },
  menu: { heading: t("c.t.menu"), categories: [{ name: t("c.d.category"), items: [{ name: t("c.d.item") }] }] },
  gallery: { heading: t("c.t.gallery") },
  rooms: { heading: t("c.t.rooms"), items: [{ name: t("c.d.room") }] },
  contact: { heading: t("c.t.contact") },
  faq: { heading: t("c.t.faq"), items: [{ question: t("c.d.question"), answer: t("c.d.answer") }] },
  cta: { heading: t("c.d.ctaTitle"), buttonLabel: t("c.d.ctaButton"), action: "whatsapp" },
  hours: { heading: t("c.t.hours") },
});

function SectionCard({ section, index, doc, open, onToggle }: { section: ContentSection; index: number; doc: DocApi; open: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  const controls = useDragControls();
  const meta = META[section.type];
  const Icon = meta.icon;
  const isHero = section.type === "hero";
  const [confirm, setConfirm] = useState(false);
  const label = t(`c.t.${section.type}` as StringKey);
  const title = section.heading || label;

  return (
    <Reorder.Item as="li" value={section.id} dragListener={false} dragControls={controls} layout="position" className={cn("list-none overflow-hidden rounded-[1.4rem] bg-white shadow-soft ring-1 ring-line", section.hidden && "opacity-70")} whileDrag={{ scale: 1.02, boxShadow: "0 24px 50px -20px rgb(20 18 31 / 0.4)", zIndex: 10 }}>
      <div className="flex items-center gap-1.5 p-2.5">
        <button type="button" onPointerDown={(event) => controls.start(event)} className="grid h-10 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-ink-3 active:cursor-grabbing" aria-label={t("c.drag")}>
          <GripVertical className="size-5" />
        </button>
        <button type="button" onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open}>
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", meta.tint)}>
            <Icon className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-bold">{title}</span>
            <span className="block truncate text-xs text-ink-3">
              {label}
              {section.hidden && ` · ${t("cms.hidden")}`}
            </span>
          </span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="ml-auto text-ink-3">
            <ChevronDown className="size-5" />
          </motion.span>
        </button>
        {!isHero && (
          <IconButton label={section.hidden ? t("cms.show") : t("cms.hide")} onClick={() => doc.patch({ sections: [{ id: section.id, hidden: section.hidden ? null : true }] })}>
            {section.hidden ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </IconButton>
        )}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="overflow-hidden">
            <div className="border-t border-line/70 p-3.5 pt-4">
              <SectionForm section={section} index={index} doc={doc} />
              {!isHero && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm) {
                        setConfirm(true);
                        window.setTimeout(() => setConfirm(false), 3000);
                        return;
                      }
                      doc.patch({ removeSectionIds: [section.id] }, "Removed a section");
                    }}
                    className={cn("inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold transition", confirm ? "bg-danger text-white" : "text-danger hover:bg-danger/10")}
                  >
                    <Trash2 className="size-4" /> {confirm ? t("g.tapAgain") : t("cms.delete")}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

export function SectionsTab({ doc }: { doc: DocApi }) {
  const { t } = useI18n();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const sections = doc.content.sections;

  function add(type: Exclude<SectionType, "hero">) {
    const id = `${type}-${crypto.randomUUID().slice(0, 6)}`;
    doc.patch({ sections: [{ id, type, ...defaults(t)[type] }] }, "Added a section");
    setAdding(false);
    setOpenId(id);
  }

  return (
    <div>
      <Reorder.Group as="ul" axis="y" values={sections.map((s) => s.id)} onReorder={(ids) => doc.patch({ sectionOrder: ids }, "Reordered sections")} className="space-y-2.5">
        {sections.map((section, index) => (
          <SectionCard key={section.id} section={section} index={index} doc={doc} open={openId === section.id} onToggle={() => setOpenId(openId === section.id ? null : section.id)} />
        ))}
      </Reorder.Group>

      <motion.button whileTap={{ scale: 0.97 }} onClick={() => setAdding(true)} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-white shadow-glow">
        <Plus className="size-5" /> {t("cms.addSection")}
      </motion.button>

      <Sheet open={adding} onClose={() => setAdding(false)} title={t("cms.addSection")}>
        <div className="grid gap-2.5 pb-3">
          {(Object.keys(defaults(t)) as Array<Exclude<SectionType, "hero">>).map((type, i) => {
            const meta = META[type];
            const Icon = meta.icon;
            return (
              <motion.button key={type} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileTap={{ scale: 0.97 }} onClick={() => add(type)} className="flex items-center gap-3.5 rounded-2xl bg-white p-3 text-left ring-1 ring-line transition hover:ring-brand">
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", meta.tint)}>
                  <Icon className="size-6" />
                </span>
                <span>
                  <span className="block font-bold">{t(`c.t.${type}` as StringKey)}</span>
                  <span className="block text-sm text-ink-3">{t(`c.h.${type}` as StringKey)}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

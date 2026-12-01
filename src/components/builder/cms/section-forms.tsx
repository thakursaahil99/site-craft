"use client";
import { useI18n } from "@/components/providers";
import type { ContentSection } from "@/lib/content/schema";
import { Field, ItemList, SelectField } from "./fields";
import type { DocApi } from "./use-site-doc";

type Props = { section: ContentSection; index: number; doc: DocApi };

/** Form for one section. Photos are managed in the Photos tab; everything else is editable here. */
export function SectionForm({ section, index, doc }: Props) {
  const { t } = useI18n();
  const base = `sections.${index}`;
  const f = (key: string, label: string, extra?: { multiline?: boolean; hint?: string; placeholder?: string; maxLength?: number; type?: "text" | "url" }) => (
    <Field label={label} resetKey={doc.resetKey} value={(section as Record<string, unknown>)[key] as string | undefined} onCommit={(value) => doc.set(`${base}.${key}`, value)} {...extra} />
  );
  const list = (path: string, moveable = true) => ({
    onRemove: (i: number) => doc.list(path, { type: "remove", index: i }),
    onMove: moveable ? (from: number, to: number) => doc.list(path, { type: "move", from, to }) : () => undefined,
  });
  const add = (path: string, exists: boolean, item: Record<string, unknown>) => {
    if (!exists) doc.ensure(path);
    doc.list(path, { type: "add", item });
  };

  switch (section.type) {
    case "hero":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.headline"))}
          {f("subheading", t("c.f.subheadline"), { multiline: true })}
          {f("buttonLabel", t("c.f.buttonText"))}
          {f("buttonHref", t("c.f.buttonGoes"), { hint: t("c.f.buttonGoesHint") })}
        </div>
      );
    case "about":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.story"), { multiline: true, maxLength: 900 })}
        </div>
      );
    case "services":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.intro"), { multiline: true })}
          <ItemList
            items={section.items ?? []}
            addLabel={t("c.l.addService")}
            empty={t("c.l.noServices")}
            onAdd={() => add(`${base}.items`, Boolean(section.items), { name: t("c.d.service") })}
            {...list(`${base}.items`)}
            render={(item, i) => (
              <>
                <Field label={t("c.f.name")} resetKey={doc.resetKey} value={item.name} onCommit={(v) => doc.set(`${base}.items.${i}.name`, v)} />
                <Field label={t("c.f.desc")} multiline resetKey={doc.resetKey} value={item.description} onCommit={(v) => doc.set(`${base}.items.${i}.description`, v)} />
                <Field label={t("c.f.price")} resetKey={doc.resetKey} value={item.price} placeholder="₹500" onCommit={(v) => doc.set(`${base}.items.${i}.price`, v)} />
              </>
            )}
          />
        </div>
      );
    case "menu":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.intro"), { multiline: true })}
          <ItemList
            items={section.categories ?? []}
            addLabel={t("c.l.addCategory")}
            empty={t("c.l.noCategories")}
            onAdd={() => add(`${base}.categories`, Boolean(section.categories), { name: t("c.d.newCategory"), items: [{ name: t("c.d.item") }] })}
            {...list(`${base}.categories`)}
            render={(category, c) => (
              <>
                <Field label={t("c.f.category")} resetKey={doc.resetKey} value={category.name} onCommit={(v) => doc.set(`${base}.categories.${c}.name`, v)} />
                <div className="rounded-xl bg-paper-2/70 p-2.5">
                  <ItemList
                    items={category.items ?? []}
                    addLabel={t("cms.addItem")}
                    onAdd={() => add(`${base}.categories.${c}.items`, Boolean(category.items), { name: t("c.d.item") })}
                    {...list(`${base}.categories.${c}.items`)}
                    render={(item, i) => (
                      <>
                        <div className="grid grid-cols-[1fr_6.5rem] gap-2">
                          <Field label={t("c.f.item")} resetKey={doc.resetKey} value={item.name} onCommit={(v) => doc.set(`${base}.categories.${c}.items.${i}.name`, v)} />
                          <Field label={t("c.f.price")} resetKey={doc.resetKey} value={item.price} placeholder="₹120" onCommit={(v) => doc.set(`${base}.categories.${c}.items.${i}.price`, v)} />
                        </div>
                        <Field label={t("c.f.desc")} resetKey={doc.resetKey} value={item.description} onCommit={(v) => doc.set(`${base}.categories.${c}.items.${i}.description`, v)} />
                        <SelectField
                          label={t("c.f.vegMark")}
                          value={item.veg === undefined ? "" : item.veg ? "veg" : "nonveg"}
                          options={[
                            { value: "", label: t("c.f.noMark") },
                            { value: "veg", label: `🟢 ${t("c.f.veg")}` },
                            { value: "nonveg", label: `🟤 ${t("c.f.nonveg")}` },
                          ]}
                          onChange={(v) => doc.set(`${base}.categories.${c}.items.${i}.veg`, v === "" ? undefined : v === "veg")}
                        />
                      </>
                    )}
                  />
                </div>
              </>
            )}
          />
        </div>
      );
    case "gallery":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.intro"), { multiline: true })}
          <p className="rounded-xl bg-paper-2 px-3.5 py-3 text-sm text-ink-3">{t("c.n.gallery").replace("{n}", String(section.images?.length ?? 0))}</p>
        </div>
      );
    case "rooms":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.intro"), { multiline: true })}
          <ItemList
            items={section.items ?? []}
            addLabel={t("c.l.addRoom")}
            empty={t("c.l.noRooms")}
            onAdd={() => add(`${base}.items`, Boolean(section.items), { name: t("c.d.room") })}
            {...list(`${base}.items`)}
            render={(room, i) => (
              <>
                <div className="grid grid-cols-[1fr_8rem] gap-2">
                  <Field label={t("c.f.roomName")} resetKey={doc.resetKey} value={room.name} onCommit={(v) => doc.set(`${base}.items.${i}.name`, v)} />
                  <Field label={t("c.f.price")} resetKey={doc.resetKey} value={room.price} placeholder="₹3,800" onCommit={(v) => doc.set(`${base}.items.${i}.price`, v)} />
                </div>
                <Field label={t("c.f.desc")} multiline resetKey={doc.resetKey} value={room.description} onCommit={(v) => doc.set(`${base}.items.${i}.description`, v)} />
                <Field
                  label={t("c.f.amenities")}
                  hint={t("c.f.commaSep")}
                  resetKey={doc.resetKey}
                  value={room.amenities?.join(", ")}
                  onCommit={(v) =>
                    doc.set(
                      `${base}.items.${i}.amenities`,
                      v
                        .split(",")
                        .map((part) => part.trim())
                        .filter(Boolean),
                    )
                  }
                />
              </>
            )}
          />
        </div>
      );
    case "contact":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.intro"), { multiline: true })}
          <p className="rounded-xl bg-paper-2 px-3.5 py-3 text-sm text-ink-3">{t("c.n.contact")}</p>
        </div>
      );
    case "faq":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          <ItemList
            items={section.items ?? []}
            addLabel={t("c.l.addQuestion")}
            empty={t("c.l.noQuestions")}
            onAdd={() => add(`${base}.items`, Boolean(section.items), { question: t("c.d.question"), answer: t("c.d.answer") })}
            {...list(`${base}.items`)}
            render={(item, i) => (
              <>
                <Field label={t("c.f.question")} resetKey={doc.resetKey} value={item.question} onCommit={(v) => doc.set(`${base}.items.${i}.question`, v)} />
                <Field label={t("c.f.answer")} multiline resetKey={doc.resetKey} value={item.answer} onCommit={(v) => doc.set(`${base}.items.${i}.answer`, v)} />
              </>
            )}
          />
        </div>
      );
    case "cta":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.text"), { multiline: true })}
          {f("buttonLabel", t("c.f.buttonText"))}
          <SelectField
            label={t("c.f.buttonDoes")}
            value={section.action ?? "link"}
            options={[
              { value: "whatsapp", label: t("c.f.doWhatsapp") },
              { value: "call", label: t("c.f.doCall") },
              { value: "directions", label: t("c.f.doMaps") },
              { value: "link", label: t("c.f.doLink") },
            ]}
            onChange={(v) => doc.set(`${base}.action`, v)}
          />
          {(section.action ?? "link") === "link" && f("buttonHref", t("c.f.link"), { type: "url", placeholder: "https://…" })}
        </div>
      );
    case "hours":
      return (
        <div className="space-y-3">
          {f("heading", t("c.f.heading"))}
          {f("body", t("c.f.note"), { multiline: true })}
          <p className="rounded-xl bg-paper-2 px-3.5 py-3 text-sm text-ink-3">{t("c.n.hours")}</p>
        </div>
      );
  }
}

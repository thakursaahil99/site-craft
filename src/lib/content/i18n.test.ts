import { describe, expect, it } from "vitest";
import { availableLanguages, isTranslationStale, removeTranslation, resolveLanguage, sanitizeTranslation, setTranslation, translatableView } from "./i18n";
import { editList, ensureList, mergeContent } from "./merge";
import { parseSiteContent } from "./schema";

const site = parseSiteContent({
  meta: { title: "Chai Adda", description: "Best chai", lang: "en" },
  theme: { primary: "#5b3a29" },
  business: { name: "Chai Adda", tagline: "Hot chai", phone: "+91 98765 43210", address: "Indore", hours: [{ day: "Every day", open: "7 am", close: "11 pm" }] },
  sections: [
    { id: "home", type: "hero", heading: "Warm chai", image: "https://example.com/a.jpg", buttonHref: "#menu", buttonLabel: "See menu" },
    { id: "menu", type: "menu", heading: "Menu", categories: [{ name: "Chai", items: [{ name: "Masala chai", price: "₹20", veg: true }] }] },
    { id: "faq", type: "faq", items: [{ question: "Open Sunday?", answer: "Yes" }] },
  ],
});

const hiTranslation = {
  meta: { title: "चाय अड्डा", description: "सबसे बढ़िया चाय" },
  business: { tagline: "गरमा-गरम चाय", address: "इंदौर", hours: [{ day: "रोज़", open: "सुबह 7", close: "रात 11" }] },
  sections: [
    { id: "home", type: "hero", heading: "गरम चाय", buttonLabel: "मेन्यू देखें", image: "https://evil.example/x.jpg", buttonHref: "javascript:alert(1)" },
    { id: "menu", type: "menu", heading: "मेन्यू", categories: [{ name: "चाय", items: [{ name: "मसाला चाय", price: "₹9999", veg: false }] }] },
    { id: "faq", type: "faq", items: [{ question: "रविवार खुले हैं?", answer: "हाँ" }] },
  ],
};

describe("resolveLanguage", () => {
  it("returns the original for the primary language and unknown translations", () => {
    expect(resolveLanguage(site, "en").business.tagline).toBe("Hot chai");
    expect(resolveLanguage(site, "ta").business.tagline).toBe("Hot chai");
  });

  it("lays translated text over the original", () => {
    const hi = resolveLanguage(setTranslation(site, "hi", hiTranslation), "hi");
    expect(hi.meta?.lang).toBe("hi");
    expect(hi.meta?.title).toBe("चाय अड्डा");
    expect(hi.business.tagline).toBe("गरमा-गरम चाय");
    expect(hi.business.hours?.[0]).toEqual({ day: "रोज़", open: "सुबह 7", close: "रात 11" });
    const hero = hi.sections[0];
    expect(hero.type === "hero" && hero.heading).toBe("गरम चाय");
    expect(hero.type === "hero" && hero.buttonLabel).toBe("मेन्यू देखें");
  });

  it("never lets a translation change facts, photos, links or the business name", () => {
    const hi = resolveLanguage(setTranslation(site, "hi", { ...hiTranslation, business: { ...hiTranslation.business, name: "Fake", phone: "000" } }), "hi");
    expect(hi.business.name).toBe("Chai Adda");
    expect(hi.business.phone).toBe("+91 98765 43210");
    const hero = hi.sections[0];
    expect(hero.type === "hero" && hero.image).toBe("https://example.com/a.jpg");
    expect(hero.type === "hero" && hero.buttonHref).toBe("#menu");
    const menu = hi.sections[1];
    if (menu.type !== "menu") throw new Error("menu expected");
    expect(menu.categories?.[0].items?.[0]).toEqual({ name: "मसाला चाय", price: "₹20", veg: true });
  });

  it("falls back to the original text for sections the translation misses", () => {
    const partial = { ...hiTranslation, sections: [hiTranslation.sections[0]] };
    const hi = resolveLanguage(setTranslation(site, "hi", partial), "hi");
    const faq = hi.sections[2];
    expect(faq.type === "faq" && faq.items?.[0].question).toBe("Open Sunday?");
  });

  it("does not leak the translations object into the rendered content", () => {
    expect(resolveLanguage(setTranslation(site, "hi", hiTranslation), "hi").translations).toBeUndefined();
    expect(resolveLanguage(setTranslation(site, "hi", hiTranslation), "en").translations).toBeUndefined();
  });
});

describe("translations store", () => {
  it("lists available languages, primary first", () => {
    const withHi = setTranslation(setTranslation(site, "ta", hiTranslation), "hi", hiTranslation);
    expect(availableLanguages(withHi)).toEqual(["en", "hi", "ta"]);
    expect(availableLanguages(site)).toEqual(["en"]);
  });

  it("removes a translation", () => {
    const withHi = setTranslation(site, "hi", hiTranslation);
    expect(removeTranslation(withHi, "hi").translations).toBeUndefined();
  });

  it("refuses to translate into the primary language and rejects garbage", () => {
    expect(() => setTranslation(site, "en", hiTranslation)).toThrow();
    expect(() => sanitizeTranslation("nope")).toThrow();
    expect(() => sanitizeTranslation({ meta: {} })).toThrow();
  });

  it("flags a translation as stale only when the source text changes", () => {
    const withHi = setTranslation(site, "hi", hiTranslation);
    expect(isTranslationStale(withHi, "hi")).toBe(false);
    expect(isTranslationStale(mergeContent(withHi, { theme: { primary: "#000000" } }), "hi")).toBe(false);
    expect(isTranslationStale(mergeContent(withHi, { sections: [{ id: "home", heading: "Changed" }] }), "hi")).toBe(true);
    // translating another language must not make the first one stale
    expect(isTranslationStale(setTranslation(withHi, "ta", hiTranslation), "hi")).toBe(false);
  });

  it("survives edits: mergeContent keeps translations", () => {
    const withHi = setTranslation(site, "hi", hiTranslation);
    expect(mergeContent(withHi, { theme: { primary: "#000000" } }).translations?.hi).toBeDefined();
  });

  it("shows the AI text only, without urls, prices or contact details", () => {
    const view = JSON.stringify(translatableView(site));
    expect(view).not.toContain("example.com");
    expect(view).not.toContain("₹20");
    expect(view).not.toContain("98765");
    expect(view).toContain("Masala chai");
  });
});

describe("list helpers", () => {
  it("adds, moves and removes items", () => {
    const added = editList(site, "sections.2.items", { type: "add", item: { question: "Wi-Fi?", answer: "Yes" } });
    const faq = added.sections[2];
    expect(faq.type === "faq" && faq.items?.map((i) => i.question)).toEqual(["Open Sunday?", "Wi-Fi?"]);
    const moved = editList(added, "sections.2.items", { type: "move", from: 1, to: 0 });
    expect((moved.sections[2] as { items?: Array<{ question: string }> }).items?.[0].question).toBe("Wi-Fi?");
    const removed = editList(moved, "sections.2.items", { type: "remove", index: 0 });
    expect((removed.sections[2] as { items?: unknown[] }).items).toHaveLength(1);
  });

  it("creates a missing list", () => {
    const empty = mergeContent(site, { sections: [{ id: "svc", type: "services" }] });
    const index = empty.sections.findIndex((s) => s.id === "svc");
    const ready = ensureList(empty, `sections.${index}.items`);
    expect(editList(ready, `sections.${index}.items`, { type: "add", item: { name: "Catering" } }).sections[index]).toMatchObject({ items: [{ name: "Catering" }] });
  });
});

describe("hidden sections", () => {
  it("keeps the hidden flag", () => {
    const hidden = mergeContent(site, { sections: [{ id: "faq", hidden: true }] });
    expect(hidden.sections[2]).toMatchObject({ id: "faq", hidden: true });
  });
});

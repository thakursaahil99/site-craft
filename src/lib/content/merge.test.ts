import { describe, expect, it } from "vitest";
import { EditPatchSchema, mergeContent, reorderById, replaceSection, setByPath } from "./merge";
import { parseSiteContent } from "./schema";

const base = parseSiteContent({
  meta: { title: "Chai Point", lang: "en" },
  theme: { primary: "#3b2fdb", accent: "#ffb020", font: "sans", style: "minimal" },
  business: { name: "Chai Point", phone: "+91 98765 43210", address: "MG Road" },
  sections: [
    { id: "home", type: "hero", heading: "Best chai in town", image: "https://example.com/a.jpg" },
    { id: "about", type: "about", heading: "Our story", body: "Since morning." },
    { id: "faq", type: "faq", heading: "FAQ", items: [{ question: "Open Sunday?", answer: "Yes" }] },
    { id: "contact", type: "contact", heading: "Visit" },
  ],
});

describe("mergeContent (the /api/edit merge)", () => {
  it("changes only the theme fields provided", () => {
    const next = mergeContent(base, { theme: { primary: "#1f6f4a" } });
    expect(next.theme).toEqual({ primary: "#1f6f4a", accent: "#ffb020", font: "sans", style: "minimal" });
    expect(next.sections).toEqual(base.sections);
    expect(next.business).toEqual(base.business);
  });

  it("partially updates a section by id and keeps other fields (like images)", () => {
    const next = mergeContent(base, { sections: [{ id: "home", heading: "Garam chai, every day" }] });
    const hero = next.sections[0];
    expect(hero.type === "hero" && hero.heading).toBe("Garam chai, every day");
    expect(hero.type === "hero" && hero.image).toBe("https://example.com/a.jpg");
  });

  it("adds new sections before a trailing contact section", () => {
    const next = mergeContent(base, { sections: [{ id: "chat", type: "cta", action: "whatsapp", buttonLabel: "Chat" }] });
    expect(next.sections.map((s) => s.id)).toEqual(["home", "about", "faq", "chat", "contact"]);
  });

  it("can move a new section to the top via sectionOrder", () => {
    const next = mergeContent(base, { sections: [{ id: "chat", type: "cta", action: "whatsapp" }], sectionOrder: ["home", "chat"] });
    expect(next.sections.map((s) => s.id)).toEqual(["home", "chat", "about", "faq", "contact"]);
  });

  it("removes sections", () => {
    const next = mergeContent(base, { removeSectionIds: ["faq"] });
    expect(next.sections.map((s) => s.id)).toEqual(["home", "about", "contact"]);
  });

  it("clears business fields with empty strings or null", () => {
    const next = mergeContent(base, { business: { phone: "", address: null } });
    expect(next.business.phone).toBeUndefined();
    expect(next.business.address).toBeUndefined();
    expect(next.business.name).toBe("Chai Point");
  });

  it("replaces a section whose type changes", () => {
    const next = mergeContent(base, { sections: [{ id: "about", type: "services", items: [{ name: "Catering" }] }] });
    const section = next.sections[1];
    expect(section.type).toBe("services");
    expect("body" in section).toBe(false);
  });

  it("drops invalid values coming from the AI but keeps the rest", () => {
    const next = mergeContent(base, { theme: { primary: "very green", font: "serif" }, sections: [{ id: "x", type: "unknown-type" }] });
    expect(next.theme?.primary).toBeUndefined();
    expect(next.theme?.font).toBe("serif");
    expect(next.sections).toHaveLength(4);
  });

  it("refuses a patch that removes the business name", () => {
    expect(() => mergeContent(base, { business: { name: "" } })).toThrow();
  });

  it("does not mutate the original content", () => {
    const snapshot = structuredClone(base);
    mergeContent(base, { theme: { primary: "#000000" }, removeSectionIds: ["faq"], sections: [{ id: "home", heading: "New" }] });
    expect(base).toEqual(snapshot);
  });

  it("accepts loosely-typed AI patches through EditPatchSchema", () => {
    const patch = EditPatchSchema.parse({ reply: "Done", theme: { primary: "#000000" }, sections: "oops", removeSectionIds: ["faq"] });
    expect(patch.sections).toBeUndefined();
    expect(mergeContent(base, patch).sections).toHaveLength(3);
  });
});

describe("reorderById", () => {
  it("puts listed ids first and keeps the rest in order", () => {
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
    expect(reorderById(items, ["c", "missing", "a"]).map((i) => i.id)).toEqual(["c", "a", "b", "d"]);
  });
});

describe("replaceSection", () => {
  it("keeps id, type and photos when rewriting", () => {
    const next = replaceSection(base, "home", { id: "other", type: "about", heading: "Fresh words", image: "https://evil.example/x.jpg" });
    const hero = next.sections[0];
    expect(hero.id).toBe("home");
    expect(hero.type).toBe("hero");
    expect(hero.type === "hero" && hero.heading).toBe("Fresh words");
    expect(hero.type === "hero" && hero.image).toBe("https://example.com/a.jpg");
  });
});

describe("setByPath (inline editing)", () => {
  it("updates a nested text value", () => {
    const next = setByPath(base, "sections.2.items.0.answer", "Yes, 8am to 9pm");
    const faq = next.sections[2];
    expect(faq.type === "faq" && faq.items?.[0].answer).toBe("Yes, 8am to 9pm");
  });

  it("removes a field set to an empty string", () => {
    const next = setByPath(base, "business.phone", "");
    expect(next.business.phone).toBeUndefined();
  });

  it("throws on an invalid path", () => {
    expect(() => setByPath(base, "sections.9.heading", "x")).toThrow();
  });
});

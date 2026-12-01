import { describe, expect, it } from "vitest";
import { SAMPLE_SITES } from "./samples";
import { parseSiteContent, resolvedTheme, safeParseSiteContent } from "./schema";

describe("SiteContentSchema", () => {
  it("only requires business.name", () => {
    const content = parseSiteContent({ business: { name: "Chai Point" } });
    expect(content.business.name).toBe("Chai Point");
    expect(content.sections).toEqual([]);
  });

  it("rejects content without a business name", () => {
    expect(safeParseSiteContent({ business: {} }).success).toBe(false);
    expect(safeParseSiteContent({ business: { name: "   " } }).success).toBe(false);
    expect(safeParseSiteContent({}).success).toBe(false);
  });

  it("drops unknown and malformed section types", () => {
    const content = parseSiteContent({
      business: { name: "X" },
      sections: [{ type: "hero", heading: "Hi" }, { type: "testimonials", items: [] }, { type: 42 }, null, "text", { type: "about", body: "Story" }],
    });
    expect(content.sections.map((section) => section.type)).toEqual(["hero", "about"]);
  });

  it("assigns unique ids to sections", () => {
    const content = parseSiteContent({ business: { name: "X" }, sections: [{ type: "faq" }, { type: "faq", id: "faq-1" }, { type: "about", id: "About Us!" }] });
    const ids = content.sections.map((section) => section.id);
    expect(new Set(ids).size).toBe(3);
    expect(ids[2]).toBe("about-us");
  });

  it("strips HTML and scripts from text", () => {
    const content = parseSiteContent({ business: { name: "<b>Chai</b> <script>alert(1)</script>Point" }, sections: [{ type: "about", body: "<img src=x onerror=alert(1)>Hello" }] });
    expect(content.business.name).toBe("Chai alert(1)Point");
    const about = content.sections[0];
    expect(about.type === "about" && about.body).toBe("Hello");
  });

  it("drops unsafe links and image URLs instead of failing", () => {
    const content = parseSiteContent({
      business: { name: "X", mapsUrl: "javascript:alert(1)" },
      sections: [{ type: "hero", buttonHref: "javascript:void(0)", image: "data:image/png;base64,xx" }, { type: "cta", buttonHref: "https://wa.me/919999999999" }],
    });
    expect(content.business.mapsUrl).toBeUndefined();
    const [hero, cta] = content.sections;
    expect(hero.type === "hero" && hero.buttonHref).toBeUndefined();
    expect(hero.type === "hero" && hero.image).toBeUndefined();
    expect(cta.type === "cta" && cta.buttonHref).toBe("https://wa.me/919999999999");
  });

  it("keeps valid menu items and the veg flag (accepting isVegetarian)", () => {
    const content = parseSiteContent({
      business: { name: "X" },
      sections: [{ type: "menu", categories: [{ name: "Chai", items: [{ name: "Masala chai", price: "₹20", veg: true }, { name: "Egg roll", isVegetarian: false }, { price: "₹10" }] }] }],
    });
    const menu = content.sections[0];
    if (menu.type !== "menu") throw new Error("expected menu");
    expect(menu.categories?.[0].items).toEqual([
      { name: "Masala chai", price: "₹20", veg: true },
      { name: "Egg roll", veg: false },
    ]);
  });

  it("ignores invalid theme values and falls back to defaults", () => {
    const content = parseSiteContent({ business: { name: "X" }, theme: { primary: "green", accent: "#ABCDEF", font: "comic", style: "bold" } });
    expect(content.theme).toEqual({ accent: "#abcdef", style: "bold" });
    expect(resolvedTheme(content)).toMatchObject({ primary: "#3B2FDB", accent: "#abcdef", font: "sans", style: "bold" });
  });

  it("drops an invalid email but keeps the rest", () => {
    const content = parseSiteContent({ business: { name: "X", email: "not-an-email", phone: "+91 98765 43210" } });
    expect(content.business.email).toBeUndefined();
    expect(content.business.phone).toBe("+91 98765 43210");
  });

  it("parses every sample site", () => {
    for (const sample of SAMPLE_SITES) expect(sample.content.sections.length).toBeGreaterThan(3);
  });
});

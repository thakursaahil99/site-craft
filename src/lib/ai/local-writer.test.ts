import { describe, expect, it } from "vitest";
import { mergeContent } from "@/lib/content/merge";
import { parseSiteContent } from "@/lib/content/schema";
import { localGenerate, quickEdit } from "./local-writer";

const site = parseSiteContent({
  business: { name: "Chai Point", phone: "+91 98765 43210" },
  sections: [
    { id: "home", type: "hero", heading: "Hi" },
    { id: "faq", type: "faq", items: [{ question: "Q?", answer: "A" }] },
    { id: "contact", type: "contact" },
  ],
});

describe("quickEdit", () => {
  it("handles colour requests in English and Hinglish", () => {
    expect(quickEdit(site, "make it green")?.patch.theme?.primary).toBe("#1f6f4a");
    expect(quickEdit(site, "colour green kar do")?.patch.theme?.primary).toBe("#1f6f4a");
    expect(quickEdit(site, "रंग लाल कर दो")?.patch.theme?.primary).toBe("#b42318");
  });

  it("adds a WhatsApp button at the top", () => {
    const result = quickEdit(site, "add WhatsApp button at top");
    expect(result).not.toBeNull();
    const next = mergeContent(site, result!.patch);
    expect(next.sections.map((s) => s.id)).toEqual(["home", "whatsapp", "faq", "contact"]);
  });

  it("asks for a number when there is none", () => {
    const noPhone = parseSiteContent({ business: { name: "X" } });
    const result = quickEdit(noPhone, "add whatsapp button");
    expect(result?.patch).toEqual({});
    expect(result?.reply).toMatch(/number/i);
  });

  it("removes sections", () => {
    const result = quickEdit(site, "remove the FAQ");
    expect(result?.patch.removeSectionIds).toEqual(["faq"]);
  });

  it("returns null for anything nuanced", () => {
    expect(quickEdit(site, "write a warmer about section that mentions our family recipe")).toBeNull();
  });
});

describe("localGenerate", () => {
  it("never invents phone numbers or prices", () => {
    const content = localGenerate({ businessType: "cafe", description: "We are a small cafe called Brew Bros in Pune. We serve cold coffee, sandwiches and maggi." });
    expect(content.business.name).toBe("Brew Bros");
    expect(content.business.phone).toBeUndefined();
    const menu = content.sections.find((s) => s.type === "menu");
    expect(menu?.type === "menu" && menu.categories?.[0].items?.every((item) => item.price === undefined)).toBe(true);
  });

  it("keeps prices the owner said, with clean item names", () => {
    const content = localGenerate({ businessType: "cafe", description: "Chai Adda in Indore. We serve masala chai ₹20, bun maska ₹30. Also samosa 15 rs and kachori 20 rupees." });
    const menu = content.sections.find((s) => s.type === "menu");
    expect(menu?.type === "menu" && menu.categories?.[0].items).toEqual([
      { name: "Masala Chai", price: "₹20" },
      { name: "Bun Maska", price: "₹30" },
      { name: "Samosa", price: "₹15" },
      { name: "Kachori", price: "₹20" },
    ]);
  });

  it("extracts facts the owner gave", () => {
    const content = localGenerate({ businessType: "stay", description: "Hill View Homestay in Manali. Call 98765 43210. Open 9 am to 9 pm." });
    expect(content.business.phone).toBe("+91 98765 43210");
    expect(content.business.hours?.[0]).toMatchObject({ open: "9 am", close: "9 pm" });
    expect(content.sections.some((s) => s.type === "cta")).toBe(true);
  });

  it("writes Hindi when the owner writes in Hindi", () => {
    const content = localGenerate({ businessType: "shop", description: "हमारी किराने की दुकान बहुत पुरानी है" });
    expect(content.meta?.lang).toBe("hi");
  });
});

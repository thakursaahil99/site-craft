import type { BusinessType, SectionType, SiteContent } from "./schema";

export const TEMPLATE_IDS = ["cafe", "stay", "portfolio"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/**
 * A template never changes content. It only decides section order, spacing,
 * typography and how the theme colours are used. Sections are shared.
 */
export type TemplateConfig = {
  id: TemplateId;
  label: string;
  /** Preferred order applied once, when a site is first generated. */
  order: SectionType[];
  hero: "poster" | "immersive" | "editorial";
  /** Must include these when generating, if the facts allow. */
  suggested: SectionType[];
};

export const TEMPLATES: Record<TemplateId, TemplateConfig> = {
  cafe: {
    id: "cafe",
    label: "Café",
    order: ["hero", "about", "menu", "services", "gallery", "hours", "cta", "faq", "rooms", "contact"],
    hero: "poster",
    suggested: ["hero", "about", "menu", "gallery", "hours", "contact"],
  },
  stay: {
    id: "stay",
    label: "Stay",
    order: ["hero", "about", "rooms", "gallery", "services", "cta", "faq", "hours", "menu", "contact"],
    hero: "immersive",
    suggested: ["hero", "about", "rooms", "gallery", "faq", "contact"],
  },
  portfolio: {
    id: "portfolio",
    label: "Portfolio",
    order: ["hero", "about", "services", "gallery", "cta", "faq", "hours", "menu", "rooms", "contact"],
    hero: "editorial",
    suggested: ["hero", "about", "services", "gallery", "contact"],
  },
};

export function templateFor(type: BusinessType): TemplateId {
  switch (type) {
    case "cafe":
    case "shop":
      return "cafe";
    case "stay":
      return "stay";
    default:
      return "portfolio";
  }
}

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && (TEMPLATE_IDS as readonly string[]).includes(value);
}

/** Stable sort of sections by template order. The hero always stays first. */
export function orderSectionsForTemplate<T extends { type: SectionType }>(sections: T[], templateId: TemplateId): T[] {
  const rank = (type: SectionType) => {
    const index = TEMPLATES[templateId].order.indexOf(type);
    return index === -1 ? 99 : index;
  };
  return sections
    .map((section, index) => ({ section, index }))
    .sort((a, b) => rank(a.section.type) - rank(b.section.type) || a.index - b.index)
    .map(({ section }) => section);
}

export function applyTemplateOrder(content: SiteContent, templateId: TemplateId): SiteContent {
  return { ...content, sections: orderSectionsForTemplate(content.sections, templateId) };
}

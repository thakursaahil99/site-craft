import { z } from "zod";
import { isLangCode, LANG_CODES, type LangCode } from "@/lib/i18n/languages";

/**
 * Site content schema — the single source of truth for every SiteCraft website.
 *
 * Parsing is deliberately forgiving so a slightly-off AI response still renders:
 * - every field is optional except `business.name`;
 * - invalid optional values are dropped instead of failing the whole document;
 * - unknown or malformed sections are dropped;
 * - HTML tags are stripped from all text (everything renders as plain text anyway).
 */

export const BUSINESS_TYPES = ["cafe", "stay", "portfolio", "shop", "clinic"] as const;
export const SECTION_TYPES = ["hero", "about", "services", "menu", "gallery", "rooms", "contact", "faq", "cta", "hours"] as const;
export const FONTS = ["sans", "serif", "rounded"] as const;
export const STYLES = ["minimal", "warm", "bold"] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];
export type SectionType = (typeof SECTION_TYPES)[number];

const HEX = /^#[\da-f]{6}$/i;

function cleanText(value: string, max: number) {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

/** Optional plain-text field; overly long text is trimmed, wrong types are dropped. */
const text = (max = 600) =>
  z
    .string()
    .transform((value) => cleanText(value, max))
    .transform((value) => (value.length ? value : undefined))
    .optional()
    .catch(undefined);

const flag = () => z.boolean().optional().catch(undefined);

/** Links a button may point to. Anything else (javascript:, data:, …) is dropped. */
export function isSafeHref(value: string) {
  return /^(https?:\/\/|mailto:|tel:|#[\w-]+$)/i.test(value);
}

/** Images may be https URLs, root-relative paths, or on-device demo photos. */
export function isSafeImageUrl(value: string) {
  return /^(https:\/\/|\/(?!\/)|local-photo:[\w-]+$)/i.test(value) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(value);
}

const href = () =>
  z
    .string()
    .trim()
    .max(2_000)
    .refine(isSafeHref)
    .optional()
    .catch(undefined);

const imageUrl = () =>
  z
    .string()
    .trim()
    .max(2_000)
    .refine(isSafeImageUrl)
    .optional()
    .catch(undefined);

/** Arrays keep only the valid items and never fail the parent object. */
function list<T extends z.ZodType>(item: T, max: number) {
  return z
    .array(z.unknown())
    .transform((values) =>
      values.flatMap((value) => {
        const parsed = item.safeParse(value);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }).slice(0, max),
    )
    .optional()
    .catch(undefined);
}

export const HoursItemSchema = z.object({
  day: text(60),
  open: text(30),
  close: text(30),
  closed: flag(),
  note: text(120),
});

export const ImageSchema = z.object({
  url: z.string().trim().max(2_000).refine(isSafeImageUrl),
  alt: text(200),
  caption: text(200),
});

const PricedItemSchema = z.object({
  name: z.string().transform((value) => cleanText(value, 120)).pipe(z.string().min(1)),
  description: text(300),
  price: text(40),
});

const MenuItemSchema = z.preprocess(
  (value) => {
    // Accept the older `isVegetarian` spelling.
    if (value && typeof value === "object" && "isVegetarian" in value && !("veg" in value)) {
      const { isVegetarian, ...rest } = value as Record<string, unknown>;
      return { ...rest, veg: isVegetarian };
    }
    return value;
  },
  PricedItemSchema.extend({ veg: flag() }),
);

const base = { id: text(60), heading: text(120), /** Hidden sections stay in the CMS but are not shown on the public site. */ hidden: flag() };

export const sectionSchemas = {
  hero: z.object({ ...base, type: z.literal("hero"), subheading: text(240), body: text(400), image: imageUrl(), buttonLabel: text(40), buttonHref: href() }),
  about: z.object({ ...base, type: z.literal("about"), body: text(900), image: imageUrl() }),
  services: z.object({ ...base, type: z.literal("services"), body: text(400), items: list(PricedItemSchema, 24) }),
  menu: z.object({
    ...base,
    type: z.literal("menu"),
    body: text(400),
    categories: list(z.object({ name: text(80), items: list(MenuItemSchema, 60) }), 20),
  }),
  gallery: z.object({ ...base, type: z.literal("gallery"), body: text(300), images: list(ImageSchema, 24) }),
  rooms: z.object({
    ...base,
    type: z.literal("rooms"),
    body: text(400),
    items: list(PricedItemSchema.extend({ image: imageUrl(), amenities: list(z.string().transform((v) => cleanText(v, 40)), 8) }), 12),
  }),
  contact: z.object({ ...base, type: z.literal("contact"), body: text(300) }),
  faq: z.object({
    ...base,
    type: z.literal("faq"),
    items: list(z.object({ question: z.string().transform((v) => cleanText(v, 200)).pipe(z.string().min(1)), answer: text(600) }), 16),
  }),
  cta: z.object({
    ...base,
    type: z.literal("cta"),
    body: text(300),
    buttonLabel: text(40),
    /** whatsapp / call build their link from business details; link uses buttonHref. */
    action: z.enum(["whatsapp", "call", "link", "directions"]).optional().catch(undefined),
    buttonHref: href(),
  }),
  hours: z.object({ ...base, type: z.literal("hours"), body: text(200) }),
} satisfies Record<SectionType, z.ZodType>;

export type SectionOf<T extends SectionType> = z.output<(typeof sectionSchemas)[T]>;
export type SiteSection = { [K in SectionType]: SectionOf<K> }[SectionType];

export function isSectionType(value: unknown): value is SectionType {
  return typeof value === "string" && (SECTION_TYPES as readonly string[]).includes(value);
}

/** Parses one section; returns null for unknown types or malformed data. */
export function parseSection(value: unknown): SiteSection | null {
  if (!value || typeof value !== "object" || !("type" in value) || !isSectionType(value.type)) return null;
  const parsed = sectionSchemas[value.type].safeParse(value);
  return parsed.success ? (parsed.data as SiteSection) : null;
}

export const DEFAULT_THEME = { primary: "#3B2FDB", accent: "#FFB020", font: "sans", style: "minimal" } as const;

export const ThemeSchema = z.object({
  primary: z.string().trim().regex(HEX).transform((v) => v.toLowerCase()).optional().catch(undefined),
  accent: z.string().trim().regex(HEX).transform((v) => v.toLowerCase()).optional().catch(undefined),
  font: z.enum(FONTS).optional().catch(undefined),
  style: z.enum(STYLES).optional().catch(undefined),
});

export const BusinessSchema = z.object({
  name: z.string().transform((value) => cleanText(value, 120)).pipe(z.string().min(1, "Business name is required")),
  type: z.enum(BUSINESS_TYPES).optional().catch(undefined),
  tagline: text(160),
  phone: text(30),
  whatsapp: text(30),
  email: z.string().trim().max(254).pipe(z.email()).optional().catch(undefined),
  address: text(300),
  mapsUrl: href(),
  hours: list(HoursItemSchema, 14),
});

export const MetaSchema = z.object({
  title: text(70),
  description: text(170),
  lang: z.enum(LANG_CODES).optional().catch(undefined),
});

const sectionsField = z
  .array(z.unknown())
  .transform((values) => {
    const seen = new Set<string>();
    return values.flatMap((value, index) => {
      const section = parseSection(value);
      if (!section) return [];
      let id = slugifyId(section.id ?? "") || `${section.type}-${index + 1}`;
      while (seen.has(id)) id = `${id}-${index + 1}`;
      seen.add(id);
      return [{ ...section, id }];
    }).slice(0, 20);
  })
  .catch([]);

type JsonValue = string | number | boolean | null | { [key: string]: JsonValue | undefined } | JsonValue[];

/** Other-language versions of the site text, written by the AI translator. See content/i18n.ts. */
const TranslationsSchema = z
  .record(z.string(), z.object({ at: z.string().max(40).optional().catch(undefined), hash: z.string().max(20).optional().catch(undefined), content: z.unknown() }))
  .transform((record) => Object.fromEntries(Object.entries(record).filter(([code]) => isLangCode(code))) as Partial<Record<LangCode, { at?: string; hash?: string; content?: JsonValue }>>);

export const SiteContentSchema = z.object({
  meta: MetaSchema.optional().catch(undefined),
  translations: TranslationsSchema.optional().catch(undefined),
  theme: ThemeSchema.optional().catch(undefined),
  business: BusinessSchema,
  sections: sectionsField.optional().transform((value) => value ?? []),
});

export type SiteContent = z.output<typeof SiteContentSchema>;
export type SiteTheme = z.output<typeof ThemeSchema>;
export type Business = z.output<typeof BusinessSchema>;
export type HoursItem = z.output<typeof HoursItemSchema>;
export type SiteImage = z.output<typeof ImageSchema>;

/** A section inside parsed content — its id is always set. */
export type ContentSection = SiteContent["sections"][number];

export function slugifyId(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

export function parseSiteContent(value: unknown): SiteContent {
  return SiteContentSchema.parse(value);
}

export function safeParseSiteContent(value: unknown) {
  return SiteContentSchema.safeParse(value);
}

export function resolvedTheme(content: Pick<SiteContent, "theme">) {
  return {
    primary: content.theme?.primary ?? DEFAULT_THEME.primary,
    accent: content.theme?.accent ?? DEFAULT_THEME.accent,
    font: content.theme?.font ?? DEFAULT_THEME.font,
    style: content.theme?.style ?? DEFAULT_THEME.style,
  };
}

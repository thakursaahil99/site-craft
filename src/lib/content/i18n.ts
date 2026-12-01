import { LANG_CODES, type LangCode } from "@/lib/i18n/languages";
import { parseSiteContent, type SiteContent } from "./schema";

/**
 * Multi-language sites.
 *
 * The owner's site is written in a primary language (`meta.lang`). Other languages are stored as
 * `translations[lang]`: a text-only copy of the site produced by the AI translator. At render time
 * the translated TEXT is laid over the original, so photos, prices, phone numbers, links, colours and
 * layout always come from the one source of truth and can never drift or be invented by a translation.
 */

type Rec = Record<string, unknown>;
const isRec = (value: unknown): value is Rec => typeof value === "object" && value !== null && !Array.isArray(value);

/** Keys whose string values are human text and therefore translatable. */
const TEXT_KEYS = new Set(["title", "description", "tagline", "address", "heading", "subheading", "body", "buttonLabel", "name", "question", "answer", "caption", "alt", "note", "day", "open", "close", "amenities"]);

function overlay(base: unknown, translated: unknown, key?: string): unknown {
  if (typeof base === "string") return key && TEXT_KEYS.has(key) && typeof translated === "string" && translated.trim() ? translated : base;
  if (Array.isArray(base)) return base.map((item, index) => overlay(item, Array.isArray(translated) ? translated[index] : undefined, key));
  if (isRec(base)) {
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, overlay(v, isRec(translated) ? translated[k] : undefined, k)]));
  }
  return base;
}

export function stripTranslations(content: SiteContent): SiteContent {
  const { translations: _translations, ...rest } = content;
  void _translations;
  return rest;
}

export function primaryLang(content: SiteContent): LangCode {
  return content.meta?.lang ?? "en";
}

/** Languages this site can be viewed in: the primary one first, then every stored translation. */
export function availableLanguages(content: SiteContent): LangCode[] {
  const primary = primaryLang(content);
  const others = LANG_CODES.filter((code) => code !== primary && isRec(content.translations?.[code]?.content));
  return [primary, ...others];
}

/** The site as it should read in `lang`. Falls back to the original when no translation exists. */
export function resolveLanguage(content: SiteContent, lang: LangCode): SiteContent {
  const plain = stripTranslations(content);
  if (lang === primaryLang(content)) return plain;
  const translated = content.translations?.[lang]?.content;
  if (!isRec(translated)) return plain;

  const bySectionId = new Map<string, Rec>();
  if (Array.isArray(translated.sections)) {
    for (const section of translated.sections) if (isRec(section) && typeof section.id === "string") bySectionId.set(section.id, section);
  }
  const tBusiness = isRec(translated.business) ? translated.business : {};
  const next = {
    meta: { ...(overlay(plain.meta ?? {}, translated.meta) as Rec), lang },
    theme: plain.theme,
    business: {
      ...plain.business,
      tagline: overlay(plain.business.tagline, tBusiness.tagline, "tagline"),
      address: overlay(plain.business.address, tBusiness.address, "address"),
      hours: overlay(plain.business.hours, tBusiness.hours, "hours"),
    },
    sections: plain.sections.map((section) => {
      const match = bySectionId.get(section.id);
      return match && match.type === section.type ? overlay(section, match) : section;
    }),
  };
  // Re-validate so a bad translation can never break the page; fall back to the original text.
  const parsed = parseSiteContentSafe(next);
  return parsed ?? plain;
}

function parseSiteContentSafe(value: unknown): SiteContent | null {
  try {
    return parseSiteContent(value);
  } catch {
    return null;
  }
}

/** What the AI is shown to translate: text fields only (no URLs, images, colours). */
export function translatableView(content: SiteContent): unknown {
  const drop = new Set(["image", "images", "url", "buttonHref", "mapsUrl", "action", "hidden", "theme", "type", "email", "phone", "whatsapp", "price", "amenities_"]);
  const prune = (value: unknown, key?: string): unknown => {
    if (Array.isArray(value)) return value.map((item) => prune(item, key));
    if (isRec(value)) {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([k]) => !drop.has(k) || k === "type")
          .map(([k, v]) => [k, prune(v, k)]),
      );
    }
    return value;
  };
  const plain = stripTranslations(content);
  return prune({
    meta: { title: plain.meta?.title, description: plain.meta?.description },
    business: { tagline: plain.business.tagline, address: plain.business.address, hours: plain.business.hours },
    sections: plain.sections,
  });
}

/** Keeps only what a translation is allowed to carry (text of meta, business and sections). */
export function sanitizeTranslation(raw: unknown): Rec {
  if (!isRec(raw)) throw new Error("Translation is not an object");
  if (!Array.isArray(raw.sections)) throw new Error("Translation has no sections");
  const business = isRec(raw.business) ? raw.business : {};
  return {
    meta: isRec(raw.meta) ? { title: raw.meta.title, description: raw.meta.description } : {},
    business: { tagline: business.tagline, address: business.address, hours: business.hours },
    sections: raw.sections.filter(isRec).map((section) => ({ ...section })),
  };
}

/** Short fingerprint of the text a translation was made from. */
export function textHash(content: SiteContent): string {
  const text = JSON.stringify(translatableView(content));
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/** True when the site text changed after this translation was made (unknown → false). */
export function isTranslationStale(content: SiteContent, lang: LangCode): boolean {
  const saved = content.translations?.[lang]?.hash;
  return Boolean(saved) && saved !== textHash(content);
}

export function setTranslation(content: SiteContent, lang: LangCode, translation: unknown): SiteContent {
  if (lang === primaryLang(content)) throw new Error("That is already the site's main language");
  const next = { ...content, translations: { ...(content.translations ?? {}), [lang]: { at: new Date().toISOString(), hash: textHash(content), content: sanitizeTranslation(translation) } } };
  return parseSiteContent(next);
}

export function removeTranslation(content: SiteContent, lang: LangCode): SiteContent {
  const { [lang]: _removed, ...rest } = content.translations ?? {};
  void _removed;
  return parseSiteContent({ ...content, translations: Object.keys(rest).length ? rest : undefined });
}

import { stripTranslations, translatableView } from "@/lib/content/i18n";
import type { BusinessType, SiteContent } from "@/lib/content/schema";
import { LANG_CODES, LANGUAGES, type LangCode } from "@/lib/i18n/languages";
import { TEMPLATES, templateFor } from "@/lib/content/templates";

export const SYSTEM_RULES = [
  "You are SiteCraft AI, a website content writer for small Indian businesses.",
  "Output ONE JSON object that matches the schema exactly. No code, no HTML, no markdown, no scripts in any field. Plain text only.",
  "Write in simple, friendly language, in the SAME language the owner used. Supported: English, Hindi, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi (write each in its own script). If the owner wrote Hindi in Latin letters (Hinglish) or anything else, write English. Set meta.lang to the ISO code of the language you wrote in.",
  "NEVER invent facts: no fake reviews, testimonials, ratings, awards, prices, phone numbers, emails, addresses, opening hours or years in business. If something wasn't provided, leave it out.",
  "Keep headings under 8 words and paragraphs under 50 words.",
  "Never output image URLs. Photos are added by the app.",
].join("\n");

export const CONTENT_SHAPE = `Schema (every field optional unless marked required):
{
  "meta": { "title": string (<=60 chars), "description": string (<=160 chars), "lang": "${LANG_CODES.join(" | ")}" },
  "theme": { "primary": "#RRGGBB", "accent": "#RRGGBB", "font": "sans" | "serif" | "rounded", "style": "minimal" | "warm" | "bold" },
  "business": { "name": string (REQUIRED), "type": "cafe"|"stay"|"portfolio"|"shop"|"clinic", "tagline": string, "phone": string, "whatsapp": string, "email": string, "address": string, "mapsUrl": string, "hours": [{ "day": string, "open": string, "close": string, "closed": boolean, "note": string }] },
  "sections": [ one of:
    { "id": string, "type": "hero", "heading": string, "subheading": string, "buttonLabel": string, "buttonHref": "#section-id" },
    { "id": string, "type": "about", "heading": string, "body": string },
    { "id": string, "type": "services", "heading": string, "body": string, "items": [{ "name": string, "description": string, "price": string }] },
    { "id": string, "type": "menu", "heading": string, "body": string, "categories": [{ "name": string, "items": [{ "name": string, "description": string, "price": string, "veg": boolean }] }] },
    { "id": string, "type": "gallery", "heading": string, "body": string },
    { "id": string, "type": "rooms", "heading": string, "body": string, "items": [{ "name": string, "description": string, "price": string, "amenities": [string] }] },
    { "id": string, "type": "contact", "heading": string, "body": string },
    { "id": string, "type": "faq", "heading": string, "items": [{ "question": string, "answer": string }] },
    { "id": string, "type": "cta", "heading": string, "body": string, "buttonLabel": string, "action": "whatsapp" | "call" | "directions" | "link", "buttonHref": string },
    { "id": string, "type": "hours", "heading": string, "body": string }
  ]
}
Section ids are short lowercase words like "menu" or "about". Contact and hours sections read phone, address and hours from "business" automatically.
FAQ answers must only use facts the owner gave.`;

export type ExtractedMenu = { categories: Array<{ name?: string; items: Array<{ name: string; description?: string; price?: string; veg?: boolean }> }> };

export function generatePrompt(input: { businessType: BusinessType; description: string; photoCount: number; menu?: ExtractedMenu; repairHint?: string }) {
  const template = TEMPLATES[templateFor(input.businessType)];
  return [
    CONTENT_SHAPE,
    `Business type: ${input.businessType}.`,
    `Include these sections when the facts support them: ${template.suggested.join(", ")}. Always include a hero and a contact section.`,
    "Choose theme colours that suit this kind of business (good contrast on an off-white background). Pick a font and style that match its personality.",
    input.photoCount ? `The owner added ${input.photoCount} photo(s); a gallery section will show them, so include one with a short heading.` : "No photos were added; skip the gallery.",
    input.menu ? `Menu read from the owner's menu photo. Use it for the "menu" section exactly, keeping names and prices as written:\n${JSON.stringify(input.menu)}` : "",
    `The owner's own words about the business:\n"""\n${input.description}\n"""`,
    input.repairHint ? `Your previous answer was invalid: ${input.repairHint}. Fix it and answer again.` : "",
    "Return the complete JSON object now.",
  ].filter(Boolean).join("\n\n");
}

export function editPrompt(content: SiteContent, instruction: string, repairHint?: string) {
  return [
    "You are editing an existing website. Apply the owner's instruction and return ONLY what changed, as JSON:",
    `{
  "reply": string (one short friendly sentence describing what you changed, in the owner's language),
  "theme"?: { only changed theme fields },
  "business"?: { only changed business fields; use "" to clear a field },
  "meta"?: { only changed meta fields },
  "sections"?: [ only new or changed sections. Changed sections keep their "id" and "type"; include only the fields that change. New sections need a new unique "id" and a "type" ],
  "removeSectionIds"?: [ ids of sections to delete ],
  "sectionOrder"?: [ section ids in their new order, only if the order changes ]
}`,
    CONTENT_SHAPE,
    "Keep every fact unless the owner asks to change it. Do not invent facts, prices, numbers or reviews. If the instruction needs a fact you don't have, don't make it up: say so in reply and change nothing.",
    `Current website JSON:\n${JSON.stringify(stripTranslations(content))}`,
    `Owner's instruction: """${instruction}"""`,
    repairHint ? `Your previous answer was invalid: ${repairHint}. Fix it.` : "",
  ].filter(Boolean).join("\n\n");
}

export function rewritePrompt(content: SiteContent, sectionId: string, hint?: string, repairHint?: string) {
  const section = content.sections.find((item) => item.id === sectionId);
  return [
    "Rewrite ONE section of this website so it reads fresher and more inviting. Return only that section as a JSON object with the same id and type.",
    CONTENT_SHAPE,
    "Keep all facts (names, prices, numbers) exactly. Do not add new facts. Do not output image URLs.",
    `Business: ${JSON.stringify(content.business)}`,
    `Section to rewrite:\n${JSON.stringify(section)}`,
    hint ? `Owner's hint: """${hint}"""` : "Keep the same meaning; improve the wording.",
    repairHint ? `Your previous answer was invalid: ${repairHint}. Fix it.` : "",
  ].filter(Boolean).join("\n\n");
}

export const MENU_PROMPT = `Read this menu photo. Extract only what is clearly visible: category names, item names, short descriptions, prices (keep the currency as shown, e.g. "₹120") and veg / non-veg markers (green dot = veg true, red/brown dot = veg false).
Do not guess blurry or hidden text. Return JSON: { "categories": [ { "name": string, "items": [ { "name": string, "description"?: string, "price"?: string, "veg"?: boolean } ] } ] }.
If nothing is readable, return { "categories": [] }.`;

export function translatePrompt(content: SiteContent, target: LangCode, repairHint?: string) {
  const language = LANGUAGES[target];
  return [
    `Translate the text of this website into ${language.name} (${language.native}), written in its own script, in simple, friendly language for ordinary customers.`,
    "Return ONE JSON object with exactly this shape and nothing else:",
    `{ "meta": { "title": string, "description": string }, "business": { "tagline": string, "address": string, "hours": [{ "day": string, "open": string, "close": string, "note": string }] }, "sections": [ the SAME sections, same order, each with its original "id" and "type" and the same structure (same number of items, categories and questions) with ONLY the text translated ] }`,
    "Rules: keep every section id and type exactly. Do not add, remove or reorder sections, items or categories. Do not change numbers, prices, times or phone numbers. Keep brand names, people and place names recognisable (transliterate them if natural). Dish and product names may be transliterated, never invented. Never add facts, reviews or claims that are not in the source. Plain text only: no HTML, no markdown.",
    `Source website (text only):\n${JSON.stringify(translatableView(content))}`,
    repairHint ? `Your previous answer was invalid: ${repairHint}. Fix it.` : "",
  ].filter(Boolean).join("\n\n");
}

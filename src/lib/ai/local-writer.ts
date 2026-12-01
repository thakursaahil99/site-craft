import { findNamedColor } from "@/lib/content/colors";
import type { EditPatch } from "@/lib/content/merge";
import { parseSiteContent, type BusinessType, type SectionType, type SiteContent } from "@/lib/content/schema";
import { detectLang, refineDevanagari } from "@/lib/i18n/languages";

/**
 * Rule-based helpers that need no AI provider:
 * - `quickEdit` handles common, unambiguous edits instantly (colours, fonts, WhatsApp button…),
 *   which saves AI quota and works offline-ish.
 * - `localGenerate` writes a first draft when no AI key is configured (demo mode).
 * Both follow the same rule as the AI: never invent facts.
 */

const DEVANAGARI = /[ऀ-ॿ]/;
const PHONE = /(?:\+?91[\s-]?)?([6-9]\d{4})[\s-]?(\d{5})\b/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const HOURS = /(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|AM|PM|baje)?)\s*(?:to|till|until|-|–|se)\s*(\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|AM|PM|baje)?)/;

export function isHindi(text: string) {
  return DEVANAGARI.test(text);
}

export function extractPhone(text: string) {
  const match = PHONE.exec(text);
  return match ? `+91 ${match[1]} ${match[2]}` : undefined;
}

function extractName(text: string): string | undefined {
  const patterns = [
    /(?:called|named|name is|naam hai|naam)\s+["“']?([A-Z0-9][\w'&.-]*(?:\s+[A-Z0-9&][\w'&.-]*){0,4})/,
    /["“]([^"”]{2,40})["”]/,
    /^(?:hi|hello|namaste)?[,!\s]*(?:we are|this is|i run|we run|i own|my (?:\w+ )?is)?\s*([A-Z][\w'&.-]*(?:\s+(?:[A-Z][\w'&.-]*|&|and|of|the)){0,4})\s+(?:is|hai|was)\b/,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text.trim());
    const value = match?.[1]?.trim().replace(/[.,!]+$/, "");
    if (value && value.length >= 2 && !/^(I|We|My|Our|The|This|It)$/i.test(value)) return value;
  }
  const devanagariName = /(?:नाम|naam)\s+([ऀ-ॿ\s]{2,30}?)\s+(?:है|hai)/.exec(text);
  return devanagariName?.[1]?.trim();
}

function extractPlace(text: string) {
  const match = /\b(?:in|at|near|located in|based in)\s+([A-Z][a-zA-Z]+(?:[\s,]+[A-Z][a-zA-Z]+){0,2})/.exec(text);
  return match?.[1]?.replace(/,\s*$/, "");
}

function extractHours(text: string) {
  const match = HOURS.exec(text);
  if (!match) return undefined;
  const fix = (value: string) => value.replace(/baje/i, "").replace(".", ":").trim();
  const closed = /(monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\s+(?:closed|band|off)/i.exec(text)?.[1];
  return [
    { day: closed ? `Open daily except ${closed[0].toUpperCase()}${closed.slice(1).toLowerCase()}` : "Every day", open: fix(match[1]), close: fix(match[2]) },
  ];
}

/** Picks out "we serve X, Y and Z" lists and "X ₹120" price mentions. Never guesses prices. */
function extractItems(text: string) {
  const items: Array<{ name: string; price?: string }> = [];
  const add = (raw: string, price: string) => {
    const name = cleanItemName(raw);
    if (name.length > 1) items.push({ name: titleCase(name), price: `₹${price}` });
  };
  const priced = /([A-Za-z][A-Za-z' ]{2,32}?)\s*(?:-|:|for|@|at)?\s*(?:₹|rs\.?|inr)\s*(\d{1,6})/gi;
  for (const match of text.matchAll(priced)) add(match[1], match[2]);
  const pricedAfter = /([A-Za-z][A-Za-z' ]{2,32}?)\s+(\d{1,6})\s*(?:rs|rupees|rupaye|₹)/gi;
  for (const match of text.matchAll(pricedAfter)) add(match[1], match[2]);
  if (!items.length) {
    const list = /(?:serve|serving|offer|offering|sell|selling|make|making|have|specialit(?:y|ies) (?:is|are)|famous for|known for)\s+([^.!?\n]{3,200})/i.exec(text);
    if (list) {
      list[1]
        .split(/,|\band\b|\baur\b|&/i)
        .map((part) => part.replace(/\b(fresh|delicious|tasty|best|also|our|the|some|many)\b/gi, "").trim())
        .filter((part) => part.length > 2 && part.length < 40)
        .slice(0, 10)
        .forEach((name) => items.push({ name: titleCase(name) }));
    }
  }
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(item.name.toLowerCase()) && seen.add(item.name.toLowerCase())).slice(0, 16);
}

/** "We serve masala chai" → "masala chai", "and kachori" → "kachori". */
function cleanItemName(value: string) {
  return value
    .trim()
    .replace(/^(?:(?:we|i)\s+)?(?:also\s+)?(?:serve|serving|sell|selling|have|offer|offering|make|making|menu|price|prices)\b[:\s]*/i, "")
    .replace(/^(?:and|aur|also|our|the|a|an|plus)\s+/i, "")
    .trim();
}

function titleCase(value: string) {
  return value.replace(/\s+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function summarize(text: string, maxWords = 48) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const sentence = words.slice(0, maxWords).join(" ");
  return words.length > maxWords ? `${sentence.replace(/[,;:]$/, "")}…` : sentence;
}

type Copy = { tagline: string; hero: string; aboutHeading: string; itemsHeading: string; cta: string; contactHeading: string; galleryHeading: string; hoursHeading: string; button: string };

const COPY: Record<"en" | "hi", Record<BusinessType, Copy>> = {
  en: {
    cafe: { tagline: "Fresh food, warm welcomes.", hero: "Come hungry, leave happy.", aboutHeading: "Our little story", itemsHeading: "On the menu", cta: "Hungry already? Message us.", contactHeading: "Come say hello", galleryHeading: "A peek inside", hoursHeading: "When we're open", button: "See the menu" },
    stay: { tagline: "A calm place to rest and recharge.", hero: "Slow down. You're on holiday.", aboutHeading: "Your home away from home", itemsHeading: "Places to stay", cta: "Planning a trip? Ask us about dates.", contactHeading: "Plan your stay", galleryHeading: "Around the stay", hoursHeading: "Check-in times", button: "Explore rooms" },
    portfolio: { tagline: "Thoughtful work, made with care.", hero: "Work made with care.", aboutHeading: "About me", itemsHeading: "What I do", cta: "Have a project in mind? Let's talk.", contactHeading: "Let's work together", galleryHeading: "Selected work", hoursHeading: "Availability", button: "See my work" },
    shop: { tagline: "Good things, fair prices, friendly service.", hero: "Everything you need, close to home.", aboutHeading: "About our shop", itemsHeading: "What we sell", cta: "Want to check stock? Message us.", contactHeading: "Visit the shop", galleryHeading: "In the shop", hoursHeading: "Shop timings", button: "See products" },
    clinic: { tagline: "Caring, careful, close by.", hero: "Care you can trust.", aboutHeading: "About the clinic", itemsHeading: "Our services", cta: "Need an appointment? Message us.", contactHeading: "Book a visit", galleryHeading: "Our clinic", hoursHeading: "Clinic timings", button: "Our services" },
  },
  hi: {
    cafe: { tagline: "ताज़ा खाना, अपनापन भरा स्वागत।", hero: "भूख लेकर आइए, खुश होकर जाइए।", aboutHeading: "हमारी कहानी", itemsHeading: "मेन्यू", cta: "भूख लगी? हमें मैसेज करें।", contactHeading: "हमसे मिलिए", galleryHeading: "एक झलक", hoursHeading: "खुलने का समय", button: "मेन्यू देखें" },
    stay: { tagline: "आराम और सुकून की जगह।", hero: "थोड़ा रुकिए, छुट्टी का मज़ा लीजिए।", aboutHeading: "घर जैसा ठिकाना", itemsHeading: "कमरे", cta: "यात्रा की योजना? तारीख़ें पूछें।", contactHeading: "अपना स्टे प्लान करें", galleryHeading: "आसपास की झलक", hoursHeading: "चेक-इन समय", button: "कमरे देखें" },
    portfolio: { tagline: "दिल से किया गया काम।", hero: "हर काम में मेहनत और प्यार।", aboutHeading: "मेरे बारे में", itemsHeading: "मैं क्या करता/करती हूँ", cta: "कोई प्रोजेक्ट है? बात करें।", contactHeading: "साथ काम करें", galleryHeading: "चुनिंदा काम", hoursHeading: "उपलब्धता", button: "काम देखें" },
    shop: { tagline: "अच्छा सामान, सही दाम।", hero: "ज़रूरत की हर चीज़, घर के पास।", aboutHeading: "हमारी दुकान", itemsHeading: "हम क्या बेचते हैं", cta: "स्टॉक पूछना है? मैसेज करें।", contactHeading: "दुकान पर आइए", galleryHeading: "दुकान की झलक", hoursHeading: "दुकान का समय", button: "सामान देखें" },
    clinic: { tagline: "भरोसेमंद देखभाल, आपके पास।", hero: "देखभाल जिस पर भरोसा हो।", aboutHeading: "क्लिनिक के बारे में", itemsHeading: "हमारी सेवाएँ", cta: "अपॉइंटमेंट चाहिए? मैसेज करें।", contactHeading: "मिलने आइए", galleryHeading: "हमारा क्लिनिक", hoursHeading: "क्लिनिक का समय", button: "सेवाएँ देखें" },
  },
};

const THEMES: Record<BusinessType, { primary: string; accent: string; font: "sans" | "serif" | "rounded"; style: "minimal" | "warm" | "bold" }> = {
  cafe: { primary: "#5b3a29", accent: "#e9a23b", font: "serif", style: "warm" },
  stay: { primary: "#2f5d50", accent: "#d9a65b", font: "serif", style: "minimal" },
  portfolio: { primary: "#1f1d2b", accent: "#ff6b4a", font: "sans", style: "bold" },
  shop: { primary: "#b4361c", accent: "#ffcf5a", font: "rounded", style: "bold" },
  clinic: { primary: "#0f5f8a", accent: "#5ec2b7", font: "rounded", style: "minimal" },
};

const DEFAULT_NAMES: Record<BusinessType, string> = { cafe: "My Café", stay: "My Homestay", portfolio: "My Studio", shop: "My Shop", clinic: "My Clinic" };

export function localGenerate(input: { businessType: BusinessType; description: string; menuItems?: Array<{ name: string; price?: string; veg?: boolean }> }): SiteContent {
  const { businessType, description } = input;
  const detected = detectLang(description);
  const lang = detected === "hi" ? refineDevanagari(description) : detected;
  // Ready-made headings exist for English and Hindi; other languages keep English headings and the owner's own words.
  const copy = COPY[lang === "hi" ? "hi" : "en"][businessType];
  const name = extractName(description) ?? DEFAULT_NAMES[businessType];
  const phone = extractPhone(description);
  const email = EMAIL.exec(description)?.[0];
  const place = extractPlace(description);
  const hours = extractHours(description);
  const items = input.menuItems?.length ? input.menuItems : extractItems(description);
  const itemType: SectionType = businessType === "cafe" ? "menu" : businessType === "stay" ? "rooms" : "services";

  const sections: Array<Record<string, unknown>> = [
    { id: "home", type: "hero", heading: copy.hero, subheading: place ? `${name} · ${place}` : name, buttonLabel: items.length ? copy.button : undefined, buttonHref: items.length ? `#${itemType}` : undefined },
    { id: "about", type: "about", heading: copy.aboutHeading, body: summarize(description) },
  ];
  if (items.length) {
    if (itemType === "menu") sections.push({ id: "menu", type: "menu", heading: copy.itemsHeading, categories: [{ name: lang === "hi" ? "हमारी ख़ास चीज़ें" : "Favourites", items }] });
    else sections.push({ id: itemType, type: itemType, heading: copy.itemsHeading, items });
  }
  if (hours) sections.push({ id: "hours", type: "hours", heading: copy.hoursHeading });
  if (phone) sections.push({ id: "chat", type: "cta", heading: copy.cta, action: "whatsapp", buttonLabel: lang === "hi" ? "WhatsApp करें" : "Chat on WhatsApp" });
  sections.push({ id: "contact", type: "contact", heading: copy.contactHeading });

  return parseSiteContent({
    meta: { title: place ? `${name} — ${place}` : name, description: summarize(description, 24), lang },
    theme: THEMES[businessType],
    business: { name, type: businessType, tagline: copy.tagline, phone, whatsapp: phone, email, address: place, hours },
    sections,
  });
}

export type QuickEditResult = { patch: EditPatch; reply: string };

const SECTION_WORDS: Array<[RegExp, SectionType]> = [
  [/faq|question|sawal/, "faq"],
  [/gallery|photos|tasveer/, "gallery"],
  [/menu/, "menu"],
  [/hours|timing|samay/, "hours"],
  [/about|kahani|story/, "about"],
  [/services|sevaa?/, "services"],
  [/rooms|kamre/, "rooms"],
];

/** Instant, AI-free handling for simple and unambiguous instructions. Returns null when unsure. */
export function quickEdit(content: SiteContent, instruction: string): QuickEditResult | null {
  const text = instruction.toLowerCase().trim();
  const words = text.split(/\s+/).length;
  if (words > 14) return null;
  const hi = content.meta?.lang === "hi";

  // Colour: "make it green", "colour green kar do", "hara rang".
  const color = findNamedColor(text);
  if (color && (words <= 4 || /(colou?r|rang|theme|make|kar|karo|banao|change|badlo|set)/.test(text)) && !/(button|font|text)/.test(text)) {
    return { patch: { theme: { primary: color.primary, accent: color.accent } }, reply: hi ? "रंग बदल दिया ✨" : "Done — new colours applied ✨" };
  }

  // Font.
  if (/(font|lettering|typography|likhawat)/.test(text)) {
    const font = /(serif|classic|elegant|traditional)/.test(text) ? "serif" : /(round|friendly|soft|cute)/.test(text) ? "rounded" : /(modern|clean|simple|sans)/.test(text) ? "sans" : null;
    if (font) return { patch: { theme: { font } }, reply: hi ? "फ़ॉन्ट बदल दिया" : `Switched to a ${font === "sans" ? "clean modern" : font} font` };
  }

  // Style.
  if (/(style|look|feel|vibe|design)/.test(text)) {
    const style = /(bold|bright|loud|strong)/.test(text) ? "bold" : /(warm|cozy|cosy|homely)/.test(text) ? "warm" : /(minimal|simple|clean|calm)/.test(text) ? "minimal" : null;
    if (style) return { patch: { theme: { style } }, reply: hi ? "लुक बदल दिया" : `Gave it a ${style} look` };
  }

  // Phone / WhatsApp number updates.
  const phone = extractPhone(instruction);
  const wantsWhatsappButton = /whats\s?app/.test(text) && /(button|btn|add|lagao|laga|daal|daalo|jodo|top|upar)/.test(text);
  if (phone && /(phone|number|no\.?|mobile|call|whats\s?app)/.test(text) && !wantsWhatsappButton) {
    const business: Record<string, unknown> = /whats\s?app/.test(text) ? { whatsapp: phone } : { phone, whatsapp: content.business.whatsapp ?? phone };
    return { patch: { business }, reply: hi ? "नंबर अपडेट कर दिया" : "Number updated" };
  }

  // "Add WhatsApp button at top".
  if (wantsWhatsappButton) {
    const number = phone ?? content.business.whatsapp ?? content.business.phone;
    if (!number) return { patch: {}, reply: hi ? "पहले अपना WhatsApp नंबर बताइए, जैसे: 'मेरा WhatsApp 98xxxxxxxx है'" : "Tell me your WhatsApp number first, e.g. “my WhatsApp is 98xxxxxxxx”." };
    const exists = content.sections.find((section) => section.type === "cta" && section.action === "whatsapp");
    const id = exists?.id ?? "whatsapp";
    const top = /(top|upar|start|first|shuru)/.test(text);
    const hero = content.sections.find((section) => section.type === "hero");
    return {
      patch: {
        business: phone ? { whatsapp: phone } : undefined,
        sections: exists ? [] : [{ id, type: "cta", action: "whatsapp", heading: hi ? "WhatsApp पर बात करें" : "Questions? Chat with us", buttonLabel: hi ? "WhatsApp करें" : "Chat on WhatsApp" }],
        sectionOrder: top ? [hero?.id ?? "", id].filter(Boolean) : undefined,
      },
      reply: hi ? "WhatsApp बटन जोड़ दिया" : top ? "Added a WhatsApp button near the top" : "Added a WhatsApp button",
    };
  }

  // Remove a section: "remove the FAQ", "gallery hata do".
  if (/(remove|delete|hide|hata|hatao|nikalo)/.test(text)) {
    for (const [pattern, type] of SECTION_WORDS) {
      if (pattern.test(text)) {
        const ids = content.sections.filter((section) => section.type === type).map((section) => section.id ?? "");
        if (ids.length) return { patch: { removeSectionIds: ids }, reply: hi ? "हटा दिया" : `Removed the ${type} section` };
        return { patch: {}, reply: hi ? "यह सेक्शन पहले से नहीं है।" : `There's no ${type} section on your site.` };
      }
    }
  }

  return null;
}

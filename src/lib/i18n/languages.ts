/** Languages SiteCraft supports for the builder UI, customer sites and voice input. */
export const LANG_CODES = ["en", "hi", "mr", "gu", "bn", "ta", "te", "kn", "ml", "pa"] as const;
export type LangCode = (typeof LANG_CODES)[number];

export const LANGUAGES: Record<LangCode, { name: string; native: string; speech: string }> = {
  en: { name: "English", native: "English", speech: "en-IN" },
  hi: { name: "Hindi", native: "हिन्दी", speech: "hi-IN" },
  mr: { name: "Marathi", native: "मराठी", speech: "mr-IN" },
  gu: { name: "Gujarati", native: "ગુજરાતી", speech: "gu-IN" },
  bn: { name: "Bengali", native: "বাংলা", speech: "bn-IN" },
  ta: { name: "Tamil", native: "தமிழ்", speech: "ta-IN" },
  te: { name: "Telugu", native: "తెలుగు", speech: "te-IN" },
  kn: { name: "Kannada", native: "ಕನ್ನಡ", speech: "kn-IN" },
  ml: { name: "Malayalam", native: "മലയാളം", speech: "ml-IN" },
  pa: { name: "Punjabi", native: "ਪੰਜਾਬੀ", speech: "pa-IN" },
};

export function isLangCode(value: unknown): value is LangCode {
  return typeof value === "string" && (LANG_CODES as readonly string[]).includes(value);
}

const SCRIPTS: Array<[RegExp, LangCode]> = [
  [/[ऀ-ॿ]/g, "hi"], // Devanagari (Hindi; Marathi shares it)
  [/[઀-૿]/g, "gu"],
  [/[ঀ-৿]/g, "bn"],
  [/[஀-௿]/g, "ta"],
  [/[ఀ-౿]/g, "te"],
  [/[ಀ-೿]/g, "kn"],
  [/[ഀ-ൿ]/g, "ml"],
  [/[਀-੿]/g, "pa"],
];

/** Guesses the language from the writing system. Latin text (incl. Hinglish) is treated as English. */
export function detectLang(text: string): LangCode {
  let best: LangCode = "en";
  let bestCount = 0;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  for (const [pattern, code] of SCRIPTS) {
    const count = (text.match(pattern) ?? []).length;
    if (count > bestCount) {
      best = code;
      bestCount = count;
    }
  }
  return bestCount >= 3 && bestCount * 2 >= latin ? best : "en";
}

/** Marathi uses Devanagari too; these common function words tell it apart from Hindi. */
export function refineDevanagari(text: string): LangCode {
  return /(आहे|आहेत|आम्ही|माझे|तुम्ही|मध्ये|नाही)/.test(text) ? "mr" : "hi";
}

export function languageName(code: LangCode) {
  return LANGUAGES[code].name;
}

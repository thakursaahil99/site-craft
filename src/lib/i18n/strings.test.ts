import { describe, expect, it } from "vitest";
import { detectLang, LANG_CODES, LANGUAGES, refineDevanagari } from "./languages";
import { SITE_LABELS } from "./site-labels";
import { translate } from "./strings";
import { GROUP_SIZES, ROWS } from "./rows";
import { ROW_KEYS } from "./strings";
import { CORE_KEYS, MORE_STRINGS } from "./strings-more";

/** Strings that are legitimately identical in every language (brand names, codes). */
const SAME_IN_ALL = new Set(["cms.seo", "c.b.email", "c.f.buttonGoesHint"]);

describe("builder UI languages", () => {
  it("has a complete, aligned row for every extra language", () => {
    for (const code of LANG_CODES.filter((c) => c !== "en" && c !== "hi")) {
      const table = MORE_STRINGS[code];
      expect(table, code).toBeDefined();
      const values = Object.values(table ?? {});
      expect(values.length, code).toBe(53);
      expect(values.every((v) => typeof v === "string" && v.trim().length > 0), code).toBe(true);
    }
  });

  it("keeps rows aligned: the language column really holds that language's text", () => {
    // landing.cta is the 8th value; a shifted row would put something else here.
    expect(translate("mr", "landing.cta")).toBe("मोफत सुरू करा");
    expect(translate("ta", "common.back")).toBe("பின்");
    expect(translate("pa", "cms.languages")).toBe("ਭਾਸ਼ਾਵਾਂ");
    expect(translate("hi", "common.back")).toBe("पीछे");
  });

  it("translates EVERY UI string in all 10 languages (no English fallback left)", () => {
    const sizes = GROUP_SIZES.reduce((sum, n) => sum + n, 0);
    expect(ROW_KEYS.length).toBe(sizes);
    for (const lang of Object.keys(ROWS) as Array<keyof typeof ROWS>) {
      const groups = ROWS[lang];
      expect(groups.map((g) => g.length), lang).toEqual([...GROUP_SIZES]);
      expect(groups.flat().every((v) => typeof v === "string" && v.trim().length > 0), lang).toBe(true);
    }
    for (const lang of LANG_CODES.filter((c) => c !== "en")) {
      const untranslated = [...ROW_KEYS, ...CORE_KEYS].filter((key) => translate(lang, key) === translate("en", key) && !SAME_IN_ALL.has(key));
      expect(untranslated, lang).toEqual([]);
    }
  });

  it("keeps every group aligned with its English keys", () => {
    // first / last key of each group, checked through translate() in a few languages
    expect(translate("mr", "common.cancel")).toBe("रद्द करा");
    expect(translate("mr", "pwa.iosBody")).toContain("Add to Home Screen");
    expect(translate("gu", "g.back")).toBe("પાછળ");
    expect(translate("bn", "sg.6")).toBe("FAQ সরান");
    expect(translate("ta", "landing.examples")).toBe("எடுத்துக்காட்டுகள்");
    expect(translate("te", "fq.5a")).toContain("₹700–1000");
    expect(translate("kn", "c.t.hero")).toBe("ಮೇಲಿನ ಬ್ಯಾನರ್");
    expect(translate("ml", "c.d.days")).toBe("എല്ലാ ദിവസവും");
    expect(translate("pa", "c.f.headline")).toBe("ਮੁੱਖ ਸਿਰਲੇਖ");
    expect(translate("pa", "c.n.hours")).toContain("ਕਾਰੋਬਾਰ ਟੈਬ");
    expect(translate("ta", "c.b.title")).toBe("உங்கள் தொழில்");
    expect(translate("gu", "ed.hoursHint")).toContain("SiteCraft");
    expect(translate("bn", "editor.previewAs")).toBe("এভাবে দেখুন");
    expect(translate("ml", "wizard.previewNote")).toContain("SiteCraft");
    for (const lang of LANG_CODES) expect(translate(lang, "c.n.gallery"), lang).toContain("{n}");
  });

  it("labels every customer-site language", () => {
    for (const code of LANG_CODES) {
      expect(Object.values(SITE_LABELS[code]).every((v) => v.length > 0), code).toBe(true);
      expect(LANGUAGES[code].speech).toMatch(/-IN$/);
    }
  });
});

describe("detectLang", () => {
  it("detects languages from their script", () => {
    expect(detectLang("मेरी दुकान बहुत पुरानी है")).toBe("hi");
    expect(detectLang("எங்கள் கடை மிகவும் பழமையானது")).toBe("ta");
    expect(detectLang("మా దుకాణం చాలా పాతది")).toBe("te");
    expect(detectLang("ನಮ್ಮ ಅಂಗಡಿ ತುಂಬಾ ಹಳೆಯದು")).toBe("kn");
    expect(detectLang("আমাদের দোকান অনেক পুরনো")).toBe("bn");
    expect(detectLang("અમારી દુકાન ખૂબ જૂની છે")).toBe("gu");
    expect(detectLang("ਸਾਡੀ ਦੁਕਾਨ ਬਹੁਤ ਪੁਰਾਣੀ ਹੈ")).toBe("pa");
    expect(detectLang("ഞങ്ങളുടെ കട വളരെ പഴയതാണ്")).toBe("ml");
  });

  it("treats Latin text, including Hinglish, as English", () => {
    expect(detectLang("Mera cafe Indore mein hai, chai bahut achhi hai")).toBe("en");
    expect(detectLang("Our shop is in Pune")).toBe("en");
  });

  it("tells Marathi from Hindi", () => {
    expect(refineDevanagari("आमचे दुकान पुण्यात आहे")).toBe("mr");
    expect(refineDevanagari("हमारी दुकान पुणे में है")).toBe("hi");
  });
});

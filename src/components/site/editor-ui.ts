import type { StringKey } from "@/lib/i18n/strings";

/** Words the visual editor shows on top of the live preview (placeholders, buttons). Public sites don't use them. */
export type EditorUi = {
  tapToAdd: string;
  rewrite: string;
  rewriting: string;
  rewriteAria: string;
  removeAria: string;
  replace: string;
  addCover: string;
  addPhoto: string;
  addRoomPhoto: string;
  headline: string;
  subline: string;
  sectionHeading: string;
  story: string;
  price: string;
  category: string;
  ctaHeading: string;
  buttonText: string;
  contactHint: string;
  hoursHint: string;
};

export const EN_EDITOR_UI: EditorUi = {
  tapToAdd: "Tap to add text",
  rewrite: "Rewrite",
  rewriting: "Rewriting…",
  rewriteAria: "Rewrite this section with AI",
  removeAria: "Remove this section",
  replace: "Replace",
  addCover: "Add a cover photo",
  addPhoto: "Add a photo",
  addRoomPhoto: "Add room photo",
  headline: "Your headline",
  subline: "A short line about you",
  sectionHeading: "Section heading",
  story: "Tell your story",
  price: "Price",
  category: "Category",
  ctaHeading: "Call to action",
  buttonText: "Button text",
  contactHint: "Tell SiteCraft your phone number and address to show them here.",
  hoursHint: "Ask SiteCraft: “we're open 9 am to 9 pm, closed Monday”.",
};

export function makeEditorUi(t: (key: StringKey) => string): EditorUi {
  return {
    tapToAdd: t("ed.tapToAdd"),
    rewrite: t("ed.rewrite"),
    rewriting: t("ed.rewriting"),
    rewriteAria: t("ed.rewriteAria"),
    removeAria: t("ed.removeAria"),
    replace: t("ed.replace"),
    addCover: t("ed.addCover"),
    addPhoto: t("ed.addPhoto"),
    addRoomPhoto: t("ed.addRoomPhoto"),
    headline: t("ed.headline"),
    subline: t("ed.subline"),
    sectionHeading: t("ed.sectionHeading"),
    story: t("ed.story"),
    price: t("ed.price"),
    category: t("ed.category"),
    ctaHeading: t("ed.ctaHeading"),
    buttonText: t("ed.buttonText"),
    contactHint: t("ed.contactHint"),
    hoursHint: t("ed.hoursHint"),
  };
}

"use client";
import { createStore, del, get, set } from "idb-keyval";
import type { BusinessType } from "@/lib/content/schema";
import { isLangCode, type LangCode } from "@/lib/i18n/languages";

/** The new-site wizard is saved to IndexedDB on every step, so nothing is lost offline. */

export type DraftPhoto = { id: string; blob: Blob; name: string; isMenu: boolean };

export type WizardDraft = {
  step: number;
  businessType: BusinessType | null;
  description: string;
  /** Language the owner speaks / writes in (also the language the AI writes the site in). */
  speechLang: LangCode;
  photos: DraftPhoto[];
  /** Generate was tapped while offline — run it when the connection returns. */
  queued: boolean;
  updatedAt: number;
};

const store = typeof indexedDB === "undefined" ? undefined : createStore("sitecraft-drafts", "wizard");
const KEY = "current";

export function emptyDraft(): WizardDraft {
  return { step: 0, businessType: null, description: "", speechLang: "en", photos: [], queued: false, updatedAt: Date.now() };
}

export async function loadDraft(): Promise<WizardDraft | null> {
  if (!store) return null;
  try {
    const saved = (await get<WizardDraft & { speechLang: string }>(KEY, store)) ?? null;
    if (!saved) return null;
    // Older drafts stored a speech code such as "hi-IN".
    const code = saved.speechLang?.split("-")[0];
    return { ...saved, speechLang: isLangCode(code) ? code : "en" };
  } catch {
    return null;
  }
}

export async function saveDraft(draft: WizardDraft) {
  if (!store) return;
  try {
    await set(KEY, { ...draft, updatedAt: Date.now() }, store);
  } catch {
    // Storage can be unavailable in private mode; the wizard still works in memory.
  }
}

export async function clearDraft() {
  if (!store) return;
  await del(KEY, store).catch(() => undefined);
}

export function draftHasContent(draft: WizardDraft | null) {
  return Boolean(draft && (draft.businessType || draft.description.trim() || draft.photos.length));
}

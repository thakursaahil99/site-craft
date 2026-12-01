"use client";
import { useCallback, useSyncExternalStore } from "react";
import { isLangCode, type LangCode } from "./languages";
import { LANG_COOKIE, translate, type StringKey } from "./strings";

function readCookie(): LangCode {
  const match = document.cookie.split("; ").find((part) => part.startsWith(`${LANG_COOKIE}=`));
  const value = match?.split("=")[1];
  return isLangCode(value) ? value : "en";
}

const subscribe = () => () => undefined;

/**
 * Translator for screens that live outside the app providers (offline page, error and 404 pages,
 * the demo preview). It reads the saved language cookie, so it renders English first and switches on hydrate.
 */
export function useUiText() {
  const lang = useSyncExternalStore(subscribe, readCookie, () => "en" as LangCode);
  const t = useCallback((key: StringKey) => translate(lang, key), [lang]);
  return { t, lang };
}

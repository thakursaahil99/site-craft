import "server-only";
import { cookies } from "next/headers";
import { isDemoMode } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { isLangCode } from "./languages";
import { LANG_COOKIE, type Lang } from "./strings";

export async function getLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLangCode(value) ? value : "en";
}

/** Language + who is signed in, for the builder and marketing layouts. */
export async function getShell() {
  const [lang, user] = await Promise.all([getLang(), getCurrentUser().catch(() => null)]);
  return { lang, user, session: { mode: isDemoMode ? ("demo" as const) : ("cloud" as const), email: user?.email ?? null } };
}

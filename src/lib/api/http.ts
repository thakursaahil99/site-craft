import "server-only";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { z } from "zod";
import type { SiteContent } from "@/lib/content/schema";
import { isSupabaseConfigured } from "@/lib/env";
import { SITE_COLUMNS, toSiteRecord } from "@/lib/sites/server";
import type { SiteRecord } from "@/lib/sites/types";
import { adminConfigured, getAdminSupabase } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

type Admin = ReturnType<typeof getAdminSupabase>;

export const AI_DAILY_LIMIT = Math.min(100, Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 30));

export function fail(status: number, error: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status });
}

/** Parses and validates a JSON body with Zod. */
export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<{ data: z.output<S> } | { response: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: fail(400, "Please send a valid request.") };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return { response: fail(400, parsed.error.issues[0]?.message ?? "Some details are missing.", { issues: parsed.error.issues.slice(0, 5) }) };
  }
  return { data: parsed.data };
}

/** Requires a signed-in user and the server key. Returns the service client scoped by the caller. */
export async function requireUser(): Promise<{ userId: string; admin: Admin } | { response: NextResponse }> {
  if (!isSupabaseConfigured) return { response: fail(503, "Sign-in is not set up on this server yet (demo mode).") };
  if (!adminConfigured()) return { response: fail(503, "The server database key is missing. Add SUPABASE_SERVICE_ROLE_KEY.") };
  const user = await getCurrentUser().catch(() => null);
  if (!user) return { response: fail(401, "Please sign in again.") };
  return { userId: user.id, admin: getAdminSupabase() };
}

/** Atomically reserves one AI call for today. */
export async function reserveAiCall(admin: Admin, userId: string): Promise<NextResponse | null> {
  const { data, error } = await admin.rpc("reserve_ai_call", { p_user_id: userId, p_daily_limit: AI_DAILY_LIMIT });
  if (error) return fail(503, "Couldn't check today's AI limit. Have all database migrations been applied?");
  if (data !== true) {
    return fail(429, `You've used all ${AI_DAILY_LIMIT} free AI requests for today. They reset tomorrow — your site is safe and you can still edit text by tapping it.`, { code: "ai_limit" });
  }
  return null;
}

/** Gives a call back after a provider failure, so errors don't eat the quota. */
export async function releaseAiCall(admin: Admin, userId: string) {
  await admin.rpc("release_ai_call", { p_user_id: userId }).then(
    () => undefined,
    () => undefined,
  );
}

export async function loadOwnedSite(admin: Admin, userId: string, siteId: string): Promise<SiteRecord | null> {
  const [{ data }, { data: version }] = await Promise.all([
    admin.from("sites").select(SITE_COLUMNS).eq("id", siteId).eq("owner_id", userId).maybeSingle(),
    admin.from("site_versions").select("parent_version_id").eq("site_id", siteId).eq("is_current", true).maybeSingle(),
  ]);
  const parent = (version as { parent_version_id?: string | null } | null)?.parent_version_id;
  return toSiteRecord(data, Boolean(parent));
}

/** Saves content as a new version (keeps the undo chain) and refreshes the public page. */
export async function commitRevision(admin: Admin, userId: string, site: SiteRecord, content: SiteContent, note: string): Promise<SiteRecord | null> {
  const { data: revision, error } = await admin.rpc("commit_site_revision", {
    p_site_id: site.id,
    p_owner_id: userId,
    p_content: content,
    p_theme: content.theme ?? {},
    p_note: note,
  });
  if (error || !revision) return null;
  if (site.status === "published") revalidateSite(site.slug);
  return loadOwnedSite(admin, userId, site.id);
}

export function revalidateSite(slug: string) {
  try {
    revalidatePath(`/s/${slug}`);
    revalidatePath("/sitemap.xml");
  } catch {
    // Revalidation is best-effort.
  }
}

export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

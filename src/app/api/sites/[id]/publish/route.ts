import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, isUuid, loadOwnedSite, readJson, requireUser, revalidateSite } from "@/lib/api/http";
import { getSampleSite } from "@/lib/content/samples";
import { normalizeDomain, SLUG_ERRORS, validateSlug } from "@/lib/content/slug";
import { publicSiteUrl } from "@/lib/env";

export const runtime = "nodejs";

const Body = z.object({ slug: z.string().max(60), customDomain: z.string().max(253).optional() });

/** Publishes the site at <slug>.<domain> (and optionally a custom domain). Instant: no build. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { userId, admin } = auth;
  const body = await readJson(request, Body);
  if ("response" in body) return body.response;

  const check = validateSlug(body.data.slug);
  if (!check.ok) return fail(400, SLUG_ERRORS[check.reason], { code: check.reason });
  let customDomain: string | null = null;
  if (body.data.customDomain?.trim()) {
    customDomain = normalizeDomain(body.data.customDomain);
    if (!customDomain) return fail(400, "Enter a domain like mycafe.in");
  }

  const site = await loadOwnedSite(admin, userId, id);
  if (!site) return fail(404, "Site not found.");

  const { data: taken } = await admin.from("sites").select("id").eq("slug", check.slug).neq("id", id).maybeSingle();
  if (taken || getSampleSite(check.slug)) return fail(409, "That address is taken. Try adding your area, like “-indiranagar”.", { code: "taken" });
  if (customDomain) {
    const { data: domainTaken } = await admin.from("sites").select("id").eq("custom_domain", customDomain).neq("id", id).maybeSingle();
    if (domainTaken) return fail(409, "That domain is already connected to another site.");
  }

  const { error } = await admin
    .from("sites")
    .update({ slug: check.slug, custom_domain: customDomain, status: "published" })
    .eq("id", id)
    .eq("owner_id", userId);
  if (error) return fail(error.code === "23505" ? 409 : 500, error.code === "23505" ? "That address was just taken. Try another." : "Couldn't publish right now.");

  if (site.slug !== check.slug) revalidateSite(site.slug);
  revalidateSite(check.slug);
  const updated = await loadOwnedSite(admin, userId, id);
  return NextResponse.json({ site: updated, url: publicSiteUrl(check.slug, customDomain) });
}

/** Takes the site offline (back to draft). */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { userId, admin } = auth;
  const site = await loadOwnedSite(admin, userId, id);
  if (!site) return fail(404, "Site not found.");
  await admin.from("sites").update({ status: "draft" }).eq("id", id).eq("owner_id", userId);
  revalidateSite(site.slug);
  return NextResponse.json({ site: await loadOwnedSite(admin, userId, id) });
}

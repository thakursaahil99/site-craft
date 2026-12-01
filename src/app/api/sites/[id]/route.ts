import { NextResponse } from "next/server";
import { z } from "zod";
import { commitRevision, fail, isUuid, loadOwnedSite, readJson, requireUser, revalidateSite } from "@/lib/api/http";
import { safeParseSiteContent } from "@/lib/content/schema";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const site = await loadOwnedSite(auth.admin, auth.userId, id);
  return site ? NextResponse.json({ site }) : fail(404, "Site not found.");
}

const Body = z.object({ content: z.unknown(), note: z.string().trim().max(120).optional() });

/** Saves manual edits (inline text, photo swaps). Every save is a new version for undo. */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson(request, Body);
  if ("response" in body) return body.response;
  const content = safeParseSiteContent(body.data.content);
  if (!content.success) return fail(400, "Your business needs a name.");

  const site = await loadOwnedSite(auth.admin, auth.userId, id);
  if (!site) return fail(404, "Site not found.");
  const saved = await commitRevision(auth.admin, auth.userId, site, content.data, body.data.note ?? "Edited text");
  return saved ? NextResponse.json({ site: saved }) : fail(500, "Couldn't save. Please try again.");
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const site = await loadOwnedSite(auth.admin, auth.userId, id);
  if (!site) return fail(404, "Site not found.");

  const { data: media } = await auth.admin.from("media").select("storage_path").eq("site_id", id).eq("owner_id", auth.userId);
  const paths = ((media ?? []) as Array<{ storage_path: string }>).map((row) => row.storage_path);
  if (paths.length) await auth.admin.storage.from("business-media").remove(paths);
  await auth.admin.from("sites").delete().eq("id", id).eq("owner_id", auth.userId);
  if (site.status === "published") revalidateSite(site.slug);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { fail, isUuid, loadOwnedSite, requireUser, revalidateSite } from "@/lib/api/http";

export const runtime = "nodejs";

/** Restores the previous version. History is kept, so undo can be repeated. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { userId, admin } = auth;

  const { data, error } = await admin.rpc("undo_site_revision", { p_site_id: id, p_owner_id: userId });
  if (error) return fail(500, "Couldn't undo right now.");
  if (!data) return fail(409, "Nothing left to undo.");
  const site = await loadOwnedSite(admin, userId, id);
  if (!site) return fail(404, "Site not found.");
  if (site.status === "published") revalidateSite(site.slug);
  return NextResponse.json({ site });
}

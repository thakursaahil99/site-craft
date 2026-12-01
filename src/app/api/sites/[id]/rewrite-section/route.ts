import { NextResponse } from "next/server";
import { z } from "zod";
import { rewriteSiteSection } from "@/lib/ai/service";
import { commitRevision, fail, isUuid, loadOwnedSite, readJson, releaseAiCall, requireUser, reserveAiCall } from "@/lib/api/http";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ sectionId: z.string().min(1).max(60), hint: z.string().trim().max(300).optional() });

/** Regenerates the wording of one section, keeping its facts and photos. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { userId, admin } = auth;
  const body = await readJson(request, Body);
  if ("response" in body) return body.response;

  const site = await loadOwnedSite(admin, userId, id);
  if (!site) return fail(404, "Site not found.");
  if (!site.content.sections.some((section) => section.id === body.data.sectionId)) return fail(404, "That section no longer exists.");

  const limited = await reserveAiCall(admin, userId);
  if (limited) return limited;
  try {
    const { content } = await rewriteSiteSection(site.content, body.data.sectionId, body.data.hint);
    const saved = await commitRevision(admin, userId, site, content, "Rewrote a section");
    if (!saved) return fail(500, "Couldn't save the new wording.");
    return NextResponse.json({ site: saved });
  } catch {
    await releaseAiCall(admin, userId);
    return fail(502, "Couldn't rewrite that section right now. Please try again.");
  }
}

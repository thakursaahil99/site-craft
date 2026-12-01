import { NextResponse } from "next/server";
import { z } from "zod";
import { quickEdit } from "@/lib/ai/local-writer";
import { editSite } from "@/lib/ai/service";
import { commitRevision, fail, isUuid, loadOwnedSite, readJson, releaseAiCall, requireUser, reserveAiCall } from "@/lib/api/http";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  siteId: z.string().refine(isUuid, "Unknown site."),
  instruction: z.string().trim().min(2, "Tell SiteCraft what to change.").max(800),
});

/** Chat edit: "make it green", "add WhatsApp button at top". The AI returns only the changed parts. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { userId, admin } = auth;
  const body = await readJson(request, Body);
  if ("response" in body) return body.response;

  const site = await loadOwnedSite(admin, userId, body.data.siteId);
  if (!site) return fail(404, "Site not found.");

  // Simple edits are handled instantly without spending an AI call.
  const usesAi = !quickEdit(site.content, body.data.instruction);
  if (usesAi) {
    const limited = await reserveAiCall(admin, userId);
    if (limited) return limited;
  }

  let result: Awaited<ReturnType<typeof editSite>>;
  try {
    result = await editSite(site.content, body.data.instruction);
  } catch {
    if (usesAi) await releaseAiCall(admin, userId);
    return fail(502, "I couldn't make that change just now. Try saying it a little differently.");
  }
  if (!result.changed) return NextResponse.json({ site, reply: result.reply, changed: false });

  const saved = await commitRevision(admin, userId, site, result.content, `Chat: ${body.data.instruction.slice(0, 120)}`);
  if (!saved) return fail(500, "The change was made but couldn't be saved. Please try again.");
  return NextResponse.json({ site: saved, reply: result.reply, changed: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { aiConfigured } from "@/lib/ai/providers";
import { translateSite } from "@/lib/ai/service";
import { commitRevision, fail, isUuid, loadOwnedSite, readJson, releaseAiCall, requireUser, reserveAiCall } from "@/lib/api/http";
import { LANG_CODES, LANGUAGES } from "@/lib/i18n/languages";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ lang: z.enum(LANG_CODES, { message: "Choose a supported language." }) });

/** Translates the whole site into one more language and stores it with the site. */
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
  if (!aiConfigured()) return fail(503, "Translating needs an AI key on the server (GEMINI_API_KEY or GROQ_API_KEY).");

  const limited = await reserveAiCall(admin, userId);
  if (limited) return limited;
  try {
    const { content } = await translateSite(site.content, body.data.lang);
    const saved = await commitRevision(admin, userId, site, content, `Translated to ${LANGUAGES[body.data.lang].name}`);
    if (!saved) return fail(500, "The translation was written but couldn't be saved.");
    return NextResponse.json({ site: saved });
  } catch (error) {
    await releaseAiCall(admin, userId);
    if (error instanceof Error && /already written/.test(error.message)) return fail(400, error.message);
    return fail(502, "Couldn't translate right now. Please try again in a minute.");
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { quickEdit } from "@/lib/ai/local-writer";
import { aiConfigured } from "@/lib/ai/providers";
import { editSite, generateSite, rewriteSiteSection, translateSite } from "@/lib/ai/service";
import { AI_DAILY_LIMIT, fail, readJson } from "@/lib/api/http";
import { BUSINESS_TYPES, safeParseSiteContent } from "@/lib/content/schema";
import { isSupabaseConfigured } from "@/lib/env";
import { LANG_CODES } from "@/lib/i18n/languages";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Demo mode (no Supabase configured): stateless AI endpoint. The site lives in the
 * browser's IndexedDB, so the client sends the current content with each request.
 * Disabled automatically once Supabase is configured.
 */

const Image = z.object({ mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]), base64: z.string().max(7_000_000) });

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
    businessType: z.enum(BUSINESS_TYPES),
    description: z.string().trim().min(10, "Tell us a little more about your business (at least a sentence).").max(4000),
    images: z.array(Image).max(3).default([]),
    menuImage: Image.optional(),
  }),
  z.object({ action: z.literal("edit"), content: z.unknown(), instruction: z.string().trim().min(2).max(800) }),
  z.object({ action: z.literal("translate"), content: z.unknown(), lang: z.enum(LANG_CODES) }),
  z.object({ action: z.literal("rewrite"), content: z.unknown(), sectionId: z.string().min(1).max(60), hint: z.string().max(300).optional() }),
]);

const usage = new Map<string, { day: string; count: number }>();

function takeCall(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const day = new Date().toISOString().slice(0, 10);
  const entry = usage.get(ip);
  const count = entry?.day === day ? entry.count : 0;
  if (count >= AI_DAILY_LIMIT) return false;
  usage.set(ip, { day, count: count + 1 });
  return true;
}

export async function POST(request: Request) {
  if (isSupabaseConfigured) return fail(404, "Not found");
  const body = await readJson(request, Body);
  if ("response" in body) return body.response;
  const input = body.data;

  if (input.action === "generate") {
    if (aiConfigured() && !takeCall(request)) return fail(429, `You've used all ${AI_DAILY_LIMIT} free AI requests for today. They reset tomorrow.`, { code: "ai_limit" });
    try {
      const result = await generateSite({ businessType: input.businessType, description: input.description, images: input.images, menuImage: input.menuImage });
      return NextResponse.json(result);
    } catch {
      return fail(502, "Our AI is busy right now. Please try again in a minute — your details are saved.");
    }
  }

  const content = safeParseSiteContent(input.content);
  if (!content.success) return fail(400, "That site looks damaged. Try reloading.");

  if (input.action === "edit") {
    if (aiConfigured() && !quickEdit(content.data, input.instruction) && !takeCall(request)) return fail(429, `You've used all ${AI_DAILY_LIMIT} free AI requests for today.`, { code: "ai_limit" });
    try {
      return NextResponse.json(await editSite(content.data, input.instruction));
    } catch {
      return fail(502, "I couldn't make that change just now. Try saying it a little differently.");
    }
  }

  if (input.action === "translate") {
    if (!aiConfigured()) return fail(503, "Translating needs an AI key (GEMINI_API_KEY or GROQ_API_KEY) in .env.local.");
    if (!takeCall(request)) return fail(429, `You've used all ${AI_DAILY_LIMIT} free AI requests for today.`, { code: "ai_limit" });
    try {
      return NextResponse.json(await translateSite(content.data, input.lang));
    } catch {
      return fail(502, "Couldn't translate right now. Please try again in a minute.");
    }
  }

  if (!aiConfigured()) return fail(503, "Rewriting needs an AI key (GEMINI_API_KEY or GROQ_API_KEY) in .env.local.");
  if (!takeCall(request)) return fail(429, `You've used all ${AI_DAILY_LIMIT} free AI requests for today.`, { code: "ai_limit" });
  try {
    return NextResponse.json(await rewriteSiteSection(content.data, input.sectionId, input.hint));
  } catch {
    return fail(502, "Couldn't rewrite that section right now. Please try again.");
  }
}

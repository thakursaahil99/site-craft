import { NextResponse } from "next/server";
import { z } from "zod";
import { generateSite } from "@/lib/ai/service";
import { AiError, type AiImage } from "@/lib/ai/providers";
import { commitRevision, fail, readJson, releaseAiCall, requireUser, reserveAiCall } from "@/lib/api/http";
import { placePhotos } from "@/lib/content/photos";
import { BUSINESS_TYPES } from "@/lib/content/schema";
import { draftSlug } from "@/lib/content/slug";
import { templateFor } from "@/lib/content/templates";
import { SITE_COLUMNS, toSiteRecord } from "@/lib/sites/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z
  .object({
    businessType: z.enum(BUSINESS_TYPES, { message: "Pick a business type." }),
    description: z.string().trim().min(10, "Tell us a little more about your business (at least a sentence).").max(4000),
    photoIds: z.array(z.uuid()).max(8).default([]),
    menuPhotoId: z.uuid().optional(),
  })
  .strict();

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

type MediaRow = { id: string; storage_path: string; alt_text: string | null };

/** Creates a draft site from the owner's words and photos. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { userId, admin } = auth;

  const body = await readJson(request, Body);
  if ("response" in body) return body.response;
  const input = body.data;
  const allPhotoIds = [...new Set([...input.photoIds, ...(input.menuPhotoId ? [input.menuPhotoId] : [])])];

  // Only the owner's own, not-yet-used uploads may be used.
  let rows: MediaRow[] = [];
  if (allPhotoIds.length) {
    const { data, error } = await admin.from("media").select("id, storage_path, alt_text").eq("owner_id", userId).is("site_id", null).in("id", allPhotoIds);
    if (error) return fail(500, "Couldn't load your photos. Please try again.");
    rows = (data ?? []) as MediaRow[];
    if (rows.length !== allPhotoIds.length) return fail(400, "Some photos are missing. Please add them again.");
  }

  const limited = await reserveAiCall(admin, userId);
  if (limited) return limited;

  async function download(row: MediaRow): Promise<AiImage | null> {
    const { data } = await admin.storage.from("business-media").download(row.storage_path);
    if (!data || data.size > MAX_BYTES || !IMAGE_TYPES.has(data.type)) return null;
    return { mimeType: data.type, base64: Buffer.from(await data.arrayBuffer()).toString("base64") };
  }

  const sitePhotos = rows.filter((row) => row.id !== input.menuPhotoId);
  const menuRow = rows.find((row) => row.id === input.menuPhotoId);

  let generated: Awaited<ReturnType<typeof generateSite>>;
  try {
    const [menuImage, ...contextImages] = await Promise.all([menuRow ? download(menuRow) : Promise.resolve(null), ...sitePhotos.slice(0, 3).map(download)]);
    generated = await generateSite({
      businessType: input.businessType,
      description: input.description,
      images: contextImages.filter((image): image is AiImage => Boolean(image)),
      menuImage: menuImage ?? undefined,
    });
  } catch (error) {
    await releaseAiCall(admin, userId);
    const message =
      error instanceof AiError && error.code === "not_configured"
        ? "AI isn't set up on the server yet."
        : "Our AI is busy right now. Please try again in a minute — your details are saved.";
    return fail(502, message);
  }

  const publicUrl = (path: string) => admin.storage.from("business-media").getPublicUrl(path).data.publicUrl;
  const content = placePhotos(
    generated.content,
    sitePhotos.map((row) => ({ url: publicUrl(row.storage_path), alt: row.alt_text ?? undefined })),
  );

  const { data: inserted, error: insertError } = await admin
    .from("sites")
    .insert({
      owner_id: userId,
      slug: draftSlug(content.business.name),
      business_type: input.businessType,
      template_id: templateFor(input.businessType),
      content,
      theme: content.theme ?? {},
      status: "draft",
    })
    .select(SITE_COLUMNS)
    .single();
  const site = toSiteRecord(inserted);
  if (insertError || !site) return fail(500, "Your site was written but couldn't be saved. Please try again.");

  const saved = await commitRevision(admin, userId, site, content, "First draft by SiteCraft AI");
  if (!saved) {
    await admin.from("sites").delete().eq("id", site.id).eq("owner_id", userId);
    return fail(500, "Couldn't save the first version. Please try again.");
  }
  if (allPhotoIds.length) await admin.from("media").update({ site_id: site.id }).eq("owner_id", userId).in("id", allPhotoIds);

  return NextResponse.json({ site: saved, provider: generated.provider, menuRead: generated.menuRead }, { status: 201 });
}

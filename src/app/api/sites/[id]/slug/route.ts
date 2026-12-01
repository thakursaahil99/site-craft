import { NextResponse } from "next/server";
import { fail, isUuid, requireUser } from "@/lib/api/http";
import { getSampleSite } from "@/lib/content/samples";
import { SLUG_ERRORS, validateSlug } from "@/lib/content/slug";

export const runtime = "nodejs";

/** Live availability check while the owner types a web address. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "Site not found.");
  const auth = await requireUser();
  if ("response" in auth) return auth.response;

  const check = validateSlug(new URL(request.url).searchParams.get("slug") ?? "");
  if (!check.ok) return NextResponse.json({ available: false, message: SLUG_ERRORS[check.reason] });
  if (getSampleSite(check.slug)) return NextResponse.json({ available: false, message: "That address is taken." });
  const { data } = await auth.admin.from("sites").select("id").eq("slug", check.slug).neq("id", id).maybeSingle();
  return NextResponse.json(data ? { available: false, message: "That address is taken." } : { available: true, slug: check.slug });
}

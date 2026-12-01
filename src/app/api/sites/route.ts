import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/http";
import { SITE_COLUMNS, toSiteRecord } from "@/lib/sites/server";
import type { SiteRecord } from "@/lib/sites/types";

export const runtime = "nodejs";

/** The signed-in owner's sites, newest first. */
export async function GET() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { data, error } = await auth.admin.from("sites").select(SITE_COLUMNS).eq("owner_id", auth.userId).order("updated_at", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: "Couldn't load your sites." }, { status: 500 });
  const sites = (data ?? []).map((row) => toSiteRecord(row)).filter((site): site is SiteRecord => site !== null);
  return NextResponse.json({ sites });
}

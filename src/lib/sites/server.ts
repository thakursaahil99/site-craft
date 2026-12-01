import "server-only";
import { z } from "zod";
import { getSampleSite } from "@/lib/content/samples";
import { BUSINESS_TYPES, safeParseSiteContent, type SiteContent } from "@/lib/content/schema";
import { isTemplateId, templateFor, type TemplateId } from "@/lib/content/templates";
import { adminConfigured, getAdminSupabase } from "@/lib/supabase/admin";
import type { SiteRecord } from "./types";

export const SITE_COLUMNS = "id, owner_id, slug, business_type, template_id, content, status, custom_domain, created_at, updated_at";

const SiteRow = z.object({
  id: z.string(),
  owner_id: z.string(),
  slug: z.string(),
  business_type: z.enum(BUSINESS_TYPES),
  template_id: z.string(),
  content: z.unknown(),
  status: z.enum(["draft", "published"]),
  custom_domain: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type SiteRow = z.infer<typeof SiteRow>;

export function toSiteRecord(raw: unknown, canUndo = false): SiteRecord | null {
  const row = SiteRow.safeParse(raw);
  if (!row.success) return null;
  const content = safeParseSiteContent(row.data.content);
  if (!content.success) return null;
  return {
    id: row.data.id,
    slug: row.data.slug,
    businessType: row.data.business_type,
    templateId: isTemplateId(row.data.template_id) ? row.data.template_id : templateFor(row.data.business_type),
    content: content.data,
    status: row.data.status,
    customDomain: row.data.custom_domain,
    createdAt: row.data.created_at,
    updatedAt: row.data.updated_at,
    canUndo,
  };
}

export type PublicSite = { slug: string; templateId: TemplateId; content: SiteContent; customDomain: string | null; updatedAt?: string };

/** Published site by slug: samples first, then Supabase (server-side service query only). */
export async function getPublishedSite(slug: string): Promise<PublicSite | null> {
  const sample = getSampleSite(slug);
  if (sample) return { slug, templateId: sample.templateId, content: sample.content, customDomain: null };
  if (!adminConfigured() || !/^[a-z0-9-]{2,48}$/.test(slug)) return null;
  const { data } = await getAdminSupabase().from("sites").select(SITE_COLUMNS).eq("slug", slug).eq("status", "published").maybeSingle();
  const site = toSiteRecord(data);
  return site ? { slug: site.slug, templateId: site.templateId, content: site.content, customDomain: site.customDomain, updatedAt: site.updatedAt } : null;
}

export async function getPublishedSiteByDomain(host: string): Promise<PublicSite | null> {
  if (!adminConfigured()) return null;
  const domain = host.toLowerCase().replace(/^www\./, "");
  const { data } = await getAdminSupabase()
    .from("sites")
    .select(SITE_COLUMNS)
    .in("custom_domain", [domain, `www.${domain}`])
    .eq("status", "published")
    .limit(1)
    .maybeSingle();
  const site = toSiteRecord(data);
  return site ? { slug: site.slug, templateId: site.templateId, content: site.content, customDomain: site.customDomain, updatedAt: site.updatedAt } : null;
}

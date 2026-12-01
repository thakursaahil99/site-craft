import type { BusinessType, SiteContent } from "@/lib/content/schema";
import type { TemplateId } from "@/lib/content/templates";

export type SiteStatus = "draft" | "published";

/** A site as the builder sees it (same shape in Supabase mode and demo mode). */
export type SiteRecord = {
  id: string;
  slug: string;
  businessType: BusinessType;
  templateId: TemplateId;
  content: SiteContent;
  status: SiteStatus;
  customDomain: string | null;
  createdAt: string;
  updatedAt: string;
  /** True when an earlier version exists to undo to. */
  canUndo: boolean;
};

export type SiteVersion = { id: string; note: string; createdAt: string; current: boolean };

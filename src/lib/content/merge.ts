import { z } from "zod";
import { parseSiteContent, type SiteContent } from "./schema";

/**
 * What the AI returns for an edit: ONLY the parts that changed.
 * Sections are matched by `id`; a known id is updated (shallow merge),
 * an unknown id is added as a new section.
 */
export const EditPatchSchema = z.object({
  reply: z.string().trim().max(400).optional().catch(undefined),
  meta: z.record(z.string(), z.unknown()).optional().catch(undefined),
  theme: z.record(z.string(), z.unknown()).optional().catch(undefined),
  business: z.record(z.string(), z.unknown()).optional().catch(undefined),
  sections: z.array(z.record(z.string(), z.unknown())).max(20).optional().catch(undefined),
  removeSectionIds: z.array(z.string()).max(20).optional().catch(undefined),
  sectionOrder: z.array(z.string()).max(30).optional().catch(undefined),
});

export type EditPatch = z.infer<typeof EditPatchSchema>;

type Json = Record<string, unknown>;

/** Shallow merge where `null` or "" removes a key. */
function mergeObject(current: Json | undefined, patch: Json | undefined): Json | undefined {
  if (!patch) return current;
  const next: Json = { ...(current ?? {}) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === "") delete next[key];
    else if (value !== undefined) next[key] = value;
  }
  return next;
}

/**
 * Applies an AI (or rule-based) patch to the current content and re-validates.
 * Throws a ZodError if the merged document is invalid (for example, an empty name).
 */
export function mergeContent(current: SiteContent, patch: EditPatch): SiteContent {
  let sections: Json[] = current.sections.map((section) => ({ ...section }));

  for (const incoming of patch.sections ?? []) {
    const id = typeof incoming.id === "string" ? incoming.id : undefined;
    const index = id ? sections.findIndex((section) => section.id === id) : -1;
    if (index >= 0) {
      const existing = sections[index];
      // Same type → update only the provided fields. Different type → replace.
      sections[index] = !incoming.type || incoming.type === existing.type ? mergeObject(existing, incoming) ?? existing : { ...incoming };
    } else {
      const contactIndex = sections.findLastIndex((section) => section.type === "contact");
      const insertAt = contactIndex >= 0 && contactIndex === sections.length - 1 ? contactIndex : sections.length;
      sections.splice(insertAt, 0, { ...incoming });
    }
  }

  if (patch.removeSectionIds?.length) {
    const remove = new Set(patch.removeSectionIds);
    sections = sections.filter((section) => !remove.has(String(section.id)));
  }

  if (patch.sectionOrder?.length) {
    sections = reorderById(sections, patch.sectionOrder);
  }

  const merged = {
    meta: mergeObject(current.meta, patch.meta),
    theme: mergeObject(current.theme, patch.theme),
    business: mergeObject(current.business, patch.business),
    sections,
    translations: current.translations,
  };
  return parseSiteContent(merged);
}

/** Puts listed ids first in the given order; unlisted sections keep their relative order after them. */
export function reorderById<T extends { id?: unknown }>(sections: T[], order: string[]): T[] {
  const byId = new Map(sections.map((section) => [String(section.id), section]));
  const ordered: T[] = [];
  for (const id of order) {
    const section = byId.get(id);
    if (section && !ordered.includes(section)) ordered.push(section);
  }
  return [...ordered, ...sections.filter((section) => !ordered.includes(section))];
}

/** Replaces one section with a rewritten version, keeping its id, type and position. */
export function replaceSection(current: SiteContent, sectionId: string, rewritten: unknown): SiteContent {
  const index = current.sections.findIndex((section) => section.id === sectionId);
  if (index === -1) throw new Error("Section not found");
  const original = current.sections[index];
  if (!rewritten || typeof rewritten !== "object") throw new Error("Rewrite was empty");
  // Ignore empty values and never let a rewrite touch photos (the AI does not own images).
  const updates = Object.fromEntries(
    Object.entries(rewritten as Json).filter(([key, value]) => value !== undefined && value !== null && key !== "image" && key !== "images"),
  );
  const candidate: Json = { ...original, ...updates, id: original.id, type: original.type };
  if (original.type === "rooms" && Array.isArray(candidate.items)) {
    candidate.items = (candidate.items as Json[]).map((item, i) => ({ ...item, image: original.items?.[i]?.image }));
  }
  const sections = current.sections.map((section, i) => (i === index ? candidate : section));
  return parseSiteContent({ ...current, sections });
}

/** Sets a nested value by dot path, e.g. "sections.2.heading" — used by inline editing. */
export function setByPath(content: SiteContent, path: string, value: unknown): SiteContent {
  const keys = path.split(".");
  const clone: Json = structuredClone(content) as Json;
  let cursor: Json | unknown[] = clone;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const key = keys[i];
    const next: unknown = Array.isArray(cursor) ? cursor[Number(key)] : cursor[key];
    if (next === undefined || next === null || typeof next !== "object") throw new Error(`Invalid path: ${path}`);
    cursor = next as Json | unknown[];
  }
  const last = keys[keys.length - 1];
  if (Array.isArray(cursor)) cursor[Number(last)] = value;
  else if (value === "" || value === undefined) delete cursor[last];
  else cursor[last] = value;
  return parseSiteContent(clone);
}

// ─── Array helpers used by the CMS forms ──────────────────────────────

function arrayAt(root: Json, path: string): unknown[] {
  let cursor: unknown = root;
  for (const key of path.split(".")) {
    cursor = Array.isArray(cursor) ? cursor[Number(key)] : (cursor as Json | undefined)?.[key];
  }
  if (!Array.isArray(cursor)) throw new Error(`Not a list: ${path}`);
  return cursor;
}

/** Inserts, removes or moves an item in the list at `path`, e.g. "sections.2.items". */
export function editList(content: SiteContent, path: string, op: { type: "add"; item: unknown; at?: number } | { type: "remove"; index: number } | { type: "move"; from: number; to: number }): SiteContent {
  const clone = structuredClone(content) as Json;
  const list = arrayAt(clone, path);
  if (op.type === "add") list.splice(op.at ?? list.length, 0, op.item);
  else if (op.type === "remove") list.splice(op.index, 1);
  else {
    const [moved] = list.splice(op.from, 1);
    list.splice(op.to, 0, moved);
  }
  return parseSiteContent(clone);
}

/** Creates a list at `path` (e.g. a section's first item) when it does not exist yet. */
export function ensureList(content: SiteContent, path: string): SiteContent {
  const keys = path.split(".");
  const clone = structuredClone(content) as Json;
  let cursor: unknown = clone;
  for (const key of keys.slice(0, -1)) cursor = Array.isArray(cursor) ? cursor[Number(key)] : (cursor as Json)[key];
  if (cursor && typeof cursor === "object" && !Array.isArray((cursor as Json)[keys[keys.length - 1]])) (cursor as Json)[keys[keys.length - 1]] = [];
  return parseSiteContent(clone);
}

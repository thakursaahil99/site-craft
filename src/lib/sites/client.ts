"use client";
import { createStore, del, get, set } from "idb-keyval";
import { mergeContent } from "@/lib/content/merge";
import { placePhotos } from "@/lib/content/photos";
import { getSampleSite } from "@/lib/content/samples";
import { parseSiteContent, type BusinessType, type SiteContent } from "@/lib/content/schema";
import { suggestSlug, validateSlug, SLUG_ERRORS } from "@/lib/content/slug";
import { templateFor } from "@/lib/content/templates";
import { isDemoMode } from "@/lib/env";
import type { LangCode } from "@/lib/i18n/languages";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { DraftPhoto } from "./draft";
import { deleteLocalPhoto, saveLocalPhoto } from "./local-photos";
import { blobToBase64 } from "./photos-client";
import type { SiteRecord } from "./types";

/**
 * The builder talks to one interface. In cloud mode it calls the server API
 * (Supabase + server-side AI). In demo mode sites live in IndexedDB and only the
 * stateless AI calls go to the server.
 */
export interface SitesBackend {
  list(): Promise<SiteRecord[]>;
  get(id: string): Promise<SiteRecord>;
  generate(input: { businessType: BusinessType; description: string; photos: DraftPhoto[] }): Promise<{ site: SiteRecord; menuRead: boolean }>;
  save(id: string, content: SiteContent, note: string): Promise<SiteRecord>;
  chat(id: string, instruction: string): Promise<{ site: SiteRecord; reply: string; changed: boolean }>;
  rewrite(id: string, sectionId: string, hint?: string): Promise<SiteRecord>;
  translate(id: string, lang: LangCode): Promise<SiteRecord>;
  undo(id: string): Promise<SiteRecord>;
  checkSlug(id: string, slug: string): Promise<{ available: boolean; message?: string }>;
  publish(id: string, slug: string, customDomain?: string): Promise<{ site: SiteRecord; url: string }>;
  unpublish(id: string): Promise<SiteRecord>;
  remove(id: string): Promise<void>;
  uploadPhoto(blob: Blob, siteId?: string): Promise<string>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  } catch {
    throw new ApiError(navigator.onLine ? "Couldn't reach SiteCraft. Please try again." : "You're offline. Please reconnect and try again.", 0, "network");
  }
  const body = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!response.ok) throw new ApiError(body.error ?? "Something went wrong. Please try again.", response.status, body.code);
  return body as T;
}

// ─── Cloud (Supabase) ─────────────────────────────────────────────────

const cloud: SitesBackend = {
  async list() {
    return (await request<{ sites: SiteRecord[] }>("/api/sites")).sites;
  },
  async get(id) {
    return (await request<{ site: SiteRecord }>(`/api/sites/${id}`)).site;
  },
  async generate({ businessType, description, photos }) {
    const ids = await Promise.all(photos.map((photo) => uploadToStorage(photo.blob).then((media) => ({ ...media, isMenu: photo.isMenu }))));
    const menu = ids.find((photo) => photo.isMenu);
    return request<{ site: SiteRecord; menuRead: boolean }>("/api/generate", {
      method: "POST",
      body: JSON.stringify({ businessType, description, photoIds: ids.filter((photo) => !photo.isMenu).map((photo) => photo.id), menuPhotoId: menu?.id }),
    });
  },
  async save(id, content, note) {
    return (await request<{ site: SiteRecord }>(`/api/sites/${id}`, { method: "PATCH", body: JSON.stringify({ content, note }) })).site;
  },
  async chat(id, instruction) {
    return request("/api/edit", { method: "POST", body: JSON.stringify({ siteId: id, instruction }) });
  },
  async rewrite(id, sectionId, hint) {
    return (await request<{ site: SiteRecord }>(`/api/sites/${id}/rewrite-section`, { method: "POST", body: JSON.stringify({ sectionId, hint }) })).site;
  },
  async translate(id, lang) {
    return (await request<{ site: SiteRecord }>(`/api/sites/${id}/translate`, { method: "POST", body: JSON.stringify({ lang }) })).site;
  },
  async undo(id) {
    return (await request<{ site: SiteRecord }>(`/api/sites/${id}/undo`, { method: "POST" })).site;
  },
  async checkSlug(id, slug) {
    return request(`/api/sites/${id}/slug?slug=${encodeURIComponent(slug)}`);
  },
  async publish(id, slug, customDomain) {
    return request(`/api/sites/${id}/publish`, { method: "POST", body: JSON.stringify({ slug, customDomain }) });
  },
  async unpublish(id) {
    return (await request<{ site: SiteRecord }>(`/api/sites/${id}/publish`, { method: "DELETE" })).site;
  },
  async remove(id) {
    await request(`/api/sites/${id}`, { method: "DELETE" });
  },
  async uploadPhoto(blob, siteId) {
    const media = await uploadToStorage(blob, siteId);
    return media.url;
  },
};

async function uploadToStorage(blob: Blob, siteId?: string): Promise<{ id: string; url: string }> {
  const supabase = getBrowserSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new ApiError("Please sign in again.", 401);
  const path = `uploads/${auth.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("business-media").upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: false, cacheControl: "31536000" });
  if (error) throw new ApiError("Couldn't upload a photo. Check your connection and try again.", 500);
  const { data, error: insertError } = await supabase.from("media").insert({ owner_id: auth.user.id, storage_path: path, site_id: siteId ?? null }).select("id").single();
  if (insertError || !data) throw new ApiError("Couldn't save a photo. Please try again.", 500);
  return { id: data.id, url: supabase.storage.from("business-media").getPublicUrl(path).data.publicUrl };
}

// ─── Demo (on-device) ─────────────────────────────────────────────────

const store = typeof indexedDB === "undefined" ? undefined : createStore("sitecraft-sites", "sites");
const HISTORY_LIMIT = 30;

async function readAll(): Promise<SiteRecord[]> {
  return (await get<SiteRecord[]>("all", store)) ?? [];
}

async function writeAll(sites: SiteRecord[]) {
  await set("all", sites, store);
}

async function readOne(id: string): Promise<SiteRecord> {
  const site = (await readAll()).find((item) => item.id === id);
  if (!site) throw new ApiError("Site not found.", 404);
  const history = (await get<SiteContent[]>(`history:${id}`, store)) ?? [];
  return { ...site, canUndo: history.length > 0 };
}

async function commit(id: string, content: SiteContent, updates: Partial<SiteRecord> = {}): Promise<SiteRecord> {
  const sites = await readAll();
  const index = sites.findIndex((site) => site.id === id);
  if (index === -1) throw new ApiError("Site not found.", 404);
  const history = (await get<SiteContent[]>(`history:${id}`, store)) ?? [];
  await set(`history:${id}`, [...history, sites[index].content].slice(-HISTORY_LIMIT), store);
  sites[index] = { ...sites[index], ...updates, content, updatedAt: new Date().toISOString() };
  await writeAll(sites);
  return readOne(id);
}

async function demoAi<T>(body: Record<string, unknown>): Promise<T> {
  return request<T>("/api/demo/ai", { method: "POST", body: JSON.stringify(body) });
}

const demo: SitesBackend = {
  async list() {
    return (await readAll()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  get: readOne,
  async generate({ businessType, description, photos }) {
    const menu = photos.find((photo) => photo.isMenu);
    const sitePhotos = photos.filter((photo) => !photo.isMenu);
    const [menuImage, images] = await Promise.all([
      menu ? blobToBase64(menu.blob).then((base64) => ({ mimeType: "image/jpeg", base64 })) : Promise.resolve(undefined),
      Promise.all(sitePhotos.slice(0, 3).map(async (photo) => ({ mimeType: "image/jpeg", base64: await blobToBase64(photo.blob) }))),
    ]);
    const result = await demoAi<{ content: SiteContent; menuRead: boolean }>({ action: "generate", businessType, description, images, menuImage });
    const localIds = await Promise.all(sitePhotos.map((photo) => saveLocalPhoto(photo.blob)));
    const content = placePhotos(parseSiteContent(result.content), localIds.map((id) => ({ url: `local-photo:${id}` })));
    const now = new Date().toISOString();
    const site: SiteRecord = {
      id: crypto.randomUUID(),
      slug: suggestSlug(content.business.name),
      businessType,
      templateId: templateFor(businessType),
      content,
      status: "draft",
      customDomain: null,
      createdAt: now,
      updatedAt: now,
      canUndo: false,
    };
    await writeAll([site, ...(await readAll())]);
    return { site, menuRead: result.menuRead };
  },
  async save(id, content) {
    return commit(id, parseSiteContent(content));
  },
  async chat(id, instruction) {
    const site = await readOne(id);
    const result = await demoAi<{ content: SiteContent; reply: string; changed: boolean }>({ action: "edit", content: site.content, instruction });
    if (!result.changed) return { site, reply: result.reply, changed: false };
    return { site: await commit(id, parseSiteContent(result.content)), reply: result.reply, changed: true };
  },
  async rewrite(id, sectionId, hint) {
    const site = await readOne(id);
    const result = await demoAi<{ content: SiteContent }>({ action: "rewrite", content: site.content, sectionId, hint });
    return commit(id, parseSiteContent(result.content));
  },
  async translate(id, lang) {
    const site = await readOne(id);
    const result = await demoAi<{ content: SiteContent }>({ action: "translate", content: site.content, lang });
    return commit(id, parseSiteContent(result.content));
  },
  async undo(id) {
    const history = (await get<SiteContent[]>(`history:${id}`, store)) ?? [];
    const previous = history.pop();
    if (!previous) throw new ApiError("Nothing left to undo.", 409);
    await set(`history:${id}`, history, store);
    const sites = await readAll();
    const index = sites.findIndex((site) => site.id === id);
    sites[index] = { ...sites[index], content: previous, updatedAt: new Date().toISOString() };
    await writeAll(sites);
    return readOne(id);
  },
  async checkSlug(id, slug) {
    const check = validateSlug(slug);
    if (!check.ok) return { available: false, message: SLUG_ERRORS[check.reason] };
    const taken = getSampleSite(check.slug) || (await readAll()).some((site) => site.id !== id && site.slug === check.slug && site.status === "published");
    return taken ? { available: false, message: "That address is taken." } : { available: true };
  },
  async publish(id, slug) {
    const check = validateSlug(slug);
    if (!check.ok) throw new ApiError(SLUG_ERRORS[check.reason], 400);
    const site = await readOne(id);
    const sites = await readAll();
    const updated = sites.map((item) => (item.id === id ? { ...item, slug: check.slug, status: "published" as const, updatedAt: new Date().toISOString() } : item));
    await writeAll(updated);
    return { site: { ...site, slug: check.slug, status: "published" }, url: `${window.location.origin}/preview/${id}` };
  },
  async unpublish(id) {
    const sites = await readAll();
    await writeAll(sites.map((item) => (item.id === id ? { ...item, status: "draft" as const } : item)));
    return readOne(id);
  },
  async remove(id) {
    const site = await readOne(id).catch(() => null);
    await writeAll((await readAll()).filter((item) => item.id !== id));
    await del(`history:${id}`, store);
    const photoIds = JSON.stringify(site?.content ?? "").match(/local-photo:[\w-]+/g) ?? [];
    await Promise.all(photoIds.map((ref) => deleteLocalPhoto(ref.slice("local-photo:".length))));
  },
  async uploadPhoto(blob) {
    return `local-photo:${await saveLocalPhoto(blob)}`;
  },
};

export const sitesApi: SitesBackend = isDemoMode ? demo : cloud;

/** Merges a theme tweak locally (used by the design panel before saving). */
export function withTheme(content: SiteContent, theme: Partial<NonNullable<SiteContent["theme"]>>) {
  return mergeContent(content, { theme });
}

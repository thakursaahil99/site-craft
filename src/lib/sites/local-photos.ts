"use client";
import { createStore, del, get, set } from "idb-keyval";

/** Demo-mode photo storage: compressed blobs in IndexedDB, referenced as `local-photo:<id>`. */

const store = typeof indexedDB === "undefined" ? undefined : createStore("sitecraft-photos", "photos");
const urlCache = new Map<string, string>();

export async function saveLocalPhoto(blob: Blob): Promise<string> {
  const id = crypto.randomUUID();
  await set(id, blob, store);
  return id;
}

export async function getLocalPhoto(id: string): Promise<Blob | undefined> {
  if (!store) return undefined;
  return get<Blob>(id, store);
}

export async function getLocalPhotoUrl(id: string): Promise<string | null> {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const blob = await getLocalPhoto(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}

export async function deleteLocalPhoto(id: string) {
  if (!store) return;
  await del(id, store);
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
}

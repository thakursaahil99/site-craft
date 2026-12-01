"use client";
import imageCompression from "browser-image-compression";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export class PhotoError extends Error {}

/** Validates (images only, ≤ 5 MB) and compresses on the phone: max 1600px, ~300 KB JPEG. */
export async function preparePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new PhotoError("not-image");
  if (file.size > MAX_UPLOAD_BYTES) throw new PhotoError("too-large");
  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 1600,
    maxSizeMB: 0.3,
    useWebWorker: true,
    fileType: "image/jpeg",
    initialQuality: 0.82,
  });
  return compressed;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

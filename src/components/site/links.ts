import type { Business } from "@/lib/content/schema";

export function digits(phone?: string) {
  const only = (phone ?? "").replace(/\D/g, "");
  if (only.length === 10) return `91${only}`;
  if (only.length === 11 && only.startsWith("0")) return `91${only.slice(1)}`;
  return only;
}

export function telHref(phone?: string) {
  const d = digits(phone);
  return d ? `tel:+${d}` : undefined;
}

export function whatsappHref(number?: string, message?: string) {
  const d = digits(number);
  if (!d) return undefined;
  return `https://wa.me/${d}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function mapsHref(business: Business) {
  if (business.mapsUrl) return business.mapsUrl;
  if (!business.address) return undefined;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name}, ${business.address}`)}`;
}

export function mapsEmbedSrc(business: Business) {
  if (!business.address) return undefined;
  return `https://maps.google.com/maps?q=${encodeURIComponent(`${business.name}, ${business.address}`)}&output=embed`;
}

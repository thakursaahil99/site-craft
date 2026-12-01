/** Environment helpers that are safe on both server and client (NEXT_PUBLIC_ only). */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Without Supabase the app runs in demo mode: no login, sites are stored on the device. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const isDemoMode = !isSupabaseConfigured;

/** Root domain, e.g. "sitecraftai.in" or "localhost:3002" in development. */
export const SITE_DOMAIN = (process.env.NEXT_PUBLIC_SITE_DOMAIN || "localhost:3002")
  .replace(/^https?:\/\//, "")
  .replace(/\/+$/, "")
  .toLowerCase();

export const IS_LOCAL_DOMAIN = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(SITE_DOMAIN);
const PROTOCOL = IS_LOCAL_DOMAIN ? "http" : "https";

/** The SiteCraft marketing site, e.g. https://sitecraftai.in */
export function rootUrl() {
  return `${PROTOCOL}://${SITE_DOMAIN}`;
}

/** Public URL of a customer site: custom domain first, then <slug>.<domain>. */
export function publicSiteUrl(slug: string, customDomain?: string | null) {
  if (customDomain) return `https://${customDomain}`;
  return `${PROTOCOL}://${slug}.${SITE_DOMAIN}`;
}

/** Hostname without port, for comparisons in the proxy. */
export const SITE_HOSTNAME = SITE_DOMAIN.split(":")[0];

/** Subdomains that can never be used for a customer site. */
export const RESERVED_SLUGS = new Set([
  "www", "app", "api", "admin", "mail", "email", "smtp", "imap", "pop", "ftp", "ns1", "ns2",
  "dashboard", "auth", "login", "signin", "signup", "account", "billing", "help", "support",
  "status", "docs", "blog", "static", "assets", "cdn", "media", "img", "files", "dev", "test",
  "staging", "preview", "demo", "localhost", "sitecraft", "sitecraftai", "root", "system",
]);

export const SLUG_MIN = 3;
export const SLUG_MAX = 40;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SlugCheck = { ok: true; slug: string } | { ok: false; reason: "empty" | "short" | "long" | "format" | "reserved" };

/** Validates a customer-chosen slug (lowercase a–z, 0–9 and single hyphens). */
export function validateSlug(input: string): SlugCheck {
  const slug = input.trim().toLowerCase();
  if (!slug) return { ok: false, reason: "empty" };
  if (slug.length < SLUG_MIN) return { ok: false, reason: "short" };
  if (slug.length > SLUG_MAX) return { ok: false, reason: "long" };
  if (!SLUG_PATTERN.test(slug)) return { ok: false, reason: "format" };
  if (RESERVED_SLUGS.has(slug)) return { ok: false, reason: "reserved" };
  return { ok: true, slug };
}

export const SLUG_ERRORS: Record<Exclude<SlugCheck, { ok: true }>["reason"], string> = {
  empty: "Choose a web address.",
  short: `Use at least ${SLUG_MIN} characters.`,
  long: `Keep it under ${SLUG_MAX} characters.`,
  format: "Use only lowercase letters, numbers and single hyphens.",
  reserved: "That address is reserved. Try another.",
};

/** Turns a business name into a slug suggestion, e.g. "Chai & Co." → "chai-and-co". */
export function suggestSlug(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
  if (slug.length >= SLUG_MIN && !RESERVED_SLUGS.has(slug)) return slug;
  return slug.length ? `${slug}-site` : "my-site";
}

/** A unique, private draft slug so drafts never collide with real addresses. */
export function draftSlug(name: string) {
  const random = Math.random().toString(36).slice(2, 8);
  return `${suggestSlug(name).slice(0, 30).replace(/-+$/g, "")}-${random}`;
}

const DOMAIN_PATTERN = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function normalizeDomain(input: string): string | null {
  const domain = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");
  return DOMAIN_PATTERN.test(domain) ? domain : null;
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * One Next.js app serves everything, chosen by hostname:
 *   <slug>.<domain>   → the customer site (/s/<slug>)
 *   custom domains    → the customer site (/d/<host>)
 *   app.<domain>      → the builder
 *   <domain>          → the SiteCraft marketing page (and the builder in local dev)
 */

const DOMAIN = (process.env.NEXT_PUBLIC_SITE_DOMAIN || "localhost:3002").replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase();
const ROOT = DOMAIN.split(":")[0];
const RESERVED = new Set(["www", "app", "api", "admin", "mail"]);

function isPlatformHost(host: string) {
  return (
    host === ROOT ||
    host === `www.${ROOT}` ||
    host === `app.${ROOT}` ||
    host === "localhost" ||
    host === "app.localhost" ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    host.endsWith(".workers.dev") ||
    host.endsWith(".pages.dev") ||
    host.endsWith(".vercel.app")
  );
}

function siteSlugFromHost(host: string): string | null {
  for (const suffix of [`.${ROOT}`, ".localhost"]) {
    if (host.endsWith(suffix)) {
      const sub = host.slice(0, -suffix.length);
      if (sub && !sub.includes(".") && !RESERVED.has(sub)) return sub;
    }
  }
  return null;
}

function passThrough(path: string) {
  return path.startsWith("/_next") || path.startsWith("/api") || path.startsWith("/serwist") || path === "/favicon.ico" || /\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|css|js|webmanifest)$/.test(path);
}

async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export async function proxy(request: NextRequest) {
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].split(":")[0].trim().toLowerCase();
  const { pathname, search } = request.nextUrl;

  // Customer subdomain → its site. Paths stay pretty: /sitemap.xml → /s/<slug>/sitemap.xml
  const slug = siteSlugFromHost(host);
  if (slug) {
    if (passThrough(pathname) || pathname.startsWith("/s/")) return NextResponse.next();
    return NextResponse.rewrite(new URL(`/s/${slug}${pathname === "/" ? "" : pathname}${search}`, request.url));
  }

  // Custom domain → lookup by hostname.
  if (host && !isPlatformHost(host) && !host.endsWith(".localhost")) {
    if (passThrough(pathname) || pathname.startsWith("/d/") || pathname.startsWith("/s/")) return NextResponse.next();
    return NextResponse.rewrite(new URL(`/d/${encodeURIComponent(host)}${pathname === "/" ? "" : pathname}${search}`, request.url));
  }

  // Builder subdomain opens straight into My Sites.
  if ((host === `app.${ROOT}` || host === "app.localhost") && pathname === "/") {
    return NextResponse.redirect(new URL("/sites", request.url));
  }

  // Keep Supabase auth cookies fresh for builder pages and APIs.
  if (/^\/(sites|settings|api|auth)/.test(pathname)) return refreshSession(request);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|serwist|favicon.ico).*)"],
};

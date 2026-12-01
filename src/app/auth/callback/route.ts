import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

/** OAuth / magic-link landing: exchanges the code for a session cookie. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? "/sites";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/sites";
  if (!code || !isSupabaseConfigured) return NextResponse.redirect(new URL("/sign-in?error=link", request.url));

  const supabase = await getServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(error ? "/sign-in?error=link" : safeNext, request.url));
}

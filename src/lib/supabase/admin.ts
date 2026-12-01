import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { SUPABASE_URL } from "@/lib/env";

let admin: SupabaseClient<Database> | null = null;

/** Service-role client. Server only — bypasses RLS, so every query must scope by owner. */
export function getAdminSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  admin ??= createClient<Database>(SUPABASE_URL, key, { auth: { autoRefreshToken: false, persistSession: false } });
  return admin;
}

export function adminConfigured() {
  return Boolean(SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

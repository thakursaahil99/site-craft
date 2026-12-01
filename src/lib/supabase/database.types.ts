/**
 * Hand-written to match supabase/migrations. Regenerate with
 * `npx supabase gen types typescript --project-id <id>` once you have a project.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert, Update = Partial<Insert>> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        { id: string; name: string; phone: string; created_at: string },
        { id: string; name?: string; phone?: string; created_at?: string }
      >;
      sites: Table<
        {
          id: string;
          owner_id: string;
          slug: string;
          business_type: string;
          template_id: string;
          content: Json;
          theme: Json;
          status: string;
          custom_domain: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          owner_id: string;
          slug: string;
          business_type: string;
          template_id: string;
          content?: Json;
          theme?: Json;
          status?: string;
          custom_domain?: string | null;
          created_at?: string;
          updated_at?: string;
        }
      >;
      site_versions: Table<
        { id: string; site_id: string; content: Json; theme: Json; note: string; created_at: string; parent_version_id: string | null; is_current: boolean },
        { id?: string; site_id: string; content: Json; theme: Json; note?: string; created_at?: string; parent_version_id?: string | null; is_current?: boolean }
      >;
      media: Table<
        { id: string; site_id: string | null; owner_id: string; storage_path: string; alt_text: string; created_at: string },
        { id?: string; site_id?: string | null; owner_id: string; storage_path: string; alt_text?: string; created_at?: string }
      >;
      ai_usage: Table<{ user_id: string; usage_day: string; count: number }, { user_id: string; usage_day?: string; count?: number }>;
    };
    Views: Record<never, never>;
    Functions: {
      reserve_ai_call: { Args: { p_user_id: string; p_daily_limit?: number }; Returns: boolean };
      release_ai_call: { Args: { p_user_id: string }; Returns: undefined };
      commit_site_revision: { Args: { p_site_id: string; p_owner_id: string; p_content: Json; p_theme: Json; p_note?: string }; Returns: string | null };
      undo_site_revision: { Args: { p_site_id: string; p_owner_id: string }; Returns: string | null };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

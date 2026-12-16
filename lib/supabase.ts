import "@/lib/server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type Table<Row, Insert, Update = Partial<Insert>, Relationships extends unknown[] = []> = { Row: Row; Insert: Insert; Update: Update; Relationships: Relationships };
type CodeStatus = "unused" | "active" | "used" | "void";
type CodeRow = { id: string; code_hash: string; code_hint: string; label: string | null; status: CodeStatus; analyses_allowed: number; analyses_used: number; processing_since: string | null; processing_token: string | null; redeemed_at: string | null; expires_at: string; reissued_from: string | null; created_at: string };
type CodeInsert = { id?: string; code_hash: string; code_hint: string; label?: string | null; status?: CodeStatus; analyses_allowed?: number; analyses_used?: number; processing_since?: string | null; processing_token?: string | null; redeemed_at?: string | null; expires_at?: string; reissued_from?: string | null; created_at?: string };
type ReportRow = { id: string; code_id: string; public_token: string; mode: "general" | "job"; level: string; region: string; target_role: string | null; score: number; band: string; content_hash: string; result: Json; created_at: string; expires_at: string };
type ReportInsert = { id?: string; code_id: string; public_token: string; mode: "general" | "job"; level: string; region: string; target_role?: string | null; score: number; band: string; content_hash: string; result: Json; created_at?: string; expires_at?: string };
type RequestRow = { id: string; type: "code" | "rebuild"; name: string | null; whatsapp: string | null; report_id: string | null; note: string | null; status: "new" | "handled"; created_at: string };
type RequestInsert = { id?: string; type: "code" | "rebuild"; name?: string | null; whatsapp?: string | null; report_id?: string | null; note?: string | null; status?: "new" | "handled"; created_at?: string };
type RateLimitRow = { key: string; window_start: string; count: number };
type AuditRow = { id: string; action: "admin-login" | "admin-logout" | "code-created" | "code-voided" | "code-reissued" | "request-handled"; created_at: string };
type AuditInsert = { id?: string; action: AuditRow["action"]; created_at?: string };
type RequestReportRelation = [{ foreignKeyName: "requests_report_id_fkey"; columns: ["report_id"]; isOneToOne: false; referencedRelation: "reports"; referencedColumns: ["id"] }];
type Database = {
  public: {
    Tables: {
      codes: Table<CodeRow, CodeInsert>;
      reports: Table<ReportRow, ReportInsert>;
      requests: Table<RequestRow, RequestInsert, Partial<RequestInsert>, RequestReportRelation>;
      rate_limits: Table<RateLimitRow, RateLimitRow, Partial<RateLimitRow>>;
      admin_audit: Table<AuditRow, AuditInsert>;
    };
    Views: { [_ in never]: never };
    Functions: {
      rate_limit_allow: { Args: { p_key: string; p_limit: number; p_window_seconds: number }; Returns: boolean };
      complete_review: { Args: { p_code_id: string; p_processing_token: string; p_daily_cap: number; p_public_token: string; p_mode: string; p_level: string; p_region: string; p_target_role: string | null; p_score: number; p_band: string; p_content_hash: string; p_result: Json }; Returns: string };
      reissue_code: { Args: { p_id: string; p_code_hash: string; p_code_hint: string }; Returns: string };
      admin_overview: { Args: Record<string, never>; Returns: { codes_issued: number; codes_redeemed: number; codes_used: number; reviews: number; average_score: number; under_80: number }[] };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type ServerClient = SupabaseClient<Database>;
let client: ServerClient | null = null;

export function db(): ServerClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Database is not configured");
  client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return client;
}

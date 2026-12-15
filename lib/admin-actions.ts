import { db } from "@/lib/supabase";

export async function audit(action: "admin-login" | "admin-logout" | "code-created" | "code-voided" | "code-reissued" | "request-handled") {
  try { await db().from("admin_audit").insert({ action }); }
  catch { /* Audit failure must not undo a completed owner action. */ }
}

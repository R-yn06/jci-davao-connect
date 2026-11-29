import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function writeAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> = {},
) {
  const { error } = await createAdminClient().rpc("log_audit", {
    p_actor: actorId,
    p_action: action,
    p_entity_type: entityType,
    p_entity_id: entityId,
    p_details: details,
  });
  if (error) console.error("audit log failed", error.message);
}

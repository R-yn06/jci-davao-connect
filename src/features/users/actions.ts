"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/audit";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  user_id: z.uuid(),
  status: z.enum(["active", "suspended", "inactive"]),
});

/**
 * Runs as the signed-in admin (not the service role) so Row Level Security and
 * the profile guard trigger both enforce the permission as well.
 */
export async function setUserStatus(input: z.input<typeof schema>): Promise<ActionResult> {
  let actor;
  try {
    actor = await assertPermission("users.manage");
  } catch {
    return { ok: false, message: "You are not allowed to manage users." };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid input." };
  if (parsed.data.user_id === actor.profile.id) {
    return { ok: false, message: "You cannot change your own status." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles").update({ status: parsed.data.status })
    .eq("id", parsed.data.user_id).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Could not update the account." };

  await writeAudit(actor.profile.id, "user.set_status", "profiles", data.id, { status: parsed.data.status });
  revalidatePath("/admin/users");
  return { ok: true, message: "Account updated." };
}

"use server";

import { revalidatePath } from "next/cache";
import { assertPermission } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/lib/audit";
import type { ActionResult } from "@/lib/types";
import {
  approveRequestSchema, rejectRequestSchema,
  type ApproveRequestInput, type RejectRequestInput,
} from "./schemas";

const GENERIC = "Something went wrong. Please try again.";

async function guard(permission: string) {
  try {
    return await assertPermission(permission);
  } catch {
    return null;
  }
}

export async function approveRequest(input: ApproveRequestInput): Promise<ActionResult> {
  const approver = await guard("membership.review");
  if (!approver) return { ok: false, message: "You are not allowed to review requests." };

  const parsed = approveRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid input." };
  const v = parsed.data;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return { ok: false, message: "NEXT_PUBLIC_SITE_URL is not configured." };

  const admin = createAdminClient();

  // Resolve roles and enforce the same no-escalation rule the database uses.
  let roles: { id: string; key: string }[] = [];
  let yearId: string | null = null;
  if (v.role_keys.length > 0) {
    if (!approver.permissions.has("users.manage")) {
      return { ok: false, message: "You are not allowed to assign roles." };
    }
    const { data: roleRows } = await admin
      .from("roles").select("id, key, role_permissions(permission_key)").in("key", v.role_keys);
    if (!roleRows || roleRows.length !== new Set(v.role_keys).size) {
      return { ok: false, message: "Unknown role selected." };
    }
    for (const r of roleRows) {
      const perms = (r.role_permissions as { permission_key: string }[]).map((p) => p.permission_key);
      if (perms.some((p) => !approver.permissions.has(p))) {
        return { ok: false, message: `You cannot grant "${r.key}": it has permissions you do not hold.` };
      }
    }
    roles = roleRows.map((r) => ({ id: r.id, key: r.key }));
    if (roles.some((r) => r.key !== "super_admin")) {
      const { data: year } = await admin.rpc("current_admin_year_id");
      if (!year) {
        return { ok: false, message: "Set a current administrative year before assigning BOD roles." };
      }
      yearId = year as string;
    }
  }

  // Claim the request so two reviewers cannot approve it at once.
  const { data: claimed } = await admin
    .from("account_requests")
    .update({
      status: "approved",
      assigned_class: v.assigned_class,
      internal_remarks: v.remarks || null,
      reviewed_by: approver.profile.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", v.request_id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();
  if (!claimed) return { ok: false, message: "This request was already reviewed." };

  const revert = () =>
    admin.from("account_requests")
      .update({ status: "pending", reviewed_by: null, reviewed_at: null, assigned_class: null })
      .eq("id", claimed.id);

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
    claimed.email,
    { redirectTo: `${siteUrl}/auth/confirm?next=/set-password` },
  );
  if (inviteError || !invited.user) {
    await revert();
    console.error("invite failed", inviteError?.message);
    return { ok: false, message: "Could not send the activation email. Check the email configuration." };
  }

  const { data: home } = await admin.from("chapters").select("id").eq("is_home", true).single();
  const { error: profileError } = await admin.from("profiles").insert({
    id: invited.user.id,
    chapter_id: home!.id,
    first_name: claimed.first_name,
    middle_name: claimed.middle_name,
    last_name: claimed.last_name,
    email: claimed.email,
    contact_number: claimed.contact_number,
    membership_class: v.assigned_class,
    year_joined: claimed.year_joined,
    professional_background: claimed.professional_background,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(invited.user.id);
    await revert();
    console.error("profile create failed", profileError.message);
    return { ok: false, message: GENERIC };
  }

  if (roles.length > 0) {
    await admin.from("user_roles").insert(
      roles.map((r) => ({
        user_id: invited.user.id,
        role_id: r.id,
        administrative_year_id: r.key === "super_admin" ? null : yearId,
        assigned_by: approver.profile.id,
      })),
    );
  }

  await admin.from("account_requests").update({ profile_id: invited.user.id }).eq("id", claimed.id);
  await writeAudit(approver.profile.id, "account_request.approve", "account_requests", claimed.id, {
    email: claimed.email, assigned_class: v.assigned_class, roles: roles.map((r) => r.key),
  });

  revalidatePath("/admin/membership");
  return { ok: true, message: `Approved. An activation email was sent to ${claimed.email}.` };
}

export async function rejectRequest(input: RejectRequestInput): Promise<ActionResult> {
  const reviewer = await guard("membership.review");
  if (!reviewer) return { ok: false, message: "You are not allowed to review requests." };

  const parsed = rejectRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  }
  const { data, error } = await createAdminClient()
    .from("account_requests")
    .update({
      status: "rejected",
      internal_remarks: parsed.data.remarks,
      reviewed_by: reviewer.profile.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.request_id)
    .eq("status", "pending")
    .select("id, email")
    .maybeSingle();
  if (error) return { ok: false, message: GENERIC };
  if (!data) return { ok: false, message: "This request was already reviewed." };

  await writeAudit(reviewer.profile.id, "account_request.reject", "account_requests", data.id, {
    email: data.email,
  });
  revalidatePath("/admin/membership");
  return { ok: true, message: "Request rejected." };
}

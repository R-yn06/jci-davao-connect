import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export interface SessionUser {
  profile: Profile;
  permissions: ReadonlySet<string>;
}

/**
 * Verified identity for this request. getUser() asks the Auth server, so the
 * cookie contents are never trusted on their own. Returns null for guests and
 * for accounts that are not active.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle<Profile>();
  if (!profile || profile.status !== "active") return null;

  const { data: perms } = await supabase.rpc("my_permissions");
  const permissions = new Set<string>((perms as string[] | null) ?? []);
  return { profile, permissions };
});

/** Redirects guests and inactive accounts to /login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login?reason=inactive");
  return user;
}

/** Page-level guard. Unauthorized users are sent to the member dashboard. */
export async function requirePermission(permission: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.permissions.has(permission)) redirect("/dashboard");
  return user;
}

/** Server-action guard: throws instead of redirecting. */
export async function assertPermission(permission: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("Not authenticated");
  if (!user.permissions.has(permission)) throw new Error("Not authorized");
  return user;
}

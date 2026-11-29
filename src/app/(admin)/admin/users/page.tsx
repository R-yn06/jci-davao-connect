import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { StatusButton } from "@/features/users/status-button";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MEMBERSHIP_LABELS, type MembershipClass } from "@/lib/types";

export const metadata: Metadata = { title: "Users and Roles" };

interface Row {
  id: string; first_name: string; last_name: string; email: string;
  membership_class: MembershipClass; status: string;
  user_roles: { revoked_at: string | null; roles: { name: string } | null }[];
}

export default async function UsersPage() {
  const { profile } = await requirePermission("users.manage");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, email, membership_class, status, user_roles(revoked_at, roles(name))")
    .order("last_name").limit(500).returns<Row[]>();

  return (
    <>
      <PageHeader title="Users and Roles" description="Suspending an account removes access immediately. Role assignment screens arrive with the annual administration module." />
      {error ? <p role="alert" className="text-sm text-destructive">Could not load users.</p> : null}
      {(data ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">No accounts yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {(data ?? []).map((u) => {
            const roles = u.user_roles.filter((r) => !r.revoked_at).map((r) => r.roles?.name).filter(Boolean);
            return (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{u.first_name} {u.last_name}</p>
                  <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{MEMBERSHIP_LABELS[u.membership_class]}</Badge>
                    {u.status !== "active" ? <Badge variant="destructive">{u.status}</Badge> : null}
                    {roles.map((r) => <Badge key={r} variant="outline">{r}</Badge>)}
                  </div>
                </div>
                {u.id !== profile.id ? <StatusButton userId={u.id} name={`${u.first_name} ${u.last_name}`} current={u.status} /> : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

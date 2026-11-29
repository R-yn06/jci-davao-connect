import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ReviewDialog } from "@/features/membership/review-dialog";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MEMBERSHIP_LABELS, type AccountRequest, type RoleRow } from "@/lib/types";

export const metadata: Metadata = { title: "Account Requests" };

export default async function MembershipPage() {
  const { permissions } = await requirePermission("membership.review");
  const supabase = await createClient();

  const { data: requests, error } = await supabase
    .from("account_requests").select("*").order("created_at", { ascending: false }).limit(200)
    .returns<AccountRequest[]>();

  // Only offer roles the reviewer is allowed to grant (mirrors the DB rule).
  let assignable: RoleRow[] = [];
  if (permissions.has("users.manage")) {
    const { data: roles } = await supabase
      .from("roles").select("id, key, name, description, role_permissions(permission_key)")
      .not("key", "in", "(regular_member,alumni,associate_member)").order("name");
    assignable = (roles ?? []).filter((r) =>
      (r.role_permissions as { permission_key: string }[]).every((p) => permissions.has(p.permission_key)),
    ) as unknown as RoleRow[];
  }

  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const reviewed = (requests ?? []).filter((r) => r.status !== "pending");

  return (
    <>
      <PageHeader title="Account Requests" description="Approving a request creates the account and emails an activation link." />
      {error ? <p role="alert" className="text-sm text-destructive">Could not load requests.</p> : null}

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Pending ({pending.length})</h2>
      {pending.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No pending requests.</CardContent></Card>
      ) : (
        <ul className="space-y-2">
          {pending.map((r) => (
            <li key={r.id}>
              <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{r.first_name} {r.last_name}</p>
                  <p className="truncate text-sm text-muted-foreground">{r.email}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{MEMBERSHIP_LABELS[r.requested_class]}</Badge>
                    <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" })}</time>
                  </div>
                </div>
                <ReviewDialog request={r} assignableRoles={assignable} />
              </CardContent></Card>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mb-2 mt-8 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Reviewed</h2>
      {reviewed.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing reviewed yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card text-sm">
          {reviewed.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span>{r.first_name} {r.last_name} <span className="text-muted-foreground">({r.email})</span></span>
              <Badge variant={r.status === "approved" ? "secondary" : "destructive"}>{r.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

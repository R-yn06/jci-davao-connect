import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administrative Dashboard" };

export default async function AdminDashboard() {
  const { permissions } = await requirePermission("admin.access");
  const supabase = await createClient();
  const canUsers = permissions.has("users.manage") || permissions.has("membership.review");
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);

  const [total, active, nonActive, pending, audit] = await Promise.all([
    canUsers ? count(supabase.from("profiles").select("id", { count: "exact", head: true })) : null,
    canUsers ? count(supabase.from("profiles").select("id", { count: "exact", head: true }).eq("membership_class", "active_member").eq("status", "active")) : null,
    canUsers ? count(supabase.from("profiles").select("id", { count: "exact", head: true }).in("membership_class", ["alumni", "associate_member"])) : null,
    permissions.has("membership.review") ? count(supabase.from("account_requests").select("id", { count: "exact", head: true }).eq("status", "pending")) : null,
    permissions.has("audit.view")
      ? supabase.from("audit_logs").select("id, action, entity_type, created_at").order("created_at", { ascending: false }).limit(8).then((r) => r.data ?? [])
      : null,
  ]);

  return (
    <>
      <PageHeader
        title="Administrative Dashboard"
        actions={permissions.has("membership.review") ? (
          <Link href="/admin/membership" className={buttonVariants({ className: "h-11" })}>Review account requests</Link>
        ) : undefined}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {total !== null ? <StatCard label="Registered accounts" value={total} href="/admin/users" /> : null}
        {active !== null ? <StatCard label="Active members" value={active} /> : null}
        {nonActive !== null ? <StatCard label="Alumni and associate" value={nonActive} /> : null}
        {pending !== null ? <StatCard label="Pending requests" value={pending} href="/admin/membership" /> : null}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Events, projects, opportunities, trainings and reports will appear here as those modules are built (Phases 2 to 4).
      </p>

      {audit ? (
        <Card className="mt-8">
          <CardHeader><CardTitle className="text-base">Recent administrative activity</CardTitle></CardHeader>
          <CardContent>
            {audit.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No activity recorded yet.</p>
            ) : (
              <ul className="divide-y text-sm">
                {audit.map((a) => (
                  <li key={a.id} className="flex justify-between gap-3 py-2">
                    <span><span className="font-medium">{a.action}</span> <span className="text-muted-foreground">on {a.entity_type}</span></span>
                    <time className="shrink-0 text-muted-foreground" dateTime={a.created_at}>
                      {new Date(a.created_at).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}

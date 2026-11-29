import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Audit Logs" };

export default async function AuditPage() {
  await requirePermission("audit.view");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, details, created_at, profiles(first_name, last_name)")
    .order("created_at", { ascending: false }).limit(200);

  return (
    <>
      <PageHeader title="Audit Logs" description="Append-only record of administrative changes. Showing the latest 200." />
      {error ? <p role="alert" className="text-sm text-destructive">Could not load audit logs.</p> : null}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr><th className="px-3 py-2">When</th><th className="px-3 py-2">Actor</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">Entity</th></tr>
          </thead>
          <tbody className="divide-y">
            {(data ?? []).map((a) => {
              const actor = a.profiles as unknown as { first_name: string; last_name: string } | null;
              return (
                <tr key={a.id}>
                  <td className="whitespace-nowrap px-3 py-2">{new Date(a.created_at).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td className="px-3 py-2">{actor ? `${actor.first_name} ${actor.last_name}` : "System"}</td>
                  <td className="px-3 py-2 font-medium">{a.action}</td>
                  <td className="px-3 py-2 text-muted-foreground">{a.entity_type}</td>
                </tr>
              );
            })}
            {(data ?? []).length === 0 ? <tr><td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">No entries yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}

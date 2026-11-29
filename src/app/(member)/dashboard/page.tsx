import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MEMBERSHIP_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

const UPCOMING_MODULES = [
  ["Upcoming events and GMMs", "Phase 2"],
  ["Open volunteer opportunities", "Phase 2"],
  ["Available trainings", "Phase 2"],
  ["Active projects", "Phase 2"],
  ["Recent announcements", "Phase 2"],
] as const;

export default async function DashboardPage() {
  const { profile } = await requireUser();
  const supabase = await createClient();

  const [{ data: notifications }, { data: year }] = await Promise.all([
    supabase.from("notifications").select("id, title, body, link, read_at, created_at")
      .order("created_at", { ascending: false }).limit(5),
    supabase.from("administrative_years").select("label").eq("status", "current").maybeSingle(),
  ]);

  return (
    <>
      <PageHeader
        title={`Welcome, ${profile.first_name}`}
        description={year?.label ? `${year.label}` : "No administrative year is set as current yet."}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Your membership</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-base font-medium">{[profile.first_name, profile.last_name].join(" ")}</p>
            <Badge variant="secondary">{MEMBERSHIP_LABELS[profile.membership_class]}</Badge>
            {profile.year_joined ? <p className="text-muted-foreground">Member since {profile.year_joined}</p> : null}
            <p className="text-muted-foreground">{profile.email}</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Bell className="size-4" aria-hidden /> Notifications</CardTitle></CardHeader>
          <CardContent>
            {notifications && notifications.length > 0 ? (
              <ul className="divide-y">
                {notifications.map((n) => (
                  <li key={n.id} className="py-2.5 text-sm">
                    <p className={n.read_at ? "" : "font-medium"}>{n.link ? <Link href={n.link} className="hover:underline">{n.title}</Link> : n.title}</p>
                    {n.body ? <p className="text-muted-foreground">{n.body}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">You have no notifications.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Coming to your dashboard</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {UPCOMING_MODULES.map(([label, phase]) => (
          <Card key={label} className="border-dashed">
            <CardContent className="flex items-center justify-between p-4 text-sm">
              <span>{label}</span><Badge variant="outline">{phase}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

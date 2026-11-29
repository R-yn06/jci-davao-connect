import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { MEMBERSHIP_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { profile } = await requireUser();
  const rows: [string, string | number | null][] = [
    ["Name", [profile.first_name, profile.middle_name, profile.last_name].filter(Boolean).join(" ")],
    ["Email", profile.email],
    ["Contact number", profile.contact_number],
    ["Classification", MEMBERSHIP_LABELS[profile.membership_class]],
    ["Year joined", profile.year_joined],
    ["Professional background", profile.professional_background],
  ];
  return (
    <>
      <PageHeader title="Profile" description="Profile editing and directory privacy controls arrive in Phase 3." />
      <Card><CardContent className="divide-y p-0">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:gap-4">
            <dt className="text-sm text-muted-foreground sm:w-48">{k}</dt>
            <dd className="text-sm">{v ?? "Not provided"}</dd>
          </div>
        ))}
      </CardContent></Card>
    </>
  );
}

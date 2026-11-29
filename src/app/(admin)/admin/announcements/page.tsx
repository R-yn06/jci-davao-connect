import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Announcement Management" };

export default async function Page() {
  await requirePermission("announcements.publish");
  return <ComingSoon title="Announcement Management" phase={2} description="Administrative tools for this module." />;
}

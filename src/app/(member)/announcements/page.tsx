import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Announcements" };

export default async function Page() {
  await requirePermission("announcements.view");
  return <ComingSoon title="Announcements" phase={2} description="Official announcements." />;
}

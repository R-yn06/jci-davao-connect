import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Meeting Management" };

export default async function Page() {
  await requirePermission("meetings.manage");
  return <ComingSoon title="Meeting Management" phase={3} description="Administrative tools for this module." />;
}

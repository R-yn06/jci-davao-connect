import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Volunteer Management" };

export default async function Page() {
  await requirePermission("opportunities.manage");
  return <ComingSoon title="Volunteer Management" phase={2} description="Administrative tools for this module." />;
}

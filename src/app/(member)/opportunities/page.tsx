import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Opportunities" };

export default async function Page() {
  await requirePermission("opportunities.view");
  return <ComingSoon title="Opportunities" phase={2} description="Volunteer, rally and leadership opportunities." />;
}

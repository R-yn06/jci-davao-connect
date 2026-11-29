import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Impact Reports" };

export default async function Page() {
  await requirePermission("reports.view");
  return <ComingSoon title="Impact Reports" phase={4} description="Administrative tools for this module." />;
}

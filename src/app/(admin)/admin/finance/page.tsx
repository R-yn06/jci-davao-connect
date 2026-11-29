import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Financial Management" };

export default async function Page() {
  await requirePermission("finance.view");
  return <ComingSoon title="Financial Management" phase={4} description="Administrative tools for this module." />;
}

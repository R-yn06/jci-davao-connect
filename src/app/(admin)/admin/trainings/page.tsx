import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Training Management" };

export default async function Page() {
  await requirePermission("trainings.manage");
  return <ComingSoon title="Training Management" phase={2} description="Administrative tools for this module." />;
}

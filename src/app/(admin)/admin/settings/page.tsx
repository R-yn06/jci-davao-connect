import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "System Settings" };

export default async function Page() {
  await requirePermission("settings.manage");
  return <ComingSoon title="System Settings" phase={4} description="Administrative tools for this module." />;
}

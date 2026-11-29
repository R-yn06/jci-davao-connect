import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Meetings" };

export default async function Page() {
  await requirePermission("meetings.view");
  return <ComingSoon title="Meetings" phase={3} description="GMMs, BOD meetings and released minutes." />;
}

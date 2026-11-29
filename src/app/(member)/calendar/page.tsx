import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Calendar" };

export default async function Page() {
  await requirePermission("events.view");
  return <ComingSoon title="Calendar" phase={2} description="Organizational events and meetings." />;
}

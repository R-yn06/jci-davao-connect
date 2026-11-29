import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Event Management" };

export default async function Page() {
  await requirePermission("events.create");
  return <ComingSoon title="Event Management" phase={2} description="Administrative tools for this module." />;
}

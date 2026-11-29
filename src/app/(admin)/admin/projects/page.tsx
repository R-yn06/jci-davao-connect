import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Project Management" };

export default async function Page() {
  await requirePermission("projects.create");
  return <ComingSoon title="Project Management" phase={2} description="Administrative tools for this module." />;
}

import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Documents" };

export default async function Page() {
  await requirePermission("documents.view");
  return <ComingSoon title="Documents" phase={3} description="Organizational documents." />;
}

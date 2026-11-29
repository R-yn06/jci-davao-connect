import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Document Management" };

export default async function Page() {
  await requirePermission("documents.approve");
  return <ComingSoon title="Document Management" phase={3} description="Administrative tools for this module." />;
}

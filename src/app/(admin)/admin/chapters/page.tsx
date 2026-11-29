import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sister Chapter Management" };

export default async function Page() {
  await requirePermission("chapters.manage");
  return <ComingSoon title="Sister Chapter Management" phase={3} description="Administrative tools for this module." />;
}

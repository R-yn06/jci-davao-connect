import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Trainings" };

export default async function Page() {
  await requirePermission("trainings.view");
  return <ComingSoon title="Trainings" phase={2} description="Learning and development." />;
}

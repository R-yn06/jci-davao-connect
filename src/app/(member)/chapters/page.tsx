import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sister Chapters" };

export default async function Page() {
  await requireUser();
  return <ComingSoon title="Sister Chapters" phase={3} description="Sister chapter directory." />;
}

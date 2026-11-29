import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Members" };

export default async function Page() {
  await requireUser();
  return <ComingSoon title="Members" phase={3} description="Member directory." />;
}

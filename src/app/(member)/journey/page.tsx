import type { Metadata } from "next";
import { ComingSoon } from "@/components/common/coming-soon";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My JCI Journey" };

export default async function Page() {
  await requireUser();
  return <ComingSoon title="My JCI Journey" phase={2} description="Your participation, trainings and achievements." />;
}

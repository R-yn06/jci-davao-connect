import { Construction } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";

export function ComingSoon({ title, phase, description }: { title: string; phase: number; description: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="flex flex-col items-center rounded-lg border border-dashed bg-card px-6 py-14 text-center">
        <Construction className="mb-3 size-8 text-muted-foreground" aria-hidden />
        <p className="font-medium">Not built yet</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          This module is scheduled for Phase {phase} of the implementation plan. No data is shown because none is being collected yet.
        </p>
      </div>
    </>
  );
}

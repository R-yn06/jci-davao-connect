import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        aria-hidden
        className="flex size-9 items-center justify-center rounded-md bg-gold font-bold tracking-tight text-primary"
      >
        JCI
      </div>
      <div className="leading-tight">
        <div className={cn("text-sm font-semibold", light ? "text-white" : "text-primary")}>
          JCI Davao Connect
        </div>
        <div className={cn("text-[11px]", light ? "text-white/70" : "text-muted-foreground")}>
          Connect. Engage. Lead.
        </div>
      </div>
    </div>
  );
}

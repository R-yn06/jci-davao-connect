import { Logo } from "@/components/brand/logo";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="flex flex-col justify-between bg-sidebar px-6 py-8 text-white lg:w-[420px] lg:px-10 lg:py-12">
        <Logo light />
        <div className="hidden lg:block">
          <h1 className="text-3xl font-semibold leading-tight">The Digital Home of JCI Davao</h1>
          <p className="mt-3 max-w-sm text-sm text-white/70">
            Events, projects, trainings, governance and records for members and the Board, in one place.
          </p>
        </div>
        <p className="hidden text-xs text-white/50 lg:block">Access is by approval of the Board of Directors.</p>
      </aside>
      <main className="flex flex-1 items-start justify-center px-4 py-8 lg:items-center lg:py-12">
        <div className="w-full max-w-lg">{children}</div>
      </main>
    </div>
  );
}

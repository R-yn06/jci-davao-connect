import { Suspense } from "react";
import { PageSkeleton } from "@/components/common/page-skeleton";
import { AppShell } from "@/components/layout/app-shell";
import { logout } from "@/features/auth/actions";
import { requirePermission } from "@/lib/auth/session";
import { MEMBERSHIP_LABELS } from "@/lib/types";

async function Authed({ children }: { children: React.ReactNode }) {
  const { profile, permissions } = await requirePermission("admin.access");
  return (
    <AppShell
      variant="admin"
      permissions={[...permissions]}
      user={{ name: `${profile.first_name} ${profile.last_name}`, detail: MEMBERSHIP_LABELS[profile.membership_class] }}
      logoutAction={logout}
    >
      {children}
    </AppShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Authed>{children}</Authed>
    </Suspense>
  );
}

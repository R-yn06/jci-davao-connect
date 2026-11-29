import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { SetPasswordForm } from "@/features/auth/set-password-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set password" };

async function Guard() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?error=link");
  return <SetPasswordForm />;
}

export default function SetPasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <Logo />
        <div>
          <h1 className="text-2xl font-semibold text-primary">Choose your password</h1>
          <p className="mt-1 text-sm text-muted-foreground">This secures your JCI Davao Connect account.</p>
        </div>
        <Suspense fallback={null}>
          <Guard />
        </Suspense>
      </div>
    </main>
  );
}

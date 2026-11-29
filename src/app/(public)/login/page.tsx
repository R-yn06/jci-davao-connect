import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

async function LoginBody({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const notice =
    sp.error === "link"
      ? "That link is invalid or has expired. Request a new one."
      : sp.reason === "inactive"
        ? "Your session ended or your account is not active."
        : null;
  return (
    <>
      {notice ? <p role="alert" className="mb-4 rounded-md border bg-secondary px-3 py-2 text-sm">{notice}</p> : null}
      <LoginForm next={next} />
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-primary">Sign in</h2>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Use the account approved by the Board.</p>
      <Suspense fallback={<LoginForm />}>
        <LoginBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

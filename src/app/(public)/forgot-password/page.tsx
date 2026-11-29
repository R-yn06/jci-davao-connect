import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-primary">Reset your password</h2>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">We will email you a link to choose a new one.</p>
      <ForgotPasswordForm />
    </div>
  );
}

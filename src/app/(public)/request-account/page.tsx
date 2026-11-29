import type { Metadata } from "next";
import { RequestAccountForm } from "@/features/auth/request-account-form";

export const metadata: Metadata = { title: "Request an account" };

export default function RequestAccountPage() {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-primary">Request an account</h2>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        Submitting this form does not give you access. The Board reviews every request.
      </p>
      <RequestAccountForm />
    </div>
  );
}

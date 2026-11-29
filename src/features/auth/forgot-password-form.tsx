"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormMessage } from "@/components/forms/field";
import { requestPasswordReset } from "./actions";
import { forgotPasswordSchema, type ForgotPasswordInput } from "./schemas";

export function ForgotPasswordForm() {
  const [result, setResult] = useState<{ ok: boolean; message?: string }>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = handleSubmit((values) =>
    start(async () => setResult(await requestPasswordReset(values))),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {result?.message ? <FormMessage ok={result.ok}>{result.message}</FormMessage> : null}
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" className="h-11" {...register("email")} />
      </Field>
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null} Send reset link
      </Button>
      <Link href="/login" className="block text-center text-sm text-primary underline-offset-4 hover:underline">Back to sign in</Link>
    </form>
  );
}

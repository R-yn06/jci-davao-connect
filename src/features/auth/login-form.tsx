"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormMessage } from "@/components/forms/field";
import { login } from "./actions";
import { loginSchema, type LoginInput } from "./schemas";

export function LoginForm({ next }: { next?: string }) {
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = handleSubmit((values) => {
    setMessage(undefined);
    start(async () => {
      const res = await login(values, next);
      // On success the action redirects; a returned value is always a failure.
      if (res && !res.ok) setMessage(res.message ?? "Unable to sign in.");
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {message ? <FormMessage>{message}</FormMessage> : null}
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" inputMode="email" className="h-11" aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
      </Field>
      <Field id="password" label="Password" error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="current-password" className="h-11" {...register("password")} />
      </Field>
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null} Sign in
      </Button>
      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="text-primary underline-offset-4 hover:underline">Forgot password?</Link>
        <Link href="/request-account" className="text-primary underline-offset-4 hover:underline">Request an account</Link>
      </div>
    </form>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormMessage } from "@/components/forms/field";
import { setPassword } from "./actions";
import { setPasswordSchema, type SetPasswordInput } from "./schemas";

export function SetPasswordForm() {
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm<SetPasswordInput>({
    resolver: zodResolver(setPasswordSchema),
  });

  const onSubmit = handleSubmit((values) => {
    setMessage(undefined);
    start(async () => {
      const res = await setPassword(values);
      if (res && !res.ok) setMessage(res.message ?? "Unable to set password.");
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {message ? <FormMessage>{message}</FormMessage> : null}
      <Field id="password" label="New password" hint="At least 10 characters." error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="new-password" className="h-11" {...register("password")} />
      </Field>
      <Field id="confirm" label="Confirm password" error={errors.confirm?.message}>
        <Input id="confirm" type="password" autoComplete="new-password" className="h-11" {...register("confirm")} />
      </Field>
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null} Save password
      </Button>
    </form>
  );
}

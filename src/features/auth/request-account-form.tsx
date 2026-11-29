"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, FormMessage } from "@/components/forms/field";
import { MEMBERSHIP_LABELS } from "@/lib/types";
import { submitAccountRequest } from "./actions";
import { requestAccountSchema, type RequestAccountInput } from "./schemas";

export function RequestAccountForm() {
  const [message, setMessage] = useState<string>();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const { register, control, handleSubmit, setError, formState: { errors } } =
    useForm<RequestAccountInput>({ resolver: zodResolver(requestAccountSchema) });

  const onSubmit = handleSubmit((values) => {
    setMessage(undefined);
    start(async () => {
      const res = await submitAccountRequest(values);
      if (res.ok) return setDone(true);
      if (res.fieldErrors) {
        for (const [k, v] of Object.entries(res.fieldErrors)) {
          setError(k as keyof RequestAccountInput, { message: v[0] });
        }
      }
      setMessage(res.message);
    });
  });

  if (done) {
    return (
      <div className="space-y-4 text-center" role="status">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" aria-hidden />
        <h2 className="text-xl font-semibold text-primary">Request received</h2>
        <p className="text-sm text-muted-foreground">
          The Board will review your request. If it is approved, you will receive an email with a link to set your password. You do not have access until then.
        </p>
        <Link href="/login" className={buttonVariants({ variant: "outline", className: "h-11" })}>Back to sign in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {message ? <FormMessage>{message}</FormMessage> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="first_name" label="First name" required error={errors.first_name?.message}>
          <Input id="first_name" autoComplete="given-name" className="h-11" {...register("first_name")} />
        </Field>
        <Field id="last_name" label="Last name" required error={errors.last_name?.message}>
          <Input id="last_name" autoComplete="family-name" className="h-11" {...register("last_name")} />
        </Field>
      </div>
      <Field id="middle_name" label="Middle name" error={errors.middle_name?.message}>
        <Input id="middle_name" autoComplete="additional-name" className="h-11" {...register("middle_name")} />
      </Field>
      <Field id="email" label="Email address" required error={errors.email?.message}>
        <Input id="email" type="email" inputMode="email" autoComplete="email" className="h-11" {...register("email")} />
      </Field>
      <Field id="contact_number" label="Contact number" required error={errors.contact_number?.message}>
        <Input id="contact_number" type="tel" inputMode="tel" autoComplete="tel" className="h-11" {...register("contact_number")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="requested_class" label="Membership classification" required error={errors.requested_class?.message}>
          <Controller
            name="requested_class"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="requested_class" className="h-11 w-full"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(MEMBERSHIP_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field id="year_joined" label="Year joined" error={errors.year_joined?.message}>
          <Input id="year_joined" inputMode="numeric" maxLength={4} placeholder="e.g. 2022" className="h-11" {...register("year_joined")} />
        </Field>
      </div>
      <Field id="professional_background" label="Professional background" error={errors.professional_background?.message}>
        <Input id="professional_background" className="h-11" {...register("professional_background")} />
      </Field>
      <Field id="reason" label="Reason for requesting access" required error={errors.reason?.message}>
        <Textarea id="reason" rows={4} {...register("reason")} />
      </Field>
      {/* Honeypot: hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
      </div>
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null} Submit request
      </Button>
      <p className="text-center text-sm">
        Already approved? <Link href="/login" className="text-primary underline-offset-4 hover:underline">Sign in</Link>
      </p>
    </form>
  );
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { allow, clientIp } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import {
  forgotPasswordSchema, loginSchema, requestAccountSchema, setPasswordSchema,
  type ForgotPasswordInput, type LoginInput, type RequestAccountInput,
  type SetPasswordInput,
} from "./schemas";

const GENERIC_LOGIN_ERROR = "Incorrect email or password, or the account is not active.";

function fieldErrors(error: { flatten: () => { fieldErrors: unknown } }) {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

/** Only allow same-site relative redirects. */
function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function login(input: LoginInput, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const ip = await clientIp();
  if (!(await allow(`login:${ip}`, 20, 600)) || !(await allow(`login:${parsed.data.email}`, 8, 600))) {
    return { ok: false, message: "Too many attempts. Please wait a few minutes and try again." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, message: GENERIC_LOGIN_ERROR };

  // Account status gate: only active profiles may hold a session.
  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  redirect(safeNext(next));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const ip = await clientIp();
  if (!(await allow(`reset:${ip}`, 5, 3600)) || !(await allow(`reset:${parsed.data.email}`, 3, 3600))) {
    return { ok: false, message: "Too many requests. Please try again later." };
  }
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email);
  // Same response whether or not the account exists.
  return { ok: true, message: "If an account exists for that email, a reset link has been sent." };
}

export async function setPassword(input: SetPasswordInput): Promise<ActionResult> {
  const parsed = setPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "This link has expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, message: error.message };
  redirect("/dashboard");
}

export async function submitAccountRequest(input: RequestAccountInput): Promise<ActionResult> {
  const parsed = requestAccountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;

  // Honeypot filled: pretend success so bots learn nothing.
  if (v.website) return { ok: true, message: "Your request has been submitted." };

  const ip = await clientIp();
  if (!(await allow(`request:${ip}`, 5, 3600)) || !(await allow(`request:${v.email}`, 3, 86400))) {
    return { ok: false, message: "Too many requests. Please try again later." };
  }

  const admin = createAdminClient();

  // Do not reveal whether the email already belongs to a member.
  const { data: existing } = await admin
    .from("profiles").select("id").eq("email", v.email).maybeSingle();
  if (existing) return { ok: true, message: "Your request has been submitted." };

  const { error } = await admin.from("account_requests").insert({
    first_name: v.first_name,
    middle_name: v.middle_name || null,
    last_name: v.last_name,
    email: v.email,
    contact_number: v.contact_number,
    requested_class: v.requested_class,
    year_joined: v.year_joined ? Number(v.year_joined) : null,
    professional_background: v.professional_background || null,
    reason: v.reason,
  });
  // 23505 = a pending request for this email already exists.
  if (error && error.code !== "23505") {
    console.error("account request failed", error.message);
    return { ok: false, message: "We could not submit your request. Please try again." };
  }
  return { ok: true, message: "Your request has been submitted." };
}

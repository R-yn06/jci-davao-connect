import { z } from "zod";

const trimmed = (max: number) => z.string().trim().max(max);
const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);

export const emailField = z
  .email("Enter a valid email address")
  .max(254)
  .transform((v) => v.toLowerCase());

export const passwordField = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(72, "Use at most 72 characters");

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required").max(72),
});
export type LoginInput = z.input<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailField });
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;

export const setPasswordSchema = z
  .object({ password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });
export type SetPasswordInput = z.input<typeof setPasswordSchema>;

export const membershipClassSchema = z.enum(["active_member", "alumni", "associate_member"]);

export const requestAccountSchema = z.object({
  first_name: required("First name", 80),
  middle_name: trimmed(80).optional(),
  last_name: required("Last name", 80),
  email: emailField,
  contact_number: z
    .string()
    .trim()
    .regex(/^[+0-9()\-\s]{7,30}$/, "Enter a valid contact number"),
  requested_class: membershipClassSchema,
  year_joined: z
    .string()
    .trim()
    .regex(/^(|\d{4})$/, "Enter a four-digit year")
    .optional(),
  professional_background: trimmed(500).optional(),
  reason: z
    .string()
    .trim()
    .min(10, "Please tell us a little more (at least 10 characters)")
    .max(1000),
  // Honeypot: real users never fill this in.
  website: z.string().max(0).optional(),
});
export type RequestAccountInput = z.input<typeof requestAccountSchema>;

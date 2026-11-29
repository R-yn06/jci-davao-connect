import { z } from "zod";
import { membershipClassSchema } from "@/features/auth/schemas";

export const approveRequestSchema = z.object({
  request_id: z.uuid(),
  assigned_class: membershipClassSchema,
  role_keys: z.array(z.string().regex(/^[a-z_]+$/)).max(10).default([]),
  remarks: z.string().trim().max(2000).optional(),
});
export type ApproveRequestInput = z.input<typeof approveRequestSchema>;

export const rejectRequestSchema = z.object({
  request_id: z.uuid(),
  remarks: z.string().trim().min(3, "Add a short internal remark").max(2000),
});
export type RejectRequestInput = z.input<typeof rejectRequestSchema>;

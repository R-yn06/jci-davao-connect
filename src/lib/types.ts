export type MembershipClass = "active_member" | "alumni" | "associate_member";
export type AccountStatus = "active" | "suspended" | "inactive";
export type RequestStatus = "pending" | "approved" | "rejected";

export const MEMBERSHIP_LABELS: Record<MembershipClass, string> = {
  active_member: "Active Member",
  alumni: "Alumni",
  associate_member: "Associate Member",
};

export interface Profile {
  id: string;
  chapter_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string;
  contact_number: string | null;
  membership_class: MembershipClass;
  status: AccountStatus;
  year_joined: number | null;
  professional_background: string | null;
  bio: string | null;
  skills: string[];
  interests: string[];
  avatar_path: string | null;
  created_at: string;
}

export interface AccountRequest {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string;
  contact_number: string;
  requested_class: MembershipClass;
  year_joined: number | null;
  professional_background: string | null;
  reason: string;
  status: RequestStatus;
  assigned_class: MembershipClass | null;
  internal_remarks: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface RoleRow {
  id: string;
  key: string;
  name: string;
  description: string | null;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}

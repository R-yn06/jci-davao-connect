import {
  Archive, BarChart3, Building2, CalendarDays, ClipboardList, FileText,
  FolderKanban, GraduationCap, HandHeart, LayoutDashboard, Megaphone, Route,
  ScrollText, Settings, ShieldCheck, UserCircle, Users, UsersRound, Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Permission required to see the item. Omit for any active user. */
  permission?: string;
  /** Short label for the mobile bottom bar. */
  primary?: boolean;
}

export const MEMBER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, primary: true },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, permission: "events.view", primary: true },
  { href: "/projects", label: "Projects", icon: FolderKanban, permission: "projects.view", primary: true },
  { href: "/opportunities", label: "Opportunities", icon: HandHeart, permission: "opportunities.view" },
  { href: "/trainings", label: "Trainings", icon: GraduationCap, permission: "trainings.view" },
  { href: "/meetings", label: "Meetings", icon: ClipboardList, permission: "meetings.view" },
  { href: "/announcements", label: "Announcements", icon: Megaphone, permission: "announcements.view", primary: true },
  { href: "/chapters", label: "Sister Chapters", icon: Building2 },
  { href: "/members", label: "Members", icon: Users },
  { href: "/documents", label: "Documents", icon: FileText, permission: "documents.view" },
  { href: "/journey", label: "My JCI Journey", icon: Route },
  { href: "/profile", label: "Profile", icon: UserCircle },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/events", label: "Events", icon: CalendarDays, permission: "events.create" },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban, permission: "projects.create" },
  { href: "/admin/volunteers", label: "Volunteers", icon: HandHeart, permission: "opportunities.manage" },
  { href: "/admin/trainings", label: "Trainings", icon: GraduationCap, permission: "trainings.manage" },
  { href: "/admin/meetings", label: "Meetings", icon: ClipboardList, permission: "meetings.manage" },
  { href: "/admin/membership", label: "Membership", icon: UsersRound, permission: "membership.review" },
  { href: "/admin/chapters", label: "Sister Chapters", icon: Building2, permission: "chapters.manage" },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, permission: "announcements.publish" },
  { href: "/admin/documents", label: "Documents", icon: Archive, permission: "documents.approve" },
  { href: "/admin/reports", label: "Impact Reports", icon: BarChart3, permission: "reports.view" },
  { href: "/admin/finance", label: "Finance", icon: Wallet, permission: "finance.view" },
  { href: "/admin/users", label: "Users & Roles", icon: ShieldCheck, permission: "users.manage" },
  { href: "/admin/audit", label: "Audit Logs", icon: ScrollText, permission: "audit.view" },
  { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.manage" },
];

export function visibleNav(items: NavItem[], permissions: ReadonlySet<string>) {
  return items.filter((i) => !i.permission || permissions.has(i.permission));
}


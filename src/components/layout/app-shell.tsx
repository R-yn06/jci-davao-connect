"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu, MoreHorizontal, Shield, Home } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ADMIN_NAV, MEMBER_NAV, visibleNav, type NavItem } from "@/lib/nav/config";
import { cn } from "@/lib/utils";

interface Props {
  variant: "member" | "admin";
  permissions: string[];
  user: { name: string; detail: string };
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}

function isActive(pathname: string, href: string) {
  if (href === "/admin" || href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ items, pathname, onNavigate }: { items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                active
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <item.icon className={cn("size-4.5 shrink-0", active && "text-sidebar-primary")} aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AppShell({ variant, permissions, user, logoutAction, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const perms = new Set(permissions);
  const items = visibleNav(variant === "admin" ? ADMIN_NAV : MEMBER_NAV, perms);
  const canAdmin = perms.has("admin.access");

  const bottom =
    variant === "member"
      ? items.filter((i) => i.primary).slice(0, 4)
      : items.slice(0, 4);

  const sidebar = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-4 py-5">
        <Logo light />
        {variant === "admin" ? (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded bg-sidebar-accent px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-sidebar-primary">
            <Shield className="size-3" aria-hidden /> BOD Management
          </p>
        ) : null}
      </div>
      <nav aria-label={variant === "admin" ? "Administrative" : "Member"} className="flex-1 overflow-y-auto px-3">
        <NavLinks items={items} pathname={pathname} onNavigate={onNavigate} />
      </nav>
      <div className="space-y-2 border-t border-sidebar-border p-3">
        {canAdmin ? (
          <Link
            href={variant === "admin" ? "/dashboard" : "/admin"}
            onClick={onNavigate}
            className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent/60"
          >
            {variant === "admin" ? <Home className="size-4.5" aria-hidden /> : <Shield className="size-4.5" aria-hidden />}
            {variant === "admin" ? "Member Portal" : "BOD Management"}
          </Link>
        ) : null}
        <div className="px-3 py-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">{user.detail}</p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" className="min-h-11 w-full justify-start gap-3 text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground">
            <LogOut className="size-4.5" aria-hidden /> Sign out
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar()}</aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <Logo />
        <Button variant="ghost" size="icon" className="size-11" aria-label="Open menu" onClick={() => setOpen(true)}>
          <Menu className="size-5" />
        </Button>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-none p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          {sidebar(() => setOpen(false))}
        </SheetContent>
      </Sheet>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-8">{children}</main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-20 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {bottom.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]",
                    active ? "font-semibold text-primary" : "text-muted-foreground",
                  )}
                >
                  <item.icon className="size-5" aria-hidden />
                  <span className="max-w-full truncate px-1">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] text-muted-foreground"
            >
              <MoreHorizontal className="size-5" aria-hidden />
              More
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Frame,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Plus,
  Settings,
  User as UserIcon,
  X,
} from "lucide-react";
import { selectCurrentUser } from "@/features/profile";
import { useLogout } from "@/features/session";
import { selectUnreadNotificationsCount } from "@/features/notifications";
import { useAppSelector } from "@/store";
import { cn } from "@/shared/lib/utils";
import { LogoMark } from "@/shared/ui/logo";
import { Avatar } from "@/features/profile/components/avatar";

const navItems = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/collections", label: "Collections", icon: ImageIcon },
  { href: "/canvas", label: "Canvas", icon: Frame },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: UserIcon },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar() {
  const pathname = usePathname();
  const currentUser = useAppSelector(selectCurrentUser);
  const unread = useAppSelector(selectUnreadNotificationsCount);
  const logoutUser = useLogout();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-nav lg:flex">
      <div className="px-5 pb-2 pt-6">
        <Link href="/home" className="flex items-center gap-3 rounded-2xl p-1 transition-opacity hover:opacity-90">
          <LogoMark />
          <span>
            <span className="block font-serif text-xl font-semibold leading-none tracking-tight text-ink">Nanaven</span>
            <span className="mt-1 block text-[11px] text-ink-soft">a little place to keep things</span>
          </span>
        </Link>
      </div>

      <div className="px-4 pt-3">
        <Link
          href="/collections?new=1"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          New collection
        </Link>
      </div>

      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main navigation">
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all",
                active ? "bg-hover text-ink shadow-soft" : "text-ink-soft hover:bg-hover/60 hover:text-ink"
              )}
            >
              <Icon className={cn("h-[18px] w-[18px] transition-colors", active ? "text-primary" : "text-ink-soft group-hover:text-primary")} />
              <span className="flex-1">{item.label}</span>
              {item.href === "/notifications" && unread > 0 ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-ink">{unread > 99 ? "99+" : unread}</span>
              ) : null}
            </Link>
          );
        })}
        <div className="pt-3">
          <Link
            href="/canvas?new=1"
            className="flex items-center gap-3 rounded-2xl border border-dashed border-line px-3.5 py-2.5 text-sm font-medium text-ink-soft transition-all hover:border-primary/50 hover:text-ink"
          >
            <LayoutGrid className="h-[18px] w-[18px]" />
            Start a canvas
          </Link>
        </div>
      </nav>

      <div className="space-y-2 p-3">
        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 transition-colors hover:bg-hover"
        >
          <Avatar user={currentUser} size={38} decorations={{ ringId: "none" }} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink">{currentUser.name}</span>
            <span className="block truncate text-xs text-ink-soft">@{currentUser.username}</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={logoutUser}
          className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-hover hover:text-danger"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const logoutUser = useLogout();
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sheetOpen]);

  const items = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/collections", label: "Collections", icon: ImageIcon },
    { href: "/canvas", label: "Canvas", icon: Frame },
    { href: "/profile", label: "Profile", icon: UserIcon },
  ];

  return (
    <>
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-between rounded-[26px] border border-line bg-nav/95 px-2 py-1.5 shadow-lift backdrop-blur-md">
          {items.slice(0, 2).map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition-colors",
                  active ? "text-primary" : "text-ink-soft"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Create something new"
            aria-haspopup="dialog"
            className="mx-1 grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-ink shadow-lift transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6" />
          </button>
          {items.slice(2).map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition-colors",
                  active ? "text-primary" : "text-ink-soft"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {sheetOpen ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center lg:hidden" role="presentation">
          <div className="nv-anim-fade absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={() => setSheetOpen(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Create something new" className="nv-anim-sheet relative w-full max-w-md rounded-t-3xl border border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lift">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-ink">Start something</h2>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-hover hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              <Link href="/collections?new=1" onClick={() => setSheetOpen(false)} className="flex items-center gap-3 rounded-2xl border border-line bg-bg-soft/60 p-3.5 transition-colors hover:bg-hover">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary"><ImageIcon className="h-5 w-5" /></span>
                <span>
                  <span className="block text-sm font-semibold text-ink">New collection</span>
                  <span className="block text-xs text-ink-soft">A shared folder for pictures</span>
                </span>
              </Link>
              <Link href="/canvas?new=1" onClick={() => setSheetOpen(false)} className="flex items-center gap-3 rounded-2xl border border-line bg-bg-soft/60 p-3.5 transition-colors hover:bg-hover">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/20 text-primary"><Frame className="h-5 w-5" /></span>
                <span>
                  <span className="block text-sm font-semibold text-ink">New canvas</span>
                  <span className="block text-xs text-ink-soft">A blank board for compositions</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => { setSheetOpen(false); router.push("/home?upload=1"); }}
                className="flex w-full items-center gap-3 rounded-2xl border border-line bg-bg-soft/60 p-3.5 text-left transition-colors hover:bg-hover"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-hover text-primary"><Plus className="h-5 w-5" /></span>
                <span>
                  <span className="block text-sm font-semibold text-ink">Upload a picture</span>
                  <span className="block text-xs text-ink-soft">Add pictures to a collection</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => { setSheetOpen(false); logoutUser(); }}
                className="flex w-full items-center gap-3 rounded-2xl border border-line bg-bg-soft/60 p-3.5 text-left transition-colors hover:bg-hover"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-hover text-danger"><LogOut className="h-5 w-5" /></span>
                <span>
                  <span className="block text-sm font-semibold text-ink">Sign out</span>
                  <span className="block text-xs text-ink-soft">Switch to another profile</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

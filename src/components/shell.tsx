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
  Plus,
  Settings,
  User as UserIcon,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";

/* One continuous line that draws a little house with a cat sitting inside. */
const LOGO_PATH =
  "M 289 335 C 308 337 330 327 331 303 L 331 186 C 331 178 336 172 346 171 L 358 169 C 367 168 370 159 363 153 L 317 98 L 317 64 C 317 58 313 55 307 55 L 294 55 C 288 55 284 58 284 64 L 284 87 L 224 52 C 216 46 208 46 200 52 L 56 152 C 49 156 47 164 53 169 C 55 171 58 172 62 172 L 72 173 C 78 174 82 179 82 186 L 82 320 C 82 331 90 338 102 338 L 136 338 C 150 338 157 326 152 310 C 146 286 141 262 142 236 C 144 196 155 160 170 130 L 172 118 C 173 112 179 111 182 115 L 196 128 C 199 131 204 131 207 128 L 226 112 C 229 109 234 110 235 115 L 242 134 C 246 146 245 158 238 165 C 232 171 224 174 214 174 C 230 179 252 197 268 224 C 280 246 284 272 278 296 C 270 322 244 336 214 330 C 196 326 186 308 188 288 C 190 268 205 258 219 265 C 233 272 235 294 222 306 C 211 316 193 318 180 331";

export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={14}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-primary"
      aria-hidden
    >
      <path d={LOGO_PATH} />
    </svg>
  );
}

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/collections", label: "Collections", icon: ImageIcon },
  { href: "/canvas", label: "Canvas", icon: Frame },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: UserIcon },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar() {
  const pathname = usePathname();
  const { currentUser, collections } = useApp();
  const pendingInvites = collections.reduce((n, c) => n + c.invitations.filter((i) => i.status === "pending" && i.invitedBy !== currentUser.id).length, 0);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-nav lg:flex">
      <div className="px-5 pb-2 pt-6">
        <Link href="/" className="flex items-center gap-3 rounded-2xl p-1 transition-opacity hover:opacity-90">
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
              {item.href === "/notifications" && pendingInvites > 0 ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-ink">{pendingInvites}</span>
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

      <div className="p-3">
        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 transition-colors hover:bg-hover"
        >
          <Avatar user={currentUser} size={38} decorations={{ ringId: "none" }} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink">{currentUser.name}</span>
            <span className="block truncate text-xs text-ink-soft">@{currentUser.username}</span>
          </span>
          <BookOpen className="h-4 w-4 text-ink-soft" aria-hidden />
        </Link>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sheetOpen]);

  const items = [
    { href: "/", label: "Home", icon: Home },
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
                onClick={() => { setSheetOpen(false); router.push("/?upload=1"); }}
                className="flex w-full items-center gap-3 rounded-2xl border border-line bg-bg-soft/60 p-3.5 text-left transition-colors hover:bg-hover"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-hover text-primary"><Plus className="h-5 w-5" /></span>
                <span>
                  <span className="block text-sm font-semibold text-ink">Upload a picture</span>
                  <span className="block text-xs text-ink-soft">Add pictures to a collection</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

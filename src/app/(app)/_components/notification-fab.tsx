"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { selectUnreadNotificationsCount } from "@/features/notifications";
import { useAppSelector } from "@/store";

/** Floating notification button, matching the floating feedback button pattern. */
export function NotificationFab() {
  const pathname = usePathname();
  const unread = useAppSelector(selectUnreadNotificationsCount);
  if (pathname?.startsWith("/notifications")) return null;

  return (
    <Link
      href="/notifications"
      aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      title="Notifications"
      className="group fixed right-4 top-4 z-40 grid h-12 w-12 place-items-center rounded-full border border-line bg-surface/95 text-ink shadow-lift backdrop-blur transition-all hover:border-primary/40 hover:text-primary sm:right-6 sm:top-5 sm:h-11 sm:w-11"
    >
      <Bell className="h-5 w-5 sm:h-[18px] sm:w-[18px]" aria-hidden />
      {unread > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-ink ring-2 ring-surface">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

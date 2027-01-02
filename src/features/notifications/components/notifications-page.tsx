"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, BellRing, CheckCheck, Clock, Image as ImageIcon, Mail, Sparkles } from "lucide-react";
import { selectHydrated } from "@/store/app-slice";
import { useAppSelector } from "@/store";
import { PageHeader } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import { isInvitationNotification } from "../model";
import { selectNotifications, selectUnreadNotificationsCount } from "../selectors";
import { useNotificationActions } from "../operations";
import { NotificationItem } from "./notification-item";

type Tab = "all" | "invites" | "activity";

export default function NotificationsPage() {
  const hydrated = useAppSelector(selectHydrated);
  const notifications = useAppSelector(selectNotifications);
  const unread = useAppSelector(selectUnreadNotificationsCount);
  const { markAllRead } = useNotificationActions();
  const [tab, setTab] = useState<Tab>("all");

  const invites = notifications.filter((n) => isInvitationNotification(n.type));
  const updates = notifications.filter((n) => !isInvitationNotification(n.type));

  const shown =
    tab === "invites" ? invites : tab === "activity" ? updates : notifications;

  const tabs: Array<{ id: Tab; label: string; count: number }> = [
    { id: "all", label: "All", count: notifications.length },
    { id: "invites", label: "Invitations", count: invites.length },
    { id: "activity", label: "Updates", count: updates.length },
  ];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="A quiet little inbox"
          title="Notifications"
          subtitle="Invitations, new pictures and small updates from your shared spaces arrive here."
        />
        <button
          type="button"
          onClick={() => markAllRead()}
          disabled={unread === 0}
          className="mb-5 inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink shadow-soft transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50 sm:mb-0"
        >
          <CheckCheck className="h-4 w-4" />
          Mark all as read{unread > 0 ? ` (${unread})` : ""}
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
              tab === t.id ? "bg-primary text-primary-ink shadow-soft" : "bg-surface text-ink-soft hover:bg-hover hover:text-ink"
            )}
          >
            {t.label}
            {t.count > 0 ? <span className="rounded-full bg-black/10 px-1.5 text-[11px]">{t.count}</span> : null}
          </button>
        ))}
      </div>

      {!hydrated ? (
        <div className="h-72 rounded-3xl border border-line bg-surface" />
      ) : shown.length === 0 ? (
        <EmptyNotifications tab={tab} />
      ) : (
        <div className="space-y-4">
          {tab === "all" && invites.length > 0 && updates.length > 0 ? (
            <>
              <section>
                <h2 className="mb-2 font-serif text-lg font-semibold text-ink">Invitations</h2>
                <ul className="space-y-2.5">
                  {invites.map((n) => (
                    <NotificationItem key={n.id} notification={n} />
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="mb-2 font-serif text-lg font-semibold text-ink">Updates</h2>
                <ul className="space-y-2.5">
                  {updates.map((n) => (
                    <NotificationItem key={n.id} notification={n} />
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <ul className="space-y-2.5">
              {shown.map((n) => (
                <NotificationItem key={n.id} notification={n} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyNotifications({ tab }: { tab: Tab }) {
  const copy =
    tab === "invites"
      ? { title: "No invitations waiting", text: "When someone invites you to a shared collection or canvas, it will appear here." }
      : tab === "activity"
      ? { title: "No updates yet", text: "New pictures, role changes and small updates from your shared spaces will show up here." }
      : { title: "Nothing here yet — and that is okay", text: "This is where invitations and gentle updates will land. For now, your little corner is quiet. Enjoy the calm." };
  return (
    <div className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 text-center shadow-soft sm:py-20">
      <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -right-10 h-56 w-56 rounded-full bg-primary/15 blur-3xl" aria-hidden />

      {/* Illustration */}
      <div className="relative mx-auto mb-7 h-44 w-44" aria-hidden>
        <span className="absolute inset-0 rounded-full border border-dashed border-primary/30" />
        <span className="absolute inset-4 rounded-full bg-bg-soft" />
        <span className="absolute left-1/2 top-1/2 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary shadow-soft">
          <Bell className="h-10 w-10" />
        </span>
        <span className="nv-float absolute -right-1 top-4 grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface text-accent shadow-soft"><Mail className="h-4 w-4" /></span>
        <span className="nv-float absolute -left-2 bottom-6 grid h-9 w-9 place-items-center rounded-2xl border border-line bg-surface text-primary shadow-soft" style={{ animationDelay: "0.8s" }}><Sparkles className="h-4 w-4" /></span>
        <span className="nv-twinkle absolute right-6 bottom-1 text-primary"><BellRing className="h-4 w-4" /></span>
        <span className="nv-twinkle absolute left-8 top-0 text-accent" style={{ animationDelay: "1.2s" }}><Clock className="h-4 w-4" /></span>
        <span className="absolute -bottom-1 left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-primary/10 blur-sm" />
      </div>

      <h2 className="relative font-serif text-2xl font-semibold text-ink">{copy.title}</h2>
      <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{copy.text}</p>
      <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link href="/collections" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover">
          <ImageIcon className="h-4 w-4" /> Browse collections
        </Link>
        <Link href="/home" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105">
          Back to home
        </Link>
      </div>
    </div>
  );
}

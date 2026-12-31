"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, BellRing, Check, Clock, Image as ImageIcon, Mail, Sparkles, UserPlus, X } from "lucide-react";
import { selectCollections, useCollectionActions } from "@/features/collections";
import { selectCurrentUser } from "@/features/profile";
import { selectHydrated } from "@/store/app-slice";
import { useAppSelector } from "@/store";
import { formatDate, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "@/features/profile/components/avatar";
import { PageHeader } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import { useToast } from "@/store/toasts-slice";

type Tab = "all" | "invites" | "activity";

export default function NotificationsPage() {
  const hydrated = useAppSelector(selectHydrated);
  const collections = useAppSelector(selectCollections);
  const collectionsById = useAppSelector((s) => s.collections.byId);
  const usersById = useAppSelector((s) => s.users.byId);
  const currentUser = useAppSelector(selectCurrentUser);
  const activity = useAppSelector((s) => s.activity);
  const { respondInvitation } = useCollectionActions();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("all");

  const invites = collections.flatMap((c) =>
    c.invitations
      .filter((i) => i.userId === currentUser.id && i.status === "pending")
      .map((i) => ({ collection: c, invitation: i }))
  );
  const activityItems = [...activity].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  const accept = async (collectionId: string, invitationId: string) => {
    const col = collectionsById[collectionId];
    const ok = await respondInvitation(collectionId, invitationId, "accepted");
    if (ok) toast(`You joined ${col?.name ?? "the collection"}.`);
  };
  const decline = async (collectionId: string, invitationId: string) => {
    const ok = await respondInvitation(collectionId, invitationId, "declined");
    if (ok) toast("Invitation declined.");
  };

  const showInvites = tab !== "activity";
  const showActivity = tab !== "invites";
  const nothing = invites.length === 0 && activityItems.length === 0;

  return (
    <div>
      <PageHeader
        eyebrow="A quiet little inbox"
        title="Notifications"
        subtitle="Invitations, new pictures and small updates from your shared spaces will arrive here."
      />

      <div className="mb-5 flex gap-2">
        {([
          { id: "all", label: "All", count: invites.length + activityItems.length },
          { id: "invites", label: "Invitations", count: invites.length },
          { id: "activity", label: "Activity", count: activityItems.length },
        ] as Array<{ id: Tab; label: string; count: number }>).map((t) => (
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
      ) : nothing ? (
        <EmptyNotifications tab={tab} />
      ) : (
        <div className="space-y-6">
          {showInvites && invites.length > 0 ? (
            <section>
              <h2 className="mb-2 font-serif text-lg font-semibold text-ink">Invitations</h2>
              <ul className="space-y-2.5">
                {invites.map(({ collection, invitation }) => (
                  <li key={invitation.id} className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-4 shadow-soft sm:flex-row sm:items-center">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><UserPlus className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink"><span className="font-semibold">{usersById[invitation.invitedBy]?.name ?? "Someone"}</span> invited you to <span className="font-semibold">{collection.name}</span>.</p>
                      <p className="text-xs text-ink-soft">{formatDate(invitation.invitedAt)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void decline(collection.id, invitation.id)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold text-ink hover:bg-hover"><X className="h-4 w-4" /> Decline</button>
                      <button type="button" onClick={() => void accept(collection.id, invitation.id)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-primary-ink shadow-soft hover:brightness-105"><Check className="h-4 w-4" /> Accept</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {showActivity && activityItems.length > 0 ? (
            <section>
              <h2 className="mb-2 font-serif text-lg font-semibold text-ink">Recent activity</h2>
              <ul className="space-y-2">
                {activityItems.map((a) => {
                  const actor = usersById[a.userId];
                  const coll = a.collectionId ? collectionsById[a.collectionId] : null;
                  return (
                    <li key={a.id} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3.5">
                      <Avatar user={actor} size={34} />
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="text-ink"><span className="font-semibold">{a.userId === currentUser.id ? "You" : actor?.name ?? "Someone"}</span> <span className="text-ink-soft">{a.text}.</span></p>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {timeAgo(a.createdAt)}
                          {coll ? <> · <Link href={`/collections/${coll.id}`} className="text-primary hover:underline">Open</Link></> : null}
                          {a.canvasId ? <> · <Link href={`/canvas/${a.canvasId}`} className="text-primary hover:underline">Open canvas</Link></> : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

function EmptyNotifications({ tab }: { tab: Tab }) {
  const copy =
    tab === "invites"
      ? { title: "No invitations waiting", text: "When someone invites you to a shared collection, it will appear here." }
      : tab === "activity"
      ? { title: "No activity yet", text: "New pictures, collaborators and canvas edits will show up here as they happen." }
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

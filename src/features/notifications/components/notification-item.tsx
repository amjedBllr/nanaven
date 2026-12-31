"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Frame,
  Image as ImageIcon,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import type { AppNotification } from "../model";
import { useNotificationActions } from "../operations";
import { useAppSelector } from "@/store";
import { cn, formatDate, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "@/features/profile/components/avatar";

type Tone = "primary" | "accent" | "danger" | "neutral";

const toneClass: Record<Tone, string> = {
  primary: "bg-primary/15 text-primary",
  accent: "bg-accent/25 text-primary",
  danger: "bg-danger/15 text-danger",
  neutral: "bg-hover text-ink-soft",
};

/** Pick the component for a notification type. */
export function NotificationItem({ notification }: { notification: AppNotification }) {
  switch (notification.type) {
    case "collection_invitation":
      return <CollectionInvitationNotification notification={notification} />;
    case "canvas_invitation":
      return <CanvasInvitationNotification notification={notification} />;
    case "invitation_accepted":
      return <InvitationAcceptedNotification notification={notification} />;
    case "invitation_declined":
      return <InvitationDeclinedNotification notification={notification} />;
    case "picture_added":
      return <PictureAddedNotification notification={notification} />;
    case "role_changed":
      return <RoleChangedNotification notification={notification} />;
    case "member_removed":
      return <MemberRemovedNotification notification={notification} />;
    case "welcome":
      return <WelcomeNotification notification={notification} />;
    case "system":
    default:
      return <SystemNotification notification={notification} />;
  }
}

/** Shared frame for every notification type: icon, text, actor link and read/delete controls. */
function NotificationShell({
  notification,
  icon,
  tone = "primary",
  label,
  children,
  actions,
}: {
  notification: AppNotification;
  icon: ReactNode;
  tone?: Tone;
  /** Short screen-reader label for this notification type. */
  label: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const { markRead, remove } = useNotificationActions();
  const actor = useAppSelector((s) => (notification.actorId ? s.users.byId[notification.actorId] : undefined));
  const unread = !notification.isRead;

  return (
    <li
      className={cn(
        "nv-anim-up rounded-3xl border p-4 shadow-soft transition-colors",
        unread ? "border-primary/40 bg-surface" : "border-line bg-surface/70"
      )}
      aria-label={label}
    >
      <div className="flex items-start gap-3">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl", toneClass[tone])}>
          {icon}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-ink">
              {unread ? (
                <span className="mr-1.5 inline-block h-2 w-2 -translate-y-0.5 rounded-full bg-primary" aria-label="Unread" />
              ) : null}
              {notification.title}
            </p>
            <button
              type="button"
              onClick={() => markRead(notification.id, !notification.isRead)}
              title={unread ? "Mark as read" : "Mark as unread"}
              aria-label={unread ? "Mark as read" : "Mark as unread"}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-primary"
            >
              {unread ? <Check className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => remove(notification.id)}
              title="Delete notification"
              aria-label="Delete notification"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-0.5 text-sm leading-relaxed text-ink-soft">{children}</div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
            {actor ? (
              <Link
                href={`/profile/${actor.id}`}
                className="inline-flex items-center gap-1.5 font-semibold text-ink-soft transition-colors hover:text-primary"
              >
                <Avatar user={actor} size={18} />
                {actor.name}
              </Link>
            ) : null}
            <span title={formatDate(notification.createdAt)}>{timeAgo(notification.createdAt)}</span>
            {notification.link && !notification.link.includes("?") ? (
              <Link href={notification.link} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                Open <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>

          {actions ? <div className="mt-3 flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
    </li>
  );
}

function AcceptDecline({
  notification,
  acceptLabel,
  busy,
  onAnswer,
}: {
  notification: AppNotification;
  acceptLabel: string;
  busy: "accepted" | "declined" | null;
  onAnswer: (status: "accepted" | "declined") => void;
}) {
  if (notification.invitationStatus !== "pending") {
    const label =
      notification.invitationStatus === "accepted"
        ? "Accepted"
        : notification.invitationStatus === "declined"
        ? "Declined"
        : "No longer available";
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
          notification.invitationStatus === "accepted"
            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
            : notification.invitationStatus === "declined"
            ? "bg-danger/10 text-danger"
            : "bg-hover text-ink-soft"
        )}
      >
        {notification.invitationStatus === "accepted" ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
        {label}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => onAnswer("accepted")}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105 active:scale-[0.97] disabled:opacity-60"
      >
        <Check className="h-4 w-4" /> {busy === "accepted" ? "Joining…" : acceptLabel}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => onAnswer("declined")}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover active:scale-[0.97] disabled:opacity-60"
      >
        <X className="h-4 w-4" /> {busy === "declined" ? "Declining…" : "Decline"}
      </button>
    </>
  );
}

function CollectionInvitationNotification({ notification }: { notification: AppNotification }) {
  const { respondInvitation } = useNotificationActions();
  const [busy, setBusy] = useState<"accepted" | "declined" | null>(null);
  const name = notification.entityName ?? "a collection";

  const answer = async (status: "accepted" | "declined") => {
    setBusy(status);
    await respondInvitation(notification, status);
    setBusy(null);
  };

  return (
    <NotificationShell
      notification={notification}
      icon={<UserPlus className="h-5 w-5" />}
      tone="primary"
      label="Collection invitation"
      actions={
        <AcceptDecline
          notification={notification}
          acceptLabel="Accept"
          busy={busy}
          onAnswer={(status) => void answer(status)}
        />
      }
    >
      <p>
        You are invited to join <span className="font-semibold text-ink">{name}</span> as a collaborator. Accept to
        see its pictures and help keep it.
      </p>
    </NotificationShell>
  );
}

function CanvasInvitationNotification({ notification }: { notification: AppNotification }) {
  const { respondInvitation } = useNotificationActions();
  const [busy, setBusy] = useState<"accepted" | "declined" | null>(null);
  const name = notification.entityName ?? "a canvas";

  const answer = async (status: "accepted" | "declined") => {
    setBusy(status);
    await respondInvitation(notification, status);
    setBusy(null);
  };

  return (
    <NotificationShell
      notification={notification}
      icon={<Frame className="h-5 w-5" />}
      tone="accent"
      label="Canvas invitation"
      actions={
        <AcceptDecline
          notification={notification}
          acceptLabel="Join canvas"
          busy={busy}
          onAnswer={(status) => void answer(status)}
        />
      }
    >
      <p>
        You are invited to work on the canvas <span className="font-semibold text-ink">{name}</span>. Accept to open
        it with the permissions the owner set.
      </p>
    </NotificationShell>
  );
}

function InvitationAcceptedNotification({ notification }: { notification: AppNotification }) {
  const name = notification.entityName ?? "your shared space";
  return (
    <NotificationShell
      notification={notification}
      icon={<CheckCheck className="h-5 w-5" />}
      tone="primary"
      label="Invitation accepted"
    >
      <p>
        Your invitation to <span className="font-semibold text-ink">{name}</span> was accepted. The new collaborator
        can now open it.
      </p>
    </NotificationShell>
  );
}

function InvitationDeclinedNotification({ notification }: { notification: AppNotification }) {
  const name = notification.entityName ?? "your shared space";
  return (
    <NotificationShell
      notification={notification}
      icon={<X className="h-5 w-5" />}
      tone="neutral"
      label="Invitation declined"
    >
      <p>
        Your invitation to <span className="font-semibold text-ink">{name}</span> was declined. You can invite
        someone else whenever you like.
      </p>
    </NotificationShell>
  );
}

function PictureAddedNotification({ notification }: { notification: AppNotification }) {
  const name = notification.entityName ?? "a collection";
  return (
    <NotificationShell
      notification={notification}
      icon={<ImageIcon className="h-5 w-5" />}
      tone="accent"
      label="New picture"
      actions={
        notification.link ? (
          <Link
            href={notification.link}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover"
          >
            View picture <ArrowRight className="h-4 w-4" />
          </Link>
        ) : null
      }
    >
      <p>
        A new picture is now in <span className="font-semibold text-ink">{name}</span>.
      </p>
    </NotificationShell>
  );
}

function RoleChangedNotification({ notification }: { notification: AppNotification }) {
  const name = notification.entityName ?? "a shared space";
  const role = notification.role === "editor" ? "an editor" : notification.role === "viewer" ? "a viewer" : "a member";
  return (
    <NotificationShell
      notification={notification}
      icon={<ShieldCheck className="h-5 w-5" />}
      tone="primary"
      label="Role changed"
    >
      <p>
        Your role in <span className="font-semibold text-ink">{name}</span> is now {role}.
      </p>
    </NotificationShell>
  );
}

function MemberRemovedNotification({ notification }: { notification: AppNotification }) {
  const name = notification.entityName ?? "a shared space";
  return (
    <NotificationShell
      notification={notification}
      icon={<UserMinus className="h-5 w-5" />}
      tone="danger"
      label="Removed from a shared space"
    >
      <p>
        You no longer have access to <span className="font-semibold text-ink">{name}</span>.
      </p>
    </NotificationShell>
  );
}

function WelcomeNotification({ notification }: { notification: AppNotification }) {
  return (
    <NotificationShell
      notification={notification}
      icon={<Sparkles className="h-5 w-5" />}
      tone="accent"
      label="Welcome"
      actions={
        <Link
          href="/home"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105"
        >
          Open your home <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      <p>{notification.body || "Your little place is ready. Start a collection or a canvas whenever you like."}</p>
    </NotificationShell>
  );
}

function SystemNotification({ notification }: { notification: AppNotification }) {
  return (
    <NotificationShell notification={notification} icon={<Bell className="h-5 w-5" />} tone="neutral" label="Update">
      <p>{notification.body}</p>
    </NotificationShell>
  );
}

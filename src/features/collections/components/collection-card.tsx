"use client";

import Link from "next/link";
import { Archive, Globe2, Image as ImageIcon, Lock, MoreHorizontal, Trash2, Users } from "lucide-react";
import type { Collection } from "../model";
import { selectCurrentUser, selectUserById } from "@/features/profile";
import { selectPictureCountByCollection } from "@/features/pictures";
import { useAppSelector } from "@/store";
import { formatDate, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "@/features/profile/components/avatar";
import { PictureImage } from "@/features/pictures/components/pictures";
import { Badge, Dropdown, MenuItem } from "@/shared/ui";

export function PrivacyBadge({ privacy }: { privacy: Collection["privacy"] }) {
  if (privacy === "public") {
    return <Badge tone="accent"><Globe2 className="h-3 w-3" /> Public</Badge>;
  }
  if (privacy === "shared") {
    return <Badge tone="primary"><Users className="h-3 w-3" /> Shared</Badge>;
  }
  return <Badge><Lock className="h-3 w-3" /> Private</Badge>;
}

export function CollectionCard({
  collection,
  view = "grid",
  onArchive,
  onDelete,
}: {
  collection: Collection;
  view?: "grid" | "list";
  onArchive?: (c: Collection) => void;
  onDelete?: (c: Collection) => void;
}) {
  const currentUser = useAppSelector(selectCurrentUser);
  const owner = useAppSelector((s) => selectUserById(s, collection.ownerId));
  const counts = useAppSelector(selectPictureCountByCollection);
  const usersById = useAppSelector((s) => s.users.byId);
  const count = counts[collection.id] ?? 0;
  const isOwner = collection.ownerId === currentUser.id;
  const memberUsers = collection.members.slice(0, 4).map((m) => usersById[m.userId]);
  const listMemberUsers = collection.members.slice(0, 3).map((m) => usersById[m.userId]);

  if (view === "list") {
    return (
      <div className="group flex items-center gap-4 rounded-3xl border border-line bg-surface p-3 shadow-soft transition-all hover:-translate-y-0.5">
        <Link href={`/collections/${collection.id}`} className="relative block h-20 w-28 shrink-0 overflow-hidden rounded-2xl sm:h-24 sm:w-36">
          <PictureImage src={collection.cover} alt={collection.name} className="h-full w-full" imgClassName="transition-transform duration-500 group-hover:scale-105" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/collections/${collection.id}`} className="truncate font-serif text-base font-semibold text-ink hover:text-primary sm:text-lg">{collection.name}</Link>
            <PrivacyBadge privacy={collection.privacy} />
            {collection.archived ? <Badge><Archive className="h-3 w-3" /> Archived</Badge> : null}
          </div>
          <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{collection.description || "No description yet."}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> {count} picture{count === 1 ? "" : "s"}</span>
            <span>by {isOwner ? "you" : owner?.name}</span>
            <span>Updated {timeAgo(collection.updatedAt)}</span>
          </div>
        </div>
        <div className="hidden items-center -space-x-2 pr-1 sm:flex">
          {collection.members.slice(0, 3).map((m, i) => (
            <Avatar key={m.userId} user={listMemberUsers[i]} size={28} className="ring-2 ring-surface rounded-full" />
          ))}
        </div>
        <Dropdown
          trigger={(p) => (
            <button type="button" {...p} aria-label={`Options for ${collection.name}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover hover:text-ink">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        >
          {(close) => (
            <>
              <Link href={`/collections/${collection.id}`} onClick={close} className="block">
                <MenuItem icon={<ImageIcon />}>Open collection</MenuItem>
              </Link>
              {isOwner && onArchive ? (
                <MenuItem icon={<Archive />} onClick={() => { close(); onArchive(collection); }}>
                  {collection.archived ? "Restore collection" : "Archive collection"}
                </MenuItem>
              ) : null}
              {isOwner && onDelete ? (
                <MenuItem icon={<Trash2 />} danger onClick={() => { close(); onDelete(collection); }}>Delete collection</MenuItem>
              ) : null}
            </>
          )}
        </Dropdown>
      </div>
    );
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/collections/${collection.id}`} className="relative block aspect-[16/10] overflow-hidden">
        <PictureImage src={collection.cover} alt={collection.name} className="h-full w-full" imgClassName="transition-transform duration-500 group-hover:scale-[1.04]" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft backdrop-blur"><PrivacyBadge privacy={collection.privacy} /></span>
          {collection.archived ? (
            <span className="rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft backdrop-blur">Archived</span>
          ) : null}
        </div>
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          <ImageIcon className="h-3 w-3" /> {count}
        </span>
      </Link>

      <div className="absolute right-2.5 top-2.5">
        <Dropdown
          trigger={(p) => (
            <button type="button" {...p} aria-label={`Options for ${collection.name}`} className="grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur transition-colors hover:bg-surface">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        >
          {(close) => (
            <>
              <Link href={`/collections/${collection.id}`} onClick={close} className="block">
                <MenuItem icon={<ImageIcon />}>Open collection</MenuItem>
              </Link>
              {isOwner && onArchive ? (
                <MenuItem icon={<Archive />} onClick={() => { close(); onArchive(collection); }}>
                  {collection.archived ? "Restore collection" : "Archive collection"}
                </MenuItem>
              ) : null}
              {isOwner && onDelete ? (
                <MenuItem icon={<Trash2 />} danger onClick={() => { close(); onDelete(collection); }}>Delete collection</MenuItem>
              ) : null}
            </>
          )}
        </Dropdown>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/collections/${collection.id}`} className="font-serif text-lg font-semibold leading-snug text-ink transition-colors hover:text-primary">
          {collection.name}
        </Link>
        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-soft">
          {collection.description || "No description yet."}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center -space-x-2">
            {collection.members.slice(0, 4).map((m, i) => (
              <Avatar key={m.userId} user={memberUsers[i]} size={26} className="rounded-full ring-2 ring-surface" />
            ))}
            {collection.members.length > 4 ? (
              <span className="grid h-[26px] w-[26px] place-items-center rounded-full bg-hover text-[10px] font-semibold text-ink-soft ring-2 ring-surface">+{collection.members.length - 4}</span>
            ) : null}
          </div>
          <span className="truncate text-[11px] text-ink-soft">
            {isOwner ? "Owned by you" : `By ${owner?.name ?? "Unknown"}`} · {timeAgo(collection.updatedAt)}
          </span>
        </div>
      </div>
    </article>
  );
}

export function OwnerLabel({ collection }: { collection: Collection }) {
  const currentUser = useAppSelector(selectCurrentUser);
  const owner = useAppSelector((s) => selectUserById(s, collection.ownerId));
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
      <Avatar user={owner} size={24} />
      <span>
        <span className="font-semibold text-ink">{owner?.name ?? "Unknown"}</span>
        {collection.ownerId === currentUser.id ? " (you)" : ""} · owner
      </span>
      <span className="hidden sm:inline text-xs">· Created {formatDate(collection.createdAt)}</span>
    </span>
  );
}

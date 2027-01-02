"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  Maximize2,
} from "lucide-react";
import type { Collection } from "@/features/collections";
import type { Picture } from "../model";
import { selectCanDeletePicture } from "../selectors";
import { selectUserById } from "@/features/profile";
import { useAppSelector } from "@/store";
import { cn, downloadDataUrl, formatDate, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "@/features/profile/components/avatar";
import { Button, ConfirmDialog, Dialog, Dropdown, Field, Input, MenuItem, Textarea } from "@/shared/ui";
import { usePictureActions } from "../operations";
import { useToast } from "@/store/toasts-slice";
import { isImageLoaded, markImageLoaded, optimizedImageUrl } from "@/shared/lib/image-cache";

export function PictureImage({
  src,
  alt,
  className,
  imgClassName,
  imgStyle,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  imgStyle?: React.CSSProperties;
}) {
  const displaySrc = src ? optimizedImageUrl(src) : null;
  const [failed, setFailed] = useState(false);
  // An image that was already loaded stays visible with no skeleton flash on route changes.
  const [loaded, setLoaded] = useState(() => isImageLoaded(displaySrc));
  useEffect(() => {
    setFailed(false);
    setLoaded(isImageLoaded(displaySrc));
  }, [displaySrc]);

  if (!displaySrc || failed) {
    return (
      <div className={cn("grid place-items-center bg-bg-soft text-ink-soft", className)}>
        <ImageIcon className="h-8 w-8 opacity-40" aria-hidden />
      </div>
    );
  }
  return (
    <div className={cn("relative overflow-hidden bg-bg-soft", className)}>
      {!loaded ? <div className="nv-skeleton absolute inset-0" aria-hidden /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={displaySrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => { markImageLoaded(displaySrc); setLoaded(true); }}
        onError={() => setFailed(true)}
        style={imgStyle}
        className={cn("h-full w-full object-cover transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0", imgClassName)}
        draggable={false}
      />
    </div>
  );
}

/* ----------------------------- Edit caption dialog ----------------------------- */
export function EditPictureDialog({
  picture,
  open,
  onClose,
}: {
  picture: Picture | null;
  open: boolean;
  onClose: () => void;
}) {
  const { updatePicture } = usePictureActions();
  const { toast } = useToast();
  const [caption, setCaption] = useState("");
  const [description, setDescription] = useState("");
  useEffect(() => {
    if (picture) {
      setCaption(picture.caption);
      setDescription(picture.description);
    }
  }, [picture]);

  if (!picture) return null;
  const save = async () => {
    const ok = await updatePicture(picture.id, { caption: caption.trim(), description: description.trim() });
    if (!ok) return;
    toast("Picture details updated.");
    onClose();
  };
  return (
    <EditDialogShell open={open} onClose={onClose} title="Edit picture" onSave={save}>
      <Field label="Caption" htmlFor="pic-caption" optional>
        <Input id="pic-caption" value={caption} maxLength={140} onChange={(e) => setCaption(e.target.value)} placeholder="A short caption" />
      </Field>
      <Field label="Description" htmlFor="pic-desc" optional>
        <Textarea id="pic-desc" value={description} maxLength={600} onChange={(e) => setDescription(e.target.value)} placeholder="A note about this picture" />
      </Field>
    </EditDialogShell>
  );
}

function EditDialogShell({
  open,
  onClose,
  title,
  onSave,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onSave: () => void | Promise<void>;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void onSave()}>Save changes</Button>
        </>
      }
    >
      <div className="space-y-4">{children}</div>
    </Dialog>
  );
}

/* ------------------------------- PictureCard ------------------------------- */
export function PictureCard({
  picture,
  collection,
  onOpen,
  variant = "grid",
}: {
  picture: Picture;
  collection: Collection | undefined;
  onOpen: (p: Picture) => void;
  variant?: "grid" | "feed";
}) {
  const uploader = useAppSelector((s) => selectUserById(s, picture.uploaderId));
  const allowed = useAppSelector((s) => selectCanDeletePicture(s, picture.id));
  const { removePicture } = usePictureActions();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const radius = collection?.appearance.cardRadius ?? 18;
  const shadow = collection?.appearance.cardShadow;
  const frame = collection?.appearance.frame ?? "none";

  const download = async () => {
    if (picture.url.startsWith("data:")) {
      downloadDataUrl(picture.url, `${picture.caption || "nanaven-picture"}.jpg`);
      toast("Picture downloaded.");
      return;
    }
    try {
      const res = await fetch(picture.url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      downloadDataUrl(url, `${picture.caption || "nanaven-picture"}.jpg`);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast("Picture downloaded.");
    } catch {
      window.open(picture.url, "_blank", "noopener");
    }
  };

  const menu = (close: () => void) => (
    <>
      <MenuItem icon={<Maximize2 />} onClick={() => { close(); onOpen(picture); }}>Open</MenuItem>
      <MenuItem icon={<Pencil />} onClick={() => { close(); setEditing(true); }}>Edit caption</MenuItem>
      <MenuItem icon={<Download />} onClick={() => { close(); void download(); }}>Download</MenuItem>
      {allowed ? (
        <MenuItem icon={<Trash2 />} danger onClick={() => { close(); setConfirming(true); }}>Delete</MenuItem>
      ) : (
        <MenuItem icon={<Trash2 />} disabled>Only the uploader can delete</MenuItem>
      )}
    </>
  );

  return (
    <>
      <figure
        className={cn(
          "group relative overflow-hidden border border-line bg-surface transition-all duration-300 hover:-translate-y-0.5",
          shadow && "shadow-soft",
          frame === "polaroid" && "border-b-[14px] border-b-surface p-2 pb-0",
          variant === "feed" && "sm:flex sm:items-stretch"
        )}
        style={{ borderRadius: frame === "polaroid" ? 8 : radius }}
      >
        <button
          type="button"
          onClick={() => onOpen(picture)}
          className={cn(
            "relative block w-full overflow-hidden text-left focus-visible:outline-offset-4",
            variant === "feed" ? "sm:w-2/5 sm:shrink-0" : ""
          )}
          style={{ borderRadius: frame === "polaroid" ? 6 : radius }}
          aria-label={`Open picture: ${picture.caption || "untitled"}`}
        >
          <PictureImage
            src={picture.url}
            alt={picture.caption || "Picture"}
            className={cn("w-full", variant === "feed" ? "h-56 sm:h-full sm:min-h-[220px]" : "aspect-[4/3]")}
            imgClassName="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        <div className={cn("absolute right-2 top-2 z-10 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100", "data-[open=true]:opacity-100")}>
          <Dropdown
            trigger={(p) => (
              <button
                type="button"
                {...p}
                aria-label="Picture options"
                className="grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur transition-colors hover:bg-surface"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            )}
          >
            {menu}
          </Dropdown>
        </div>

        <figcaption className={cn("flex flex-col gap-1.5 p-3.5", variant === "feed" && "sm:flex-1 sm:justify-center sm:p-6")}>
          {picture.caption ? (
            <p className={cn("font-medium text-ink", variant === "feed" ? "text-lg" : "line-clamp-2 text-sm")}>{picture.caption}</p>
          ) : (
            <p className="text-sm italic text-ink-soft">No caption yet</p>
          )}
          {variant === "feed" && picture.description ? (
            <p className="text-sm leading-relaxed text-ink-soft">{picture.description}</p>
          ) : null}
          <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-soft">
            <Link href={`/profile/${picture.uploaderId}`} aria-label={`Open ${uploader?.name ?? "uploader"}'s profile`} className="shrink-0 rounded-full transition-transform hover:scale-105">
              <Avatar user={uploader} size={20} />
            </Link>
            <Link href={`/profile/${picture.uploaderId}`} className="truncate font-medium text-ink-soft hover:text-primary hover:underline">{uploader?.name ?? "Unknown"}</Link>
            <span aria-hidden>·</span>
            <time dateTime={picture.createdAt}>{timeAgo(picture.createdAt)}</time>
          </div>
        </figcaption>
      </figure>

      <EditPictureDialog picture={picture} open={editing} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this picture?"
        message="The picture will be removed from this collection. This cannot be undone."
        confirmLabel="Delete picture"
        onConfirm={async () => {
          const ok = await removePicture(picture.id);
          setConfirming(false);
          if (ok) toast("Picture deleted.");
        }}
      />
    </>
  );
}

/* ------------------------------ PictureLightbox ------------------------------ */
export function PictureLightbox({
  pictures,
  index,
  onIndexChange,
  onClose,
  collection,
}: {
  pictures: Picture[];
  index: number | null;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  collection: Collection | undefined;
}) {
  const { removePicture } = usePictureActions();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const picture = index !== null ? pictures[index] : undefined;
  const uploader = useAppSelector((s) => (picture ? selectUserById(s, picture.uploaderId) : undefined));
  const allowed = useAppSelector((s) => (picture ? selectCanDeletePicture(s, picture.id) : false));

  const go = useCallback(
    (dir: number) => {
      if (index === null || pictures.length < 2) return;
      onIndexChange((index + dir + pictures.length) % pictures.length);
    },
    [index, pictures.length, onIndexChange]
  );

  useEffect(() => {
    if (index === null) return;
    const prev = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [index, onClose, go]);

  if (index === null || !picture) return null;

  const download = async () => {
    if (picture.url.startsWith("data:")) {
      downloadDataUrl(picture.url, `${picture.caption || "nanaven-picture"}.jpg`);
      return;
    }
    try {
      const res = await fetch(picture.url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      downloadDataUrl(url, `${picture.caption || "nanaven-picture"}.jpg`);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      window.open(picture.url, "_blank", "noopener");
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black/80 backdrop-blur-sm nv-anim-fade" role="dialog" aria-modal="true" aria-label="Picture viewer">
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link href={`/profile/${picture.uploaderId}`} aria-label={`Open ${uploader?.name ?? "uploader"}'s profile`} className="shrink-0 rounded-full transition-transform hover:scale-105">
            <Avatar user={uploader} size={28} />
          </Link>
          <Link href={`/profile/${picture.uploaderId}`} className="truncate font-medium hover:underline">{uploader?.name}</Link>
          <span className="opacity-60">·</span>
          <span className="shrink-0 opacity-75">{formatDate(picture.createdAt)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => void download()} aria-label="Download picture" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
            <Download className="h-4 w-4" />
          </button>
          {allowed ? (
            <button type="button" onClick={() => setConfirming(true)} aria-label="Delete picture" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-colors hover:bg-red-500/70">
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close viewer" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-3 sm:px-16">
        {pictures.length > 1 ? (
          <button type="button" onClick={() => go(-1)} aria-label="Previous picture" className="absolute left-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 sm:left-5">
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : null}
        <button type="button" onClick={onClose} aria-label="Close viewer" className="absolute inset-0 cursor-zoom-out" tabIndex={-1} />
        <div className="relative z-[5] flex max-h-full max-w-full flex-col overflow-hidden rounded-2xl bg-surface shadow-lift sm:flex-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={picture.id}
            src={optimizedImageUrl(picture.url)}
            alt={picture.caption || "Picture"}
            decoding="async"
            onLoad={() => markImageLoaded(optimizedImageUrl(picture.url))}
            className="nv-anim-fade max-h-[58dvh] w-full object-contain bg-black/40 sm:max-h-[78dvh] sm:max-w-[62vw]"
          />
          <div className="flex w-full flex-col justify-between gap-3 p-4 sm:w-72 sm:p-5">
            <div className="space-y-2">
              {picture.caption ? (
                <h3 className="font-serif text-lg font-semibold leading-snug text-ink">{picture.caption}</h3>
              ) : (
                <h3 className="text-base italic text-ink-soft">No caption yet</h3>
              )}
              {picture.description ? <p className="text-sm leading-relaxed text-ink-soft">{picture.description}</p> : null}
              <p className="text-xs text-ink-soft">
                {collection?.name} · {formatDate(picture.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil className="h-3.5 w-3.5" /> Edit caption
              </Button>
              {pictures.length > 1 ? (
                <span className="ml-auto text-xs text-ink-soft">{index + 1} / {pictures.length}</span>
              ) : null}
            </div>
          </div>
        </div>
        {pictures.length > 1 ? (
          <button type="button" onClick={() => go(1)} aria-label="Next picture" className="absolute right-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 sm:right-5">
            <ChevronRight className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <EditPictureDialog picture={editing ? picture : null} open={editing} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this picture?"
        message="This picture will be removed from the collection. This cannot be undone."
        confirmLabel="Delete picture"
        onConfirm={async () => {
          const remaining = pictures.length - 1;
          const ok = await removePicture(picture.id);
          setConfirming(false);
          if (!ok) return;
          toast("Picture deleted.");
          if (remaining <= 0) onClose();
          else onIndexChange(Math.min(index, remaining - 1));
        }}
      />
    </div>
  );
}

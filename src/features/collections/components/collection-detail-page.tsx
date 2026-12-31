"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArrowLeft,
  CalendarDays,
  Image as ImageIcon,
  LayoutGrid,
  Rows3,
  Settings2,
  UploadCloud,
  Users,
} from "lucide-react";
import { canEditCollectionFor, canUploadCollection } from "@/features/collections";
import { selectCollectionPictureIds } from "@/features/pictures";
import { selectCurrentUser } from "@/features/profile";
import { selectHydrated } from "@/store/app-slice";
import { useAppSelector } from "@/store";
import { formatDate, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "@/features/profile/components/avatar";
import { OwnerLabel, PrivacyBadge } from "./collection-card";
import { CollectionSettingsDialog } from "./collection-settings";
import { PictureCard, PictureImage, PictureLightbox } from "@/features/pictures/components/pictures";
import { UploadPictureDialog } from "@/features/pictures/components/upload-picture-dialog";

import { Button, EmptyState, Segmented, Select, Skeleton } from "@/shared/ui";
import { useCollectionActions } from "../operations";

const PICTURE_PAGE_SIZE = 24;

type SortKey = "newest" | "oldest" | "caption";

export default function CollectionDetailPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CollectionDetailContent />
    </Suspense>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-56 w-full rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[4/3]" />)}
      </div>
    </div>
  );
}

function CollectionDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrated = useAppSelector(selectHydrated);
  const collection = useAppSelector((s) => (params?.id ? s.collections.byId[params.id] : undefined));
  const picturesById = useAppSelector((s) => s.pictures.byId);
  const pictureIdsByCollection = useAppSelector(selectCollectionPictureIds);
  const usersById = useAppSelector((s) => s.users.byId);
  const currentUser = useAppSelector(selectCurrentUser);
  const { touchCollection, updateCollectionAppearance } = useCollectionActions();

  const id = params?.id;
  const isOwner = collection?.ownerId === currentUser.id;
  const editable = collection ? canEditCollectionFor(collection, currentUser.id) : false;

  const [uploadOpen, setUploadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"general" | "appearance" | "collaborators" | "permissions">("general");
  const [sort, setSort] = useState<SortKey>("newest");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (collection) touchCollection(collection.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, id]);

  useEffect(() => {
    if (hydrated && !collection) {
      const t = window.setTimeout(() => setNotFound(true), 400);
      return () => window.clearTimeout(t);
    }
  }, [hydrated, collection]);

  const collPictures = useMemo(() => {
    if (!collection) return [];
    const ids = pictureIdsByCollection[collection.id] ?? [];
    const items = ids.map((pid) => picturesById[pid]).filter(Boolean);
    const sorted = [...items].sort((a, b) => {
      if (sort === "oldest") return +new Date(a.createdAt) - +new Date(b.createdAt);
      if (sort === "caption") return (a.caption || "zzz").localeCompare(b.caption || "zzz");
      return +new Date(b.createdAt) - +new Date(a.createdAt);
    });
    return sorted;
  }, [pictureIdsByCollection, picturesById, collection, sort]);

  const [visibleCount, setVisibleCount] = useState(PICTURE_PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(PICTURE_PAGE_SIZE);
  }, [id, sort]);
  const visiblePictures = useMemo(() => collPictures.slice(0, visibleCount), [collPictures, visibleCount]);

  useEffect(() => {
    const pid = searchParams.get("picture");
    if (!pid || !collPictures.length) return;
    const idx = collPictures.findIndex((p) => p.id === pid);
    if (idx >= 0) {
      setLightboxIndex(idx);
      router.replace(`/collections/${id}`, { scroll: false });
    }
  }, [searchParams, collPictures, id, router]);

  useEffect(() => {
    if (lightboxIndex !== null && lightboxIndex >= collPictures.length) {
      setLightboxIndex(collPictures.length ? collPictures.length - 1 : null);
    }
  }, [collPictures.length, lightboxIndex]);

  if (!hydrated) return <DetailSkeleton />;

  if (!collection) {
    return (
      <div className="py-10">
        <EmptyState
          icon={<ImageIcon />}
          title={notFound ? "This collection is not here" : "Looking for the collection…"}
          description={notFound ? "It may have been deleted, or the link may be wrong." : "One moment."}
          action={notFound ? <Link href="/collections"><Button variant="secondary"><ArrowLeft className="h-4 w-4" /> Back to collections</Button></Link> : undefined}
        />
      </div>
    );
  }

  const app = collection.appearance;
  const canAdd = canUploadCollection(collection, currentUser.id) && !collection.archived;
  const view = app.layout;
  const setView = (v: "grid" | "feed") => updateCollectionAppearance(collection.id, { layout: v });
  const openSettings = (tab: typeof settingsTab) => { setSettingsTab(tab); setSettingsOpen(true); };
  const count = collPictures.length;

  return (
    <div className="space-y-5">
      <Link href="/collections" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> All collections
      </Link>

      {/* Collection surface with its own appearance */}
      <div
        className="nv-anim-up relative overflow-hidden rounded-[28px] border p-3 sm:p-5"
        style={{
          background: app.background,
          color: app.text,
          borderColor: `${app.accent}40`,
          backgroundImage: app.backgroundImage ? `linear-gradient(${app.background}cc, ${app.background}cc), url(${app.backgroundImage})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="relative h-44 overflow-hidden rounded-[22px] sm:h-60" style={{ background: collection.coverColor }}>
          <PictureImage src={collection.cover} alt={collection.name} className="h-full w-full" imgStyle={{ objectPosition: app.coverPosition }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" aria-hidden />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-soft backdrop-blur"><PrivacyBadge privacy={collection.privacy} /></span>
            {collection.archived ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-soft backdrop-blur"><Archive className="h-3 w-3" /> Archived</span>
            ) : null}
          </div>
        </div>

        <div className="px-1.5 pb-1 pt-4 sm:px-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl" style={{ color: app.text }}>{collection.name}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed opacity-80 sm:text-[15px]">{collection.description || "No description yet."}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canAdd ? (
                <Button onClick={() => setUploadOpen(true)} style={{ background: app.accent, color: "#fff9f2" }}>
                  <UploadCloud className="h-4 w-4" /> Add pictures
                </Button>
              ) : null}
              {editable || isOwner ? (
                <button
                  type="button"
                  onClick={() => openSettings("general")}
                  className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors hover:brightness-95"
                  style={{ borderColor: `${app.accent}55`, background: `${app.accent}18`, color: app.text }}
                >
                  <Settings2 className="h-4 w-4" /> Settings
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm" style={{ color: app.text }}>
            <OwnerLabel collection={collection} />
            <span className="inline-flex items-center gap-1.5 opacity-75"><CalendarDays className="h-4 w-4" /> Updated {timeAgo(collection.updatedAt)}</span>
            <span className="inline-flex items-center gap-1.5 opacity-75"><ImageIcon className="h-4 w-4" /> {count} picture{count === 1 ? "" : "s"}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: `${app.accent}33` }}>
            <button
              type="button"
              onClick={() => openSettings("collaborators")}
              className="flex items-center gap-2 text-sm transition-opacity hover:opacity-80"
              aria-label="View collaborators"
            >
              <span className="flex items-center -space-x-2">
                {collection.members.slice(0, 5).map((m) => (
                  <Avatar key={m.userId} user={usersById[m.userId]} size={28} className="rounded-full ring-2" />
                ))}
              </span>
              <span className="inline-flex items-center gap-1 opacity-80"><Users className="h-4 w-4" /> {collection.members.length} member{collection.members.length === 1 ? "" : "s"}</span>
            </button>
            <p className="text-xs opacity-65">Created {formatDate(collection.createdAt)}{collection.archived ? " · This collection is archived" : ""}</p>
          </div>
        </div>
      </div>

      {!canAdd && !collection.archived ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-ink-soft">
          You can view this collection, but only allowed members can add pictures. {isOwner ? "" : "Ask the owner if you need to add pictures."}
        </p>
      ) : null}

      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "grid", label: <span className="inline-flex items-center gap-1.5"><LayoutGrid className="h-4 w-4" /> Grid</span>, title: "Grid view" },
              { value: "feed", label: <span className="inline-flex items-center gap-1.5"><Rows3 className="h-4 w-4" /> Feed</span>, title: "Feed view" },
            ]}
          />
          <span className="text-xs text-ink-soft">{count} picture{count === 1 ? "" : "s"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort pictures" className="!w-auto min-w-[150px]">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="caption">Caption (A–Z)</option>
          </Select>
        </div>
      </div>

      {/* Pictures */}
      {count === 0 ? (
        <EmptyState
          icon={<ImageIcon />}
          title="No pictures yet"
          description={canAdd ? "Add the first picture to this collection. You can pick several at once." : "When allowed members add pictures, they will show up here."}
          action={canAdd ? <Button onClick={() => setUploadOpen(true)}><UploadCloud className="h-4 w-4" /> Add pictures</Button> : undefined}
        />
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {visiblePictures.map((p, i) => (
            <PictureCard key={p.id} picture={p} collection={collection} onOpen={() => setLightboxIndex(i)} />
          ))}
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
          {visiblePictures.map((p, i) => (
            <PictureCard key={p.id} picture={p} collection={collection} variant="feed" onOpen={() => setLightboxIndex(i)} />
          ))}
        </div>
      )}

      {collPictures.length > visibleCount ? (
        <div className="flex flex-col items-center gap-2 pt-2">
          <p className="text-xs text-ink-soft" aria-live="polite">
            Showing {visiblePictures.length} of {collPictures.length} pictures
          </p>
          <Button variant="secondary" onClick={() => setVisibleCount((v) => v + PICTURE_PAGE_SIZE)}>
            Show more pictures
          </Button>
        </div>
      ) : null}

      <UploadPictureDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        fixedCollectionId={collection.id}
        onUploaded={() => updateCollectionAppearance(collection.id, {})}
      />
      <CollectionSettingsDialog collection={collection} open={settingsOpen} onClose={() => setSettingsOpen(false)} initialTab={settingsTab} />
      <PictureLightbox
        pictures={collPictures}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
        collection={collection}
      />
    </div>
  );
}


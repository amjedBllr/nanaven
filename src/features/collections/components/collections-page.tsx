"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Archive, FolderHeart, LayoutGrid, List, Plus } from "lucide-react";
import type { Collection } from "../model";
import { selectCollections } from "../selectors";
import { selectCurrentUser } from "@/features/profile";
import { selectHydrated } from "@/store/app-slice";
import { selectPictureCountByCollection } from "@/features/pictures";
import { useAppSelector } from "@/store";
import { CollectionCard } from "./collection-card";
import { CreateCollectionDialog } from "./collection-dialogs";
import { Button, ConfirmDialog, EmptyState, PageHeader, SearchInput, Segmented, Select, Skeleton } from "@/shared/ui";
import { useCollectionActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

const PAGE_SIZE = 24;

type Filter = "all" | "owned" | "shared" | "recent" | "archived";
type Sort = "updated" | "name" | "created" | "pictures";

export default function CollectionsPage() {
  return (
    <Suspense fallback={<CollectionsSkeleton />}>
      <CollectionsContent />
    </Suspense>
  );
}

function CollectionsSkeleton() {
  return (
    <div>
      <Skeleton className="mb-6 h-16 w-72" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-72" />)}
      </div>
    </div>
  );
}

function CollectionsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useAppSelector(selectHydrated);
  const collections = useAppSelector(selectCollections);
  const currentUser = useAppSelector(selectCurrentUser);
  const countByCollection = useAppSelector(selectPictureCountByCollection);
  const { setArchived, deleteCollection } = useCollectionActions();
  const { toast } = useToast();
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("updated");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [createOpen, setCreateOpen] = useState(false);
  const [toArchive, setToArchive] = useState<Collection | null>(null);
  const [toDelete, setToDelete] = useState<Collection | null>(null);

  useEffect(() => {
    if (params.get("new") === "1") {
      setCreateOpen(true);
      router.replace("/collections");
    }
  }, [params, router]);

  const counts = useMemo(() => {
    const active = collections;
    return {
      all: active.filter((c) => !c.archived).length,
      owned: active.filter((c) => !c.archived && c.ownerId === currentUser.id).length,
      shared: active.filter((c) => !c.archived && c.ownerId !== currentUser.id).length,
      recent: active.filter((c) => !c.archived && Date.now() - +new Date(c.updatedAt) < 7 * 86400000).length,
      archived: active.filter((c) => c.archived).length,
    };
  }, [collections, currentUser.id]);

  const list = useMemo(() => {
    let items = [...collections];
    if (filter === "archived") items = items.filter((c) => c.archived);
    else {
      items = items.filter((c) => !c.archived);
      if (filter === "owned") items = items.filter((c) => c.ownerId === currentUser.id);
      if (filter === "shared") items = items.filter((c) => c.ownerId !== currentUser.id);
      if (filter === "recent") items = items.filter((c) => Date.now() - +new Date(c.updatedAt) < 7 * 86400000);
    }
    const q = search.trim().toLowerCase();
    if (q) items = items.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    items.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "created") return +new Date(b.createdAt) - +new Date(a.createdAt);
      if (sort === "pictures") return (countByCollection[b.id] ?? 0) - (countByCollection[a.id] ?? 0);
      return +new Date(b.updatedAt) - +new Date(a.updatedAt);
    });
    return items;
  }, [collections, filter, search, sort, currentUser.id, countByCollection]);

  const visibleList = useMemo(() => list.slice(0, visible), [list, visible]);

  // Show the first page again when the filters change.
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [filter, search, sort]);

  if (!hydrated) return <CollectionsSkeleton />;

  const filters: Array<{ value: Filter; label: string }> = [
    { value: "all", label: `All (${counts.all})` },
    { value: "owned", label: `Owned by me (${counts.owned})` },
    { value: "shared", label: `Shared with me (${counts.shared})` },
    { value: "recent", label: `Recently updated (${counts.recent})` },
    { value: "archived", label: `Archived (${counts.archived})` },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Shared picture spaces"
        title="Collections"
        subtitle="Little folders for the pictures you keep together. Some are yours alone, some are shared."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New collection
          </Button>
        }
      />

      <div className="mb-5 space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search collections…" className="sm:flex-1" />
          <div className="flex items-center gap-2">
            <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort collections" className="!w-auto min-w-[160px]">
              <option value="updated">Last updated</option>
              <option value="name">Name (A–Z)</option>
              <option value="created">Newest created</option>
              <option value="pictures">Most pictures</option>
            </Select>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "grid", label: <LayoutGrid className="h-4 w-4" />, title: "Grid view" },
                { value: "list", label: <List className="h-4 w-4" />, title: "List view" },
              ]}
            />
          </div>
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter collections">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                filter === f.value ? "bg-primary text-primary-ink shadow-soft" : "bg-surface text-ink-soft hover:bg-hover hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        search ? (
          <EmptyState
            icon={<FolderHeart />}
            title="No collections match your search"
            description={`Nothing matched “${search}”. Try another word or clear the search.`}
            action={<Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button>}
          />
        ) : filter === "archived" ? (
          <EmptyState icon={<Archive />} title="Nothing archived" description="Archived collections will rest here, out of the way but still safe." />
        ) : (
          <EmptyState
            icon={<FolderHeart />}
            title="No collections here yet"
            description="Start a collection for a trip, a season, a recipe box, or anything else worth keeping."
            action={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Create a collection</Button>}
          />
        )
      ) : view === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visibleList.map((c) => (
            <CollectionCard key={c.id} collection={c} onArchive={setToArchive} onDelete={setToDelete} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleList.map((c) => (
            <CollectionCard key={c.id} collection={c} view="list" onArchive={setToArchive} onDelete={setToDelete} />
          ))}
        </div>
      )}

      {list.length > visible ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-xs text-ink-soft" aria-live="polite">
            Showing {visibleList.length} of {list.length} collections
          </p>
          <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            Show more collections
          </Button>
        </div>
      ) : null}

      <CreateCollectionDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(id) => router.push(`/collections/${id}`)} />

      <ConfirmDialog
        open={Boolean(toArchive)}
        onClose={() => setToArchive(null)}
        title={toArchive?.archived ? "Restore this collection?" : "Archive this collection?"}
        message={
          toArchive?.archived
            ? `“${toArchive?.name}” will return to your active collections.`
            : `“${toArchive?.name}” will move to Archived. You can restore it at any time.`
        }
        confirmLabel={toArchive?.archived ? "Restore" : "Archive"}
        destructive={false}
        onConfirm={async () => {
          if (!toArchive) return;
          const target = toArchive;
          setToArchive(null);
          const ok = await setArchived(target.id, !target.archived);
          if (ok) toast(target.archived ? "Collection restored." : "Collection archived.");
        }}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Delete this collection?"
        message={`“${toDelete?.name}” and all of its pictures will be removed. This cannot be undone.`}
        confirmLabel="Delete forever"
        onConfirm={async () => {
          if (!toDelete) return;
          const target = toDelete;
          setToDelete(null);
          const ok = await deleteCollection(target.id);
          if (ok) toast("Collection deleted.");
        }}
      />
    </div>
  );
}

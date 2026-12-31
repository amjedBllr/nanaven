"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Frame, Plus } from "lucide-react";
import type { CanvasProject } from "../model";
import { selectCanvases } from "../selectors";
import { selectCurrentUser } from "@/features/profile";
import { selectHydrated } from "@/store/app-slice";
import { useAppSelector } from "@/store";
import { CanvasProjectCard } from "./canvas-card";
import { CreateCanvasDialog, RenameCanvasModal } from "./canvas-dialogs";
import { Button, ConfirmDialog, EmptyState, PageHeader, SearchInput, Select, Skeleton } from "@/shared/ui";
import { useCanvasActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

const CANVAS_PAGE_SIZE = 12;

type Filter = "all" | "owned";
type Sort = "edited" | "created" | "name";

export default function CanvasListPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <CanvasListContent />
    </Suspense>
  );
}

function ListSkeleton() {
  return (
    <div>
      <Skeleton className="mb-6 h-16 w-72" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />)}
      </div>
    </div>
  );
}

function CanvasListContent() {
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useAppSelector(selectHydrated);
  const canvases = useAppSelector(selectCanvases);
  const currentUser = useAppSelector(selectCurrentUser);
  const { deleteCanvas, duplicateCanvas } = useCanvasActions();
  const { toast } = useToast();
  const [visible, setVisible] = useState(CANVAS_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("edited");
  const [createOpen, setCreateOpen] = useState(false);
  const [renaming, setRenaming] = useState<CanvasProject | null>(null);
  const [deleting, setDeleting] = useState<CanvasProject | null>(null);

  useEffect(() => {
    if (params.get("new") === "1") {
      setCreateOpen(true);
      router.replace("/canvas");
    }
  }, [params, router]);

  const list = useMemo(() => {
    let items = [...canvases];
    if (filter === "owned") items = items.filter((c) => c.ownerId === currentUser.id);
    const q = search.trim().toLowerCase();
    if (q) items = items.filter((c) => c.name.toLowerCase().includes(q));
    items.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "created") return +new Date(b.createdAt) - +new Date(a.createdAt);
      return +new Date(b.updatedAt) - +new Date(a.updatedAt);
    });
    return items;
  }, [canvases, filter, search, sort, currentUser.id]);

  useEffect(() => {
    setVisible(CANVAS_PAGE_SIZE);
  }, [filter, search, sort]);

  const visibleList = useMemo(() => list.slice(0, visible), [list, visible]);

  if (!hydrated) return <ListSkeleton />;

  return (
    <div>
      <PageHeader
        eyebrow="Creative workspace"
        title="Canvas"
        subtitle="Open boards for scrapbook pages, cards, collages and small compositions. Arrange pictures, text, drawings, shapes and stickers freely."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New canvas
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search canvases…" className="sm:flex-1" />
        <div className="flex gap-2">
          <Select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Filter canvases" className="!w-auto">
            <option value="all">All canvases</option>
            <option value="owned">Owned by me</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort canvases" className="!w-auto">
            <option value="edited">Recently edited</option>
            <option value="created">Newest</option>
            <option value="name">Name (A–Z)</option>
          </Select>
        </div>
      </div>

      {list.length === 0 ? (
        search ? (
          <EmptyState
            icon={<Frame />}
            title="No canvases match your search"
            description={`Nothing matched “${search}”. Try a different word.`}
            action={<Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button>}
          />
        ) : (
          <EmptyState
            icon={<Frame />}
            title="A blank board is waiting"
            description="Create your first canvas. Pick a size, add a background, and start placing pictures, words and little decorations."
            action={<Button onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" /> Create your first canvas</Button>}
          />
        )
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visibleList.map((cv) => (
            <CanvasProjectCard
              key={cv.id}
              project={cv}
              onRename={setRenaming}
              onDuplicate={async (p) => {
                const copy = await duplicateCanvas(p.id);
                if (copy) toast(`“${p.name}” was duplicated as “${copy.name}”.`);
              }}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      {list.length > visible ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-xs text-ink-soft" aria-live="polite">
            Showing {visibleList.length} of {list.length} canvases
          </p>
          <Button variant="secondary" onClick={() => setVisible((v) => v + CANVAS_PAGE_SIZE)}>
            Show more canvases
          </Button>
        </div>
      ) : null}

      <CreateCanvasDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(id) => router.push(`/canvas/${id}`)} />
      <RenameCanvasModal project={renaming} open={Boolean(renaming)} onClose={() => setRenaming(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this canvas?"
        message={`“${deleting?.name}” will be deleted for good. This cannot be undone.`}
        confirmLabel="Delete canvas"
        onConfirm={async () => {
          const target = deleting;
          setDeleting(null);
          if (!target) return;
          const ok = await deleteCanvas(target.id);
          if (ok) toast("Canvas deleted.");
        }}
      />
    </div>
  );
}

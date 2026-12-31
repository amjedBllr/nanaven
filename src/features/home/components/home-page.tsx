"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Bell,
  ChevronRight,
  Frame,
  Image as ImageIcon,
  Images,
  Plus,
  LogOut,
  Sparkles,
  UploadCloud,
  UserPlus,
  Users,
} from "lucide-react";
import { selectCurrentUser, selectProfileAppearance } from "@/features/profile";
import { selectHydrated } from "@/store/app-slice";
import { selectRecentCollections } from "@/features/collections";
import { selectUnreadNotificationsCount } from "@/features/notifications";
import { useLogout } from "@/features/session";
import { selectRecentActivity } from "@/features/activity";
import { selectRecentCanvases } from "@/features/canvas";
import { selectRecentPictures } from "@/features/pictures";
import { useAppSelector } from "@/store";
import { cn, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "@/features/profile/components/avatar";
import { CollectionCard } from "@/features/collections/components/collection-card";
import { CanvasProjectCard } from "@/features/canvas/components/canvas-card";
import { CanvasPreview } from "@/features/canvas/components/canvas-preview";
import { PictureImage } from "@/features/pictures/components/pictures";
import { UploadPictureDialog } from "@/features/pictures/components/upload-picture-dialog";
import { Skeleton } from "@/shared/ui";
import { useCanvasActions, type CanvasProject } from "@/features/canvas";
import { useToast } from "@/store/toasts-slice";

function greetingFor(hour: number) {
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-36 w-full rounded-3xl" />
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

function HomeContent() {
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useAppSelector(selectHydrated);
  const currentUser = useAppSelector(selectCurrentUser);
  const recentCollections = useAppSelector(selectRecentCollections);
  const recentPictures = useAppSelector(selectRecentPictures);
  const recentCanvases = useAppSelector(selectRecentCanvases);
  const recentActivity = useAppSelector(selectRecentActivity);
  const unread = useAppSelector(selectUnreadNotificationsCount);
  const logoutUser = useLogout();
  const profileAppearance = useAppSelector(selectProfileAppearance);
  const usersById = useAppSelector((s) => s.users.byId);
  const collectionsById = useAppSelector((s) => s.collections.byId);
  const { duplicateCanvas, deleteCanvas, updateCanvas } = useCanvasActions();
  const { toast } = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [greeting, setGreeting] = useState("Welcome back");
  const [renaming, setRenaming] = useState<CanvasProject | null>(null);
  const [renameValue, setRenameValue] = useState("");

  useEffect(() => {
    setGreeting(greetingFor(new Date().getHours()));
  }, []);

  useEffect(() => {
    if (params.get("upload") === "1") {
      setUploadOpen(true);
      router.replace("/home");
    }
  }, [params, router]);

  if (!hydrated) return <HomeSkeleton />;

  const activityIcon = (kind: string) => {
    switch (kind) {
      case "picture": return <ImageIcon className="h-4 w-4" />;
      case "invite": return <UserPlus className="h-4 w-4" />;
      case "collaborator": return <Users className="h-4 w-4" />;
      case "canvas": return <Frame className="h-4 w-4" />;
      default: return <Images className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <section className="nv-anim-up relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-primary/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-4">
            {/* The avatar is hidden on phones so the greeting has room. */}
            <div className="hidden sm:block">
              <Avatar user={currentUser} size={58} ringId={profileAppearance.decorations.ringId} ringColor={profileAppearance.decorations.ringColor} decorations={{ ...profileAppearance.decorations, ringEnabled: false }} showEffects={false} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
              <h1 className="mt-1 font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl">{greeting}, {currentUser.name.split(" ")[0]}.</h1>
              <p className="mt-1 text-sm text-ink-soft">A little space for all the things worth keeping.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={logoutUser}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-xs font-semibold text-ink-soft shadow-soft transition-colors hover:bg-hover hover:text-danger lg:hidden"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
            <Link
              href="/notifications"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-soft shadow-soft transition-colors hover:text-primary"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-surface" /> : null}
            </Link>
          </div>
        </div>

        <div className="relative mt-5 flex flex-wrap gap-2">
          <Link href="/collections?new=1" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105 active:scale-[0.97]">
            <Plus className="h-4 w-4" /> New collection
          </Link>
          <Link href="/canvas?new=1" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover active:scale-[0.97]">
            <Frame className="h-4 w-4" /> New canvas
          </Link>
          <button type="button" onClick={() => setUploadOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover active:scale-[0.97]">
            <UploadCloud className="h-4 w-4" /> Upload picture
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
        {/* Recent collections */}
        <section className="nv-anim-up" style={{ animationDelay: "60ms" }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink">Recent collections</h2>
            <Link href="/collections" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              View all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {recentCollections.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {recentCollections.map((c) => (
                <CollectionCard key={c.id} collection={c} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-line bg-surface/60 p-8 text-center">
              <p className="text-sm text-ink-soft">No collections yet. Create your first one.</p>
            </div>
          )}
        </section>

        {/* Last canvas showcase */}
        <LastCanvasShowcase project={recentCanvases[0]} />

        {/* Recent pictures */}
        <section className="nv-anim-up" style={{ animationDelay: "240ms" }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink">Recent pictures</h2>
            <Link href="/collections" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              Browse <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {recentPictures.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {recentPictures.map((p) => {
                const uploader = usersById[p.uploaderId];
                const coll = collectionsById[p.collectionId];
                return (
                  <Link
                    key={p.id}
                    href={`/collections/${p.collectionId}?picture=${p.id}`}
                    className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
                  >
                    <PictureImage src={p.url} alt={p.caption || "Picture"} className="aspect-square w-full" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                    <div className="p-2.5">
                      <p className="line-clamp-1 text-xs font-semibold text-ink">{p.caption || "Untitled"}</p>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
                        <Avatar user={uploader} size={16} />
                        <span className="truncate">{uploader?.name}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-primary">{coll?.name}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-line bg-surface/60 p-8 text-center">
              <p className="text-sm text-ink-soft">No pictures yet. Upload one to get started.</p>
            </div>
          )}
        </section>
        </div>

        {/* Quick actions + activity */}
        <div className="space-y-6">
          <section className="nv-anim-up rounded-3xl border border-line bg-surface p-5 shadow-soft" style={{ animationDelay: "120ms" }}>
            <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-primary" /> Recent activity
            </h2>
            {recentActivity.length ? (
              <ul className="space-y-3">
                {recentActivity.map((a) => {
                  const actor = usersById[a.userId];
                  const coll = a.collectionId ? collectionsById[a.collectionId] : null;
                  return (
                    <li key={a.id} className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-hover text-primary">{activityIcon(a.kind)}</span>
                      <div className="min-w-0 flex-1 text-sm leading-snug">
                        <p className="text-ink">
                          <span className="font-semibold">{a.userId === currentUser.id ? "You" : actor?.name ?? "Someone"}</span>{" "}
                          <span className="text-ink-soft">{a.text}.</span>
                        </p>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {timeAgo(a.createdAt)}
                          {coll ? (
                            <> · <Link href={`/collections/${coll.id}`} className="text-primary hover:underline">{coll.name}</Link></>
                          ) : null}
                          {a.canvasId ? (
                            <> · <Link href={`/canvas/${a.canvasId}`} className="text-primary hover:underline">Open canvas</Link></>
                          ) : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">Quiet for now. New activity will show here.</p>
            )}
          </section>

          <section className="nv-anim-up rounded-3xl border border-line bg-surface p-5 shadow-soft" style={{ animationDelay: "180ms" }}>
            <h2 className="mb-3 font-serif text-lg font-semibold text-ink">Quick actions</h2>
            <div className="grid gap-2">
              <Link href="/collections?new=1" className="flex items-center gap-3 rounded-2xl bg-bg-soft/60 px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-hover">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary/15 text-primary"><Plus className="h-4 w-4" /></span>
                Create collection
              </Link>
              <Link href="/canvas?new=1" className="flex items-center gap-3 rounded-2xl bg-bg-soft/60 px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-hover">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent/25 text-primary"><Frame className="h-4 w-4" /></span>
                Create canvas
              </Link>
              <button type="button" onClick={() => setUploadOpen(true)} className="flex items-center gap-3 rounded-2xl bg-bg-soft/60 px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-hover">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-hover text-primary"><UploadCloud className="h-4 w-4" /></span>
                Upload picture
              </button>
            </div>
          </section>

        {/* Recent canvas projects */}
        <section className="nv-anim-up" style={{ animationDelay: "300ms" }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-ink">Recent canvases</h2>
            <Link href="/canvas" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              All <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {recentCanvases.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {recentCanvases.map((cv) => (
                <CanvasProjectCard
                  key={cv.id}
                  project={cv}
                  onRename={(p) => { setRenaming(p); setRenameValue(p.name); }}
                  onDuplicate={async (p) => { const copy = await duplicateCanvas(p.id); if (copy) toast(`“${p.name}” was duplicated.`); }}
                  onDelete={async (p) => { const ok = await deleteCanvas(p.id); if (ok) toast(`“${p.name}” was deleted.`); }}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-line bg-surface/60 p-8 text-center">
              <p className="text-sm text-ink-soft">No canvases yet.</p>
              <Link href="/canvas?new=1" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">Start one</Link>
            </div>
          )}
        </section>
        </div>
      </div>

      <UploadPictureDialog open={uploadOpen} onClose={() => setUploadOpen(false)} />
      {renaming ? <RenameCanvasDialog project={renaming} value={renameValue} setValue={setRenameValue} onClose={() => setRenaming(null)} onSave={(v) => { void updateCanvas(renaming.id, { name: v }); toast("Canvas renamed."); setRenaming(null); }} /> : null}
    </div>
  );
}

function LastCanvasShowcase({ project }: { project: CanvasProject | undefined }) {
  return (
    <section className="nv-anim-up flex flex-1 flex-col" style={{ animationDelay: "160ms" }}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-ink">Last canvas</h2>
        {project ? (
          <Link href={`/canvas/${project.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            Open <ChevronRight className="h-4 w-4" />
          </Link>
        ) : null}
      </div>
      {project ? (
        <article className="group flex flex-1 flex-col overflow-hidden rounded-3xl border border-line bg-bg-soft shadow-soft">
          <Link href={`/canvas/${project.id}`} aria-label={`Open canvas ${project.name}`} className="relative block min-h-[220px] flex-1 overflow-hidden nv-paper">
            <div className="absolute inset-0 p-4 sm:p-6">
              <CanvasPreview project={project} className="h-full w-full drop-shadow-sm transition-transform duration-500 group-hover:scale-[1.02]" />
            </div>
          </Link>
        </article>
      ) : (
        <div className="flex min-h-[200px] flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-surface/60 p-8 text-center">
          <Frame className="h-6 w-6 text-primary" />
          <p className="mt-2 text-sm text-ink-soft">No canvases yet. Your newest canvas will show here.</p>
          <Link href="/canvas?new=1" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">Start a canvas</Link>
        </div>
      )}
    </section>
  );
}

function RenameCanvasDialog({ project, value, setValue, onClose, onSave }: { project: CanvasProject; value: string; setValue: (v: string) => void; onClose: () => void; onSave: (v: string) => void }) {
  const [err, setErr] = useState("");
  return (
    <div className={cn("fixed inset-0 z-[70] flex items-center justify-center p-4")}>
      <div className="absolute inset-0 bg-black/35" onClick={onClose} aria-hidden />
      <form
        className="nv-anim-scale relative w-full max-w-sm rounded-3xl border border-line bg-surface p-5 shadow-lift"
        onSubmit={(e) => {
          e.preventDefault();
          if (!value.trim() || value.trim().length < 2) { setErr("Use at least 2 characters."); return; }
          onSave(value.trim());
        }}
        role="dialog"
        aria-modal="true"
        aria-label={`Rename ${project.name}`}
      >
        <h2 className="font-serif text-lg font-semibold text-ink">Rename canvas</h2>
        <label htmlFor="rename-cv" className="mt-3 block text-sm font-semibold text-ink">Canvas name</label>
        <input id="rename-cv" autoFocus value={value} maxLength={60} onChange={(e) => { setValue(e.target.value); setErr(""); }} className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25" />
        {err ? <p className="mt-1 text-xs text-danger">{err}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-full border border-line px-4 text-sm font-semibold text-ink hover:bg-hover">Cancel</button>
          <button type="submit" className="h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft hover:brightness-105">Save</button>
        </div>
      </form>
    </div>
  );
}

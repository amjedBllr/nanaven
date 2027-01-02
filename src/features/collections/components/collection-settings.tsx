"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  Check,
  Crown,
  ImagePlus,
  Search,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import type { Collection, CollectionAppearance, CollectionPermissions } from "../model";
import { selectCurrentUser, selectUsers } from "@/features/profile";
import { useExactUserSearch } from "@/features/profile/user-search";
import { useAppSelector } from "@/store";
import { cn, formatDate, isValidImage } from "@/shared/lib/utils";
import { uploadImageAsset } from "@/shared/lib/uploads";
import { Avatar } from "@/features/profile/components/avatar";
import { Button, ColorField, ConfirmDialog, Dialog, Field, Input, Segmented, Select, Slider, Switch, Textarea } from "@/shared/ui";
import { useCollectionActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

type Tab = "general" | "appearance" | "collaborators" | "permissions";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "general", label: "General" },
  { id: "appearance", label: "Appearance" },
  { id: "collaborators", label: "Collaborators" },
  { id: "permissions", label: "Permissions" },
];

export function CollectionSettingsDialog({
  collection,
  open,
  onClose,
  initialTab = "general",
}: {
  collection: Collection;
  open: boolean;
  onClose: () => void;
  initialTab?: Tab;
}) {
  const router = useRouter();
  const users = useAppSelector(selectUsers);
  const currentUser = useAppSelector(selectCurrentUser);
  const {
    updateCollection,
    updateCollectionAppearance,
    updateCollectionPermissions,
    deleteCollection,
    setArchived,
    inviteCollaborator,
    cancelInvitation,
    removeCollaborator,
    updateMemberRole,
  } = useCollectionActions();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>(initialTab);
  const isOwner = collection.ownerId === currentUser.id;

  // general state
  const [name, setName] = useState(collection.name);
  const [description, setDescription] = useState(collection.description);
  const [cover, setCover] = useState<string | null>(collection.cover);
  const [coverPublicId, setCoverPublicId] = useState<string | null>(null);
  const [coverTouched, setCoverTouched] = useState(false);
  const [privacy, setPrivacy] = useState(collection.privacy);
  const [nameError, setNameError] = useState("");
  const [coverError, setCoverError] = useState("");
  const coverRef = useRef<HTMLInputElement>(null);

  // appearance state
  const [app, setApp] = useState<CollectionAppearance>(collection.appearance);
  const [bgPublicId, setBgPublicId] = useState<string | null>(collection.appearance.backgroundImagePublicId ?? null);
  const [bgTouched, setBgTouched] = useState(false);

  // collaborators
  const [query, setQuery] = useState("");
  const { results: foundUsers, loading: searching } = useExactUserSearch(query);
  const [inviteMsg, setInviteMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setName(collection.name);
      setDescription(collection.description);
      setCover(collection.cover);
      setCoverPublicId(null);
      setCoverTouched(false);
      setPrivacy(collection.privacy);
      setApp(collection.appearance);
      setBgPublicId(collection.appearance.backgroundImagePublicId ?? null);
      setBgTouched(false);
      setNameError("");
      setCoverError("");
      setQuery("");
      setInviteMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return foundUsers.filter(
      (u) => u.id !== collection.ownerId && !collection.members.some((m) => m.userId === u.id)
    );
  }, [foundUsers, query, collection]);

  const onCoverPick = async (file: File | undefined) => {
    if (!file) return;
    if (!isValidImage(file)) {
      setCoverError("Choose an image under 8 MB.");
      return;
    }
    setCoverError("");
    try {
      const asset = await uploadImageAsset(file, { maxSize: 1400, quality: 0.82 });
      setCover(asset.url);
      setCoverPublicId(asset.publicId);
      setCoverTouched(true);
    } catch {
      setCoverError("Could not upload that image.");
    }
  };

  const saveGeneral = () => {
    if (!name.trim() || name.trim().length < 2) {
      setNameError("Use at least 2 characters.");
      return;
    }
    updateCollection(collection.id, {
      name: name.trim(),
      description: description.trim(),
      cover,
      privacy,
      ...(coverTouched ? { coverPublicId } : {}),
    });
    toast("Collection details saved.");
  };

  const saveAppearance = () => {
    updateCollectionAppearance(collection.id, {
      ...app,
      ...(bgTouched ? { backgroundImagePublicId: bgPublicId } : {}),
    });
    toast("Collection appearance saved.");
  };

  const invite = async (username: string) => {
    const res = await inviteCollaborator(collection.id, username);
    setInviteMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      toast(res.message);
      setQuery("");
    }
  };

  const previewStyle = {
    background: app.background,
    color: app.text,
    borderColor: `${app.accent}66`,
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title="Collection settings"
        description={collection.name}
        size="xl"
        footer={
          tab === "general" ? (
            <>
              <Button variant="secondary" onClick={onClose}>Close</Button>
              <Button onClick={saveGeneral}>Save details</Button>
            </>
          ) : tab === "appearance" ? (
            <>
              <Button variant="secondary" onClick={() => setApp(collection.appearance)}>Revert</Button>
              <Button onClick={saveAppearance}>Save appearance</Button>
            </>
          ) : (
            <Button variant="secondary" onClick={onClose}>Close</Button>
          )
        }
      >
        <div className="grid gap-5 sm:grid-cols-[176px_1fr]">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-col sm:overflow-visible sm:px-0" role="tablist" aria-label="Settings sections">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "shrink-0 rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors",
                  tab === t.id ? "bg-primary/15 text-primary" : "text-ink-soft hover:bg-hover hover:text-ink"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="min-w-0">
            {tab === "general" ? (
              <div className="space-y-4">
                <Field label="Collection name" required htmlFor="cs-name" error={nameError}>
                  <Input id="cs-name" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setNameError(""); }} disabled={!isOwner && collection.permissions.editDetails === "owner"} />
                </Field>
                <Field label="Description" optional htmlFor="cs-desc">
                  <Textarea id="cs-desc" value={description} maxLength={240} rows={3} onChange={(e) => setDescription(e.target.value)} />
                </Field>
                <Field label="Cover image" optional error={coverError}>
                  <div className="flex items-center gap-3">
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line" style={{ background: collection.coverColor }}>
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt="Cover preview" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="secondary" onClick={() => coverRef.current?.click()}>
                        <ImagePlus className="h-3.5 w-3.5" /> {cover ? "Change cover" : "Upload cover"}
                      </Button>
                      {cover ? <Button type="button" size="sm" variant="ghost" onClick={() => { setCover(null); setCoverPublicId(null); setCoverTouched(true); }}>Remove</Button> : null}
                    </div>
                    <input ref={coverRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { void onCoverPick(e.target.files?.[0]); e.target.value = ""; }} />
                  </div>
                </Field>
                <Field label="Privacy" htmlFor="cs-privacy" hint={privacy === "private" ? "Only members can see this collection." : privacy === "shared" ? "Anyone with the link can view it." : "Visible in public discovery."}>
                  <Select id="cs-privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value as Collection["privacy"])}>
                    <option value="private">Private</option>
                    <option value="shared">Shared link</option>
                    <option value="public">Public</option>
                  </Select>
                </Field>

                {isOwner ? (
                  <div className="mt-2 space-y-3 rounded-2xl border border-line bg-bg-soft/40 p-4">
                    <p className="text-sm font-semibold text-ink">Careful actions</p>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="secondary" size="sm" onClick={() => setArchiveOpen(true)}>
                        {collection.archived ? <><ArchiveRestore className="h-3.5 w-3.5" /> Restore</> : <><Archive className="h-3.5 w-3.5" /> Archive</>}
                      </Button>
                      <Button type="button" variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete collection
                      </Button>
                    </div>
                    <p className="text-xs text-ink-soft">Archiving hides the collection from your main list. Deleting removes it and all its pictures for good.</p>
                  </div>
                ) : (
                  <p className="rounded-xl bg-bg-soft px-3 py-2 text-xs text-ink-soft">Only the owner can archive or delete this collection.</p>
                )}
              </div>
            ) : null}

            {tab === "appearance" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border p-4 transition-colors" style={previewStyle}>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: app.accent }}>Preview</p>
                  <p className="mt-1 font-serif text-lg font-semibold">{name || "Collection name"}</p>
                  <p className="mt-0.5 text-xs opacity-70">This look applies only to this collection.</p>
                  <div className="mt-3 flex gap-2">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-12 w-16 border" style={{ borderRadius: app.cardRadius / 2, borderColor: `${app.accent}55`, background: `${app.accent}22`, boxShadow: app.cardShadow ? "0 6px 14px -8px rgba(0,0,0,.35)" : "none" }} />
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <ColorField label="Background color" value={app.background} onChange={(v) => setApp((p) => ({ ...p, background: v }))} />
                  <ColorField label="Accent color" value={app.accent} onChange={(v) => setApp((p) => ({ ...p, accent: v }))} />
                  <ColorField label="Text color" value={app.text} onChange={(v) => setApp((p) => ({ ...p, text: v }))} />
                  <Field label="Cover positioning" htmlFor="cs-coverpos">
                    <Select id="cs-coverpos" value={app.coverPosition} onChange={(e) => setApp((p) => ({ ...p, coverPosition: e.target.value }))}>
                      <option value="50% 50%">Center</option>
                      <option value="50% 20%">Top</option>
                      <option value="50% 80%">Bottom</option>
                      <option value="20% 50%">Left</option>
                      <option value="80% 50%">Right</option>
                    </Select>
                  </Field>
                </div>

                <Field label="Background image" optional hint="A soft image behind the whole collection page.">
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-soft">
                      {app.backgroundImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={app.backgroundImage} alt="Background preview" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          const input = document.createElement("input");
                          input.type = "file";
                          input.accept = "image/*";
                          input.onchange = async () => {
                            const f = input.files?.[0];
                            if (!f) return;
                            if (!isValidImage(f)) {
                              toast("Choose an image under 8 MB.", "error");
                              return;
                            }
                            try {
                              const asset = await uploadImageAsset(f, { maxSize: 1500, quality: 0.7 });
                              setApp((p) => ({ ...p, backgroundImage: asset.url }));
                              setBgPublicId(asset.publicId);
                              setBgTouched(true);
                            } catch {
                              toast("Could not upload that image.", "error");
                            }
                          };
                          input.click();
                        }}
                      >
                        <ImagePlus className="h-3.5 w-3.5" /> {app.backgroundImage ? "Change image" : "Upload image"}
                      </Button>
                      {app.backgroundImage ? (
                        <Button type="button" size="sm" variant="ghost" onClick={() => { setApp((p) => ({ ...p, backgroundImage: null })); setBgPublicId(null); setBgTouched(true); }}>Remove</Button>
                      ) : null}
                    </div>
                  </div>
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Slider label="Card roundness" value={app.cardRadius} min={0} max={32} onChange={(v) => setApp((p) => ({ ...p, cardRadius: v }))} suffix="px" />
                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Card style</span>
                    <Segmented
                      size="sm"
                      value={app.frame}
                      onChange={(v) => setApp((p) => ({ ...p, frame: v }))}
                      options={[
                        { value: "none", label: "Plain" },
                        { value: "soft", label: "Soft" },
                        { value: "polaroid", label: "Polaroid" },
                      ]}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Default layout</span>
                    <Segmented
                      size="sm"
                      value={app.layout}
                      onChange={(v) => setApp((p) => ({ ...p, layout: v }))}
                      options={[
                        { value: "grid", label: "Grid" },
                        { value: "feed", label: "Feed" },
                      ]}
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <Switch checked={app.cardShadow} onChange={(v) => setApp((p) => ({ ...p, cardShadow: v }))} label="Soft card shadows" />
                  </div>
                </div>
              </div>
            ) : null}

            {tab === "collaborators" ? (
              <div className="space-y-5">
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ink">Members</h3>
                  <ul className="space-y-2">
                    {collection.members.map((m) => {
                      const u = users.find((x) => x.id === m.userId);
                      const owner = m.role === "owner";
                      return (
                        <li key={m.userId} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5">
                          {m.userId === currentUser.id ? (
                            <Avatar user={u} size={38} />
                          ) : (
                            <Link href={`/profile/${m.userId}`} aria-label={`Open ${u?.name ?? "user"}'s profile`} className="shrink-0 rounded-full transition-transform hover:scale-105">
                              <Avatar user={u} size={38} />
                            </Link>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
                              {u && m.userId !== currentUser.id ? (
                                <Link href={`/profile/${m.userId}`} className="truncate hover:text-primary hover:underline">
                                  {u.name}
                                </Link>
                              ) : (
                                u?.name ?? "Unknown"
                              )}
                              {u?.id === currentUser.id ? <span className="text-xs font-normal text-ink-soft">(you)</span> : null}
                            </p>
                            <p className="truncate text-xs text-ink-soft">@{u?.username} · joined {formatDate(m.joinedAt)}</p>
                          </div>
                          {owner ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary"><Crown className="h-3 w-3" /> Owner</span>
                          ) : isOwner ? (
                            <div className="flex items-center gap-1.5">
                              <Select
                                aria-label={`Role for ${u?.name}`}
                                value={m.role}
                                onChange={(e) => { updateMemberRole(collection.id, m.userId, e.target.value as "editor" | "viewer"); toast("Role updated."); }}
                                className="!w-auto !py-1.5 !text-xs"
                              >
                                <option value="editor">Editor</option>
                                <option value="viewer">Viewer</option>
                              </Select>
                              <button
                                type="button"
                                onClick={() => setRemoving(m.userId)}
                                aria-label={`Remove ${u?.name}`}
                                className="grid h-9 w-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-danger/10 hover:text-danger"
                              >
                                <UserMinus className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="rounded-full bg-bg-soft px-2.5 py-1 text-[11px] font-semibold capitalize text-ink-soft">{m.role}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {isOwner ? (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-ink">Invite a collaborator</h3>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
                      <Input
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setInviteMsg(null); }}
                        placeholder="Search by username…"
                        aria-label="Search users by username"
                        className="pl-10"
                      />
                    </div>
                    {query.trim() ? (
                      <div className="mt-2 space-y-1.5">
                        {searching ? (
                          <div className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-ink-soft">Searching…</div>
                        ) : matches.length ? matches.map((u) => (
                          <div key={u.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5">
                            <Link href={`/profile/${u.id}`} aria-label={`Open ${u.name}'s profile`} className="shrink-0 rounded-full transition-transform hover:scale-105">
                              <Avatar user={u} size={32} />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <Link href={`/profile/${u.id}`} className="block truncate text-sm font-semibold text-ink hover:text-primary hover:underline">{u.name}</Link>
                              <p className="truncate text-xs text-ink-soft">@{u.username}</p>
                            </div>
                            <Button size="sm" onClick={() => void invite(u.username)}><UserPlus className="h-3.5 w-3.5" /> Invite</Button>
                          </div>
                        )) : (
                          <div className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-ink-soft">
                            No user found with that exact username.
                            <button type="button" onClick={() => void invite(query)} className="ml-1 font-semibold text-primary hover:underline">Try invite anyway</button>
                          </div>
                        )}
                      </div>
                    ) : null}
                    {inviteMsg ? (
                      <p className={cn("mt-2 flex items-center gap-1.5 text-sm", inviteMsg.ok ? "text-emerald-700 dark:text-emerald-300" : "text-danger")} role="status">
                        {inviteMsg.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                        {inviteMsg.text}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {collection.invitations.length ? (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-ink">Pending invitations</h3>
                    <ul className="space-y-2">
                      {collection.invitations.map((inv) => {
                        const u = users.find((x) => x.id === inv.userId);
                        return (
                          <li key={inv.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-2.5">
                            <Avatar user={u} size={32} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-ink">{u?.name ?? "Unknown"}</p>
                              <p className="text-xs text-ink-soft">@{u?.username} · invited {formatDate(inv.invitedAt)}</p>
                            </div>
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">Pending</span>
                            {isOwner ? (
                              <button type="button" onClick={() => { cancelInvitation(collection.id, inv.id); toast("Invitation cancelled."); }} aria-label="Cancel invitation" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-danger/10 hover:text-danger">
                                <X className="h-4 w-4" />
                              </button>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <p className="text-xs text-ink-soft">No pending invitations.</p>
                )}
              </div>
            ) : null}

            {tab === "permissions" ? (
              <div className="space-y-5">
                <div className="flex items-start gap-2 rounded-2xl bg-bg-soft/60 p-3.5 text-sm text-ink-soft">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <p>Permissions decide who can change things here. The owner can always do everything. {!isOwner ? "Only the owner can change these settings." : ""}</p>
                </div>

                <PermissionGroup
                  title="Who can upload pictures"
                  value={collection.permissions.upload}
                  disabled={!isOwner}
                  options={[
                    { value: "owner", label: "Only me", hint: "Just the owner can add pictures." },
                    { value: "collaborators", label: "Owner and editors", hint: "Editors can add pictures too." },
                  ]}
                  onChange={(v) => { updateCollectionPermissions(collection.id, { upload: v as CollectionPermissions["upload"] }); toast("Upload permission updated."); }}
                />
                <PermissionGroup
                  title="Who can delete pictures"
                  value={collection.permissions.remove}
                  disabled={!isOwner}
                  options={[
                    { value: "owner", label: "Only the owner", hint: "No one else can remove pictures." },
                    { value: "uploader", label: "Owner and the uploader", hint: "People can remove only their own pictures." },
                    { value: "collaborators", label: "Owner and editors", hint: "Editors can remove any picture." },
                  ]}
                  onChange={(v) => { updateCollectionPermissions(collection.id, { remove: v as CollectionPermissions["remove"] }); toast("Delete permission updated."); }}
                />
                <PermissionGroup
                  title="Who can edit collection details"
                  value={collection.permissions.editDetails}
                  disabled={!isOwner}
                  options={[
                    { value: "owner", label: "Only the owner", hint: "The name, description and cover stay locked to the owner." },
                    { value: "collaborators", label: "Owner and editors", hint: "Editors can edit details too." },
                  ]}
                  onChange={(v) => { updateCollectionPermissions(collection.id, { editDetails: v as CollectionPermissions["editDetails"] }); toast("Edit permission updated."); }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Remove this collaborator?"
        message={`${users.find((u) => u.id === removing)?.name ?? "This person"} will lose access to this collection. Their pictures stay in the collection.`}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (removing) {
            const ok = await removeCollaborator(collection.id, removing);
            if (ok) toast("Collaborator removed.");
          }
          setRemoving(null);
        }}
      />
      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        title={collection.archived ? "Restore this collection?" : "Archive this collection?"}
        message={collection.archived ? "It will return to your active collections." : "It will move to Archived. You can restore it at any time."}
        confirmLabel={collection.archived ? "Restore" : "Archive"}
        destructive={false}
        onConfirm={async () => {
          const ok = await setArchived(collection.id, !collection.archived);
          if (ok) toast(collection.archived ? "Collection restored." : "Collection archived.");
          setArchiveOpen(false);
        }}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this collection forever?"
        message="The collection and all its pictures will be removed. This cannot be undone."
        confirmLabel="Delete forever"
        onConfirm={async () => {
          const ok = await deleteCollection(collection.id);
          setDeleteOpen(false);
          if (!ok) return;
          toast("Collection deleted.");
          onClose();
          router.push("/collections");
        }}
      />
    </>
  );
}

function PermissionGroup({
  title,
  value,
  options,
  onChange,
  disabled,
}: {
  title: string;
  value: string;
  options: Array<{ value: string; label: string; hint: string }>;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-1 text-sm font-semibold text-ink">{title}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors",
            value === o.value ? "border-primary bg-primary/5" : "border-line bg-surface hover:bg-hover/50",
            disabled && "cursor-not-allowed opacity-70"
          )}
        >
          <input type="radio" name={title} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" />
          <span>
            <span className="block text-sm font-medium text-ink">{o.label}</span>
            <span className="block text-xs text-ink-soft">{o.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

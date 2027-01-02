"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Crown, ImagePlus, Search, ShieldCheck, UserMinus, UserPlus, X } from "lucide-react";
import type { CanvasPermissions, CanvasProject } from "../model";
import { canInviteCanvasFor } from "../selectors";
import { selectCurrentUser, selectUsers } from "@/features/profile";
import { useExactUserSearch } from "@/features/profile/user-search";
import { useAppSelector } from "@/store";
import { cn, formatDate, isValidImage } from "@/shared/lib/utils";
import { uploadImageAsset } from "@/shared/lib/uploads";
import { Avatar } from "@/features/profile/components/avatar";
import { Button, ColorField, ConfirmDialog, Dialog, Field, Input, Segmented, Select } from "@/shared/ui";
import { useCanvasActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

type Format = "square" | "portrait" | "landscape" | "custom";

const formats: Record<Exclude<Format, "custom">, { w: number; h: number; label: string }> = {
  square: { w: 1080, h: 1080, label: "Square · 1080 × 1080" },
  portrait: { w: 1080, h: 1350, label: "Portrait · 1080 × 1350" },
  landscape: { w: 1200, h: 800, label: "Landscape · 1200 × 800" },
};

export function CreateCanvasDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { createCanvas } = useCanvasActions();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [format, setFormat] = useState<Format>("square");
  const [customW, setCustomW] = useState(1080);
  const [customH, setCustomH] = useState(1080);
  const [background, setBackground] = useState("#f6efe4");
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [bgPublicId, setBgPublicId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; size?: string; bg?: string }>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setFormat("square");
      setCustomW(1080);
      setCustomH(1080);
      setBackground("#f6efe4");
      setBgImage(null);
      setBgPublicId(null);
      setErrors({});
      setBusy(false);
    }
  }, [open]);

  const dims = format === "custom" ? { w: customW, h: customH } : formats[format];

  const pickBg = async (file: File | undefined) => {
    if (!file) return;
    if (!isValidImage(file)) {
      setErrors((e) => ({ ...e, bg: "Choose an image under 8 MB." }));
      return;
    }
    setErrors((e) => ({ ...e, bg: undefined }));
    try {
      const asset = await uploadImageAsset(file, { maxSize: 1600, quality: 0.8 });
      setBgImage(asset.url);
      setBgPublicId(asset.publicId);
    } catch {
      setErrors((e) => ({ ...e, bg: "Could not upload that image." }));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Give your canvas a name.";
    else if (name.trim().length < 2) next.name = "Use at least 2 characters.";
    if (format === "custom") {
      if (!customW || !customH || customW < 200 || customH < 200) next.size = "Use at least 200 px for each side.";
      else if (customW > 2400 || customH > 2400) next.size = "Keep each side at 2400 px or less.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const project = await createCanvas({ name: name.trim(), width: dims.w, height: dims.h, background, backgroundImage: bgImage, backgroundImagePublicId: bgPublicId });
    setBusy(false);
    if (!project) return;
    toast(`Canvas “${project.name}” is ready.`);
    onClose();
    onCreated(project.id);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New canvas"
      description="A blank board for a scrapbook page, a card, a collage, or anything you like."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="create-canvas-form" loading={busy}>{busy ? "Creating…" : "Create canvas"}</Button>
        </>
      }
    >
      <form id="create-canvas-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Canvas name" required htmlFor="cv-name" error={errors.name}>
          <Input id="cv-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spring Postcard" />
        </Field>

        <Field label="Format" required>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(["square", "portrait", "landscape", "custom"] as Format[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                aria-pressed={format === f}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-semibold capitalize transition-all ${
                  format === f ? "border-primary bg-primary/10 text-ink" : "border-line bg-surface text-ink-soft hover:bg-hover"
                }`}
              >
                <span className={`block rounded-md border-2 ${format === f ? "border-primary" : "border-ink-soft/50"}`} style={{ width: f === "square" || f === "custom" ? 26 : f === "portrait" ? 20 : 32, height: f === "square" || f === "custom" ? 26 : f === "portrait" ? 32 : 20 }} />
                {f}
              </button>
            ))}
          </div>
        </Field>

        {format === "custom" ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Width (px)" required htmlFor="cv-w" error={errors.size}>
              <Input id="cv-w" type="number" min={200} max={2400} value={customW} onChange={(e) => setCustomW(Number(e.target.value))} />
            </Field>
            <Field label="Height (px)" required htmlFor="cv-h">
              <Input id="cv-h" type="number" min={200} max={2400} value={customH} onChange={(e) => setCustomH(Number(e.target.value))} />
            </Field>
          </div>
        ) : (
          <p className="text-xs text-ink-soft">Size: {dims.w} × {dims.h} px. You can change the background later in the editor.</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField label="Background color" value={background} onChange={setBackground} />
          <Field label="Background image" optional error={errors.bg}>
            <div className="flex items-center gap-2">
              <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-bg-soft">
                {bgImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={bgImage} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-3.5 w-3.5" /> {bgImage ? "Change" : "Upload"}
              </Button>
              {bgImage ? <Button type="button" size="sm" variant="ghost" onClick={() => { setBgImage(null); setBgPublicId(null); }}>Remove</Button> : null}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { void pickBg(e.target.files?.[0]); e.target.value = ""; }} />
          </Field>
        </div>
      </form>
    </Dialog>
  );
}

export function RenameCanvasModal({
  project,
  open,
  onClose,
}: {
  project: CanvasProject | null;
  open: boolean;
  onClose: () => void;
}) {
  const { updateCanvas } = useCanvasActions();
  const { toast } = useToast();
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    if (project) {
      setValue(project.name);
      setErr("");
    }
  }, [project]);
  const save = () => {
    if (!value.trim() || value.trim().length < 2) {
      setErr("Use at least 2 characters.");
      return;
    }
    if (project) {
      void updateCanvas(project.id, { name: value.trim() });
      toast("Canvas renamed.");
    }
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Rename canvas"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save name</Button>
        </>
      }
    >
      <Field label="Canvas name" required htmlFor="rename-canvas" error={err}>
        <Input id="rename-canvas" value={value} maxLength={60} onChange={(e) => { setValue(e.target.value); setErr(""); }} onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
      </Field>
    </Dialog>
  );
}

export function CanvasBackgroundDialog({
  project,
  open,
  onClose,
}: {
  project: CanvasProject | null;
  open: boolean;
  onClose: () => void;
}) {
  const { updateCanvas } = useCanvasActions();
  const { toast } = useToast();
  const [color, setColor] = useState("#f6efe4");
  const [image, setImage] = useState<string | null>(null);
  const [imagePublicId, setImagePublicId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (project) {
      setColor(project.background);
      setImage(project.backgroundImage);
      setImagePublicId(project.backgroundImagePublicId ?? null);
      setErr("");
    }
  }, [project, open]);
  if (!project) return null;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Canvas background"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => {
              void updateCanvas(project.id, { background: color, backgroundImage: image, backgroundImagePublicId: imagePublicId });
              toast("Canvas background updated.");
              onClose();
            }}
          >
            Apply background
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ColorField label="Background color" value={color} onChange={setColor} />
        <div>
          <p className="mb-1.5 text-sm font-semibold text-ink">Background image <span className="text-xs font-normal text-ink-soft">(optional)</span></p>
          <div className="flex items-center gap-3">
            <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line" style={{ background: color }}>
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-full w-full object-cover opacity-80" />
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-3.5 w-3.5" /> {image ? "Change" : "Upload"}
              </Button>
              {image ? <Button type="button" size="sm" variant="ghost" onClick={() => { setImage(null); setImagePublicId(null); }}>Remove</Button> : null}
            </div>
          </div>
          {err ? <p className="mt-1.5 text-xs text-danger">{err}</p> : null}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (!isValidImage(f)) { setErr("Choose an image under 8 MB."); return; }
              try {
                const asset = await uploadImageAsset(f, { maxSize: 1500, quality: 0.75 });
                setImage(asset.url);
                setImagePublicId(asset.publicId);
                setErr("");
              } catch {
                setErr("Could not upload that image.");
              }
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}

type CanvasSettingsTab = "general" | "collaborators" | "permissions";

const canvasSettingsTabs: Array<{ id: CanvasSettingsTab; label: string }> = [
  { id: "general", label: "General" },
  { id: "collaborators", label: "Collaborators" },
  { id: "permissions", label: "Permissions" },
];

export function CanvasSettingsDialog({
  project,
  open,
  onClose,
  initialTab = "general",
}: {
  project: CanvasProject;
  open: boolean;
  onClose: () => void;
  initialTab?: CanvasSettingsTab;
}) {
  const users = useAppSelector(selectUsers);
  const currentUser = useAppSelector(selectCurrentUser);
  const {
    updateCanvas,
    updateCanvasPermissions,
    inviteCanvasCollaborator,
    cancelCanvasInvitation,
    removeCanvasCollaborator,
    updateCanvasMemberRole,
  } = useCanvasActions();
  const { toast } = useToast();

  const [tab, setTab] = useState<CanvasSettingsTab>(initialTab);
  const [name, setName] = useState(project.name);
  const [privacy, setPrivacy] = useState(project.privacy);
  const [nameError, setNameError] = useState("");
  const [query, setQuery] = useState("");
  const { results: foundUsers, loading: searching } = useExactUserSearch(query);
  const [inviteMsg, setInviteMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const isOwner = project.ownerId === currentUser.id;
  const canManage = canInviteCanvasFor(project, currentUser.id);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setName(project.name);
      setPrivacy(project.privacy);
      setNameError("");
      setQuery("");
      setInviteMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return foundUsers.filter(
      (u) => u.id !== project.ownerId && !project.members.some((m) => m.userId === u.id)
    );
  }, [foundUsers, query, project]);

  const saveGeneral = () => {
    if (!name.trim() || name.trim().length < 2) {
      setNameError("Use at least 2 characters.");
      return;
    }
    void updateCanvas(project.id, { name: name.trim(), privacy });
    toast("Canvas details saved.");
  };

  const invite = async (username: string) => {
    const res = await inviteCanvasCollaborator(project.id, username);
    setInviteMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      toast(res.message);
      setQuery("");
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title="Canvas settings"
        description={project.name}
        size="xl"
        footer={
          tab === "general" ? (
            <>
              <Button variant="secondary" onClick={onClose}>Close</Button>
              <Button onClick={saveGeneral}>Save details</Button>
            </>
          ) : (
            <Button variant="secondary" onClick={onClose}>Close</Button>
          )
        }
      >
        <div className="grid gap-5 sm:grid-cols-[176px_1fr]">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-col sm:overflow-visible sm:px-0" role="tablist" aria-label="Canvas settings sections">
            {canvasSettingsTabs.map((t) => (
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
                <Field label="Canvas name" required htmlFor="cv-set-name" error={nameError}>
                  <Input id="cv-set-name" value={name} maxLength={60} onChange={(e) => { setName(e.target.value); setNameError(""); }} />
                </Field>
                <Field
                  label="Privacy"
                  htmlFor="cv-set-privacy"
                  hint={
                    privacy === "private"
                      ? "Only you and invited collaborators can see this canvas."
                      : privacy === "shared"
                      ? "Anyone with the link can view this canvas."
                      : "Visible in public discovery."
                  }
                >
                  <Select id="cv-set-privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value as CanvasProject["privacy"])}>
                    <option value="private">Private</option>
                    <option value="shared">Shared link</option>
                    <option value="public">Public</option>
                  </Select>
                </Field>
                <p className="rounded-xl bg-bg-soft px-3 py-2 text-xs text-ink-soft">
                  Collaborators and permissions are in the other tabs. Only the owner can change these settings.
                </p>
              </div>
            ) : null}

            {tab === "collaborators" ? (
              <div className="space-y-5">
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ink">Members</h3>
                  <ul className="space-y-2">
                    {project.members.map((m) => {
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
                                onChange={(e) => { updateCanvasMemberRole(project.id, m.userId, e.target.value as "editor" | "viewer"); toast("Role updated."); }}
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

                {canManage ? (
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
                ) : (
                  <p className="rounded-xl bg-bg-soft px-3 py-2 text-xs text-ink-soft">Only the owner can invite collaborators.</p>
                )}

                {project.invitations.length ? (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-ink">Pending invitations</h3>
                    <ul className="space-y-2">
                      {project.invitations.map((inv) => {
                        const u = users.find((x) => x.id === inv.userId);
                        return (
                          <li key={inv.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-2.5">
                            <Avatar user={u} size={32} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-ink">{u?.name ?? "Unknown"}</p>
                              <p className="text-xs text-ink-soft">@{u?.username} · invited {formatDate(inv.invitedAt)}</p>
                            </div>
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">Pending</span>
                            {canManage ? (
                              <button type="button" onClick={() => { cancelCanvasInvitation(project.id, inv.id); toast("Invitation cancelled."); }} aria-label="Cancel invitation" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-danger/10 hover:text-danger">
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
                  <p>Permissions decide who can edit and share this canvas. The owner can always do everything. {!isOwner ? "Only the owner can change these settings." : ""}</p>
                </div>

                <PermissionGroup
                  title="Who can edit this canvas"
                  value={project.permissions.edit}
                  disabled={!isOwner}
                  options={[
                    { value: "owner", label: "Only me", hint: "Just the owner can edit the canvas." },
                    { value: "collaborators", label: "Owner and editors", hint: "Editors can move, add and change elements too." },
                  ]}
                  onChange={(v) => { updateCanvasPermissions(project.id, { edit: v as CanvasPermissions["edit"] }); toast("Edit permission updated."); }}
                />
                <PermissionGroup
                  title="Who can invite collaborators"
                  value={project.permissions.invite}
                  disabled={!isOwner}
                  options={[
                    { value: "owner", label: "Only the owner", hint: "Only you can add people to this canvas." },
                    { value: "collaborators", label: "Owner and editors", hint: "Editors can invite other people too." },
                  ]}
                  onChange={(v) => { updateCanvasPermissions(project.id, { invite: v as CanvasPermissions["invite"] }); toast("Invite permission updated."); }}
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
        message={`${users.find((u) => u.id === removing)?.name ?? "This person"} will lose access to this canvas.`}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (removing) {
            const ok = await removeCanvasCollaborator(project.id, removing);
            if (ok) toast("Collaborator removed.");
          }
          setRemoving(null);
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
          <input type="radio" name={`canvas-${title}`} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" />
          <span>
            <span className="block text-sm font-medium text-ink">{o.label}</span>
            <span className="block text-xs text-ink-soft">{o.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

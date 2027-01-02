"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Search, UserPlus, X } from "lucide-react";
import type { CollectionAppearance, CollectionPermissions } from "../model";
import { selectCurrentUser } from "@/features/profile";
import { useExactUserSearch } from "@/features/profile/user-search";
import { useAppSelector } from "@/store";
import { cn, isValidImage } from "@/shared/lib/utils";
import { uploadImageAsset } from "@/shared/lib/uploads";
import { Avatar } from "@/features/profile/components/avatar";
import { Button, ColorField, Dialog, Field, Input, Segmented, Select, Slider, Textarea } from "@/shared/ui";
import { useCollectionActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

const coverPresets = ["#c9a27e", "#8fa382", "#c98f8f", "#9b97c4", "#d8b06a", "#7f9aa8"];

export function CreateCollectionDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const currentUser = useAppSelector(selectCurrentUser);
  const { createCollection } = useCollectionActions();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [coverPublicId, setCoverPublicId] = useState<string | null>(null);
  const [coverColor, setCoverColor] = useState(coverPresets[0]);
  const [accent, setAccent] = useState("#b0764f");
  const [background, setBackground] = useState("#f7efe4");
  const [cardRadius, setCardRadius] = useState(18);
  const [frame, setFrame] = useState<CollectionAppearance["frame"]>("soft");
  const [privacy, setPrivacy] = useState<"private" | "shared">("private");
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const { results: foundUsers, loading: searching } = useExactUserSearch(query);
  const [errors, setErrors] = useState<{ name?: string; cover?: string }>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setCover(null);
      setCoverPublicId(null);
      setCoverColor(coverPresets[0]);
      setAccent("#b0764f");
      setBackground("#f7efe4");
      setCardRadius(18);
      setFrame("soft");
      setPrivacy("private");
      setCollaborators([]);
      setQuery("");
      setErrors({});
      setBusy(false);
    }
  }, [open]);

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    if (!isValidImage(file)) {
      setErrors((e) => ({ ...e, cover: "Choose an image under 8 MB." }));
      return;
    }
    setErrors((e) => ({ ...e, cover: undefined }));
    try {
      const asset = await uploadImageAsset(file, { maxSize: 1200, quality: 0.82 });
      setCover(asset.url);
      setCoverPublicId(asset.publicId);
    } catch {
      setErrors((e) => ({ ...e, cover: "Could not upload that image." }));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: { name?: string } = {};
    if (!name.trim()) next.name = "Give your collection a name.";
    else if (name.trim().length < 2) next.name = "Use at least 2 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const col = await createCollection({
      name: name.trim(),
      description: description.trim(),
      cover,
      coverPublicId,
      coverColor,
      privacy,
      inviteUsernames: collaborators,
      appearance: { accent, background, cardRadius, frame },
    });
    setBusy(false);
    if (!col) return;
    toast(`“${col.name}” was created.`);
    onClose();
    onCreated(col.id);
  };

  const matches = useMemo(
    () => foundUsers.filter((u) => u.id !== currentUser.id && !collaborators.includes(u.username)),
    [foundUsers, collaborators, currentUser.id]
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New collection"
      description="A shared space for pictures worth keeping together."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="create-collection-form" loading={busy}>{busy ? "Creating…" : "Create collection"}</Button>
        </>
      }
    >
      <form id="create-collection-form" onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Collection name" required htmlFor="cc-name" error={errors.name}>
          <Input id="cc-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rainy Day Walks" aria-invalid={Boolean(errors.name)} />
        </Field>

        <Field label="Description" optional htmlFor="cc-desc">
          <Textarea id="cc-desc" value={description} maxLength={240} onChange={(e) => setDescription(e.target.value)} placeholder="What belongs in this collection?" rows={2} />
        </Field>

        <Field label="Cover image" optional error={errors.cover}>
          <div className="flex items-center gap-3">
            <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border border-line" style={{ background: coverColor }}>
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="Cover preview" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                  <ImagePlus className="h-3.5 w-3.5" /> {cover ? "Change image" : "Upload image"}
                </Button>
                {cover ? (
                  <Button type="button" size="sm" variant="ghost" onClick={() => { setCover(null); setCoverPublicId(null); }}>Remove</Button>
                ) : null}
              </div>
              <div className="flex gap-1.5">
                {coverPresets.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCoverColor(c)}
                    aria-label={`Cover color ${c}`}
                    aria-pressed={coverColor === c}
                    className={cn("h-6 w-6 rounded-full border-2 transition-transform hover:scale-110", coverColor === c ? "border-ink" : "border-transparent")}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = ""; }} />
        </Field>

        <div className="rounded-2xl border border-line bg-bg-soft/40 p-4">
          <p className="mb-3 text-sm font-semibold text-ink">Look &amp; feel</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorField label="Accent color" value={accent} onChange={setAccent} />
            <ColorField label="Background" value={background} onChange={setBackground} />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Slider label="Card corner roundness" value={cardRadius} min={0} max={32} onChange={setCardRadius} suffix="px" />
            <div className="space-y-1.5">
              <span className="text-sm text-ink">Picture style</span>
              <Segmented
                size="sm"
                value={frame}
                onChange={setFrame}
                options={[
                  { value: "none", label: "Plain" },
                  { value: "soft", label: "Soft" },
                  { value: "polaroid", label: "Polaroid" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Privacy" htmlFor="cc-privacy" hint={privacy === "private" ? "Only invited people can see it." : "Anyone with the link can view it."}>
            <Select id="cc-privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value as "private" | "shared")}>
              <option value="private">Private</option>
              <option value="shared">Shared link</option>
            </Select>
          </Field>
          <Field label="Invite collaborators" optional hint="Search the exact username. They can add pictures right away.">
            <div className="space-y-2">
              {collaborators.length ? (
                <div className="flex flex-wrap gap-2">
                  {collaborators.map((username) => (
                    <button
                      key={username}
                      type="button"
                      onClick={() => setCollaborators((prev) => prev.filter((x) => x !== username))}
                      className="flex items-center gap-1.5 rounded-full border border-primary bg-primary/10 py-1 pl-2.5 pr-2 text-xs font-medium text-ink"
                    >
                      @{username}
                      <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Full username…"
                  aria-label="Search users by exact username"
                  className="pl-10"
                />
              </div>
              {query.trim() ? (
                searching ? (
                  <p className="text-xs text-ink-soft">Searching…</p>
                ) : matches.length ? (
                  matches.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => { setCollaborators((prev) => [...prev, u.username]); setQuery(""); }}
                      className="flex w-full items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-left text-sm text-ink transition-colors hover:bg-hover"
                    >
                      <Avatar user={u} size={24} />
                      <span className="min-w-0 flex-1 truncate">{u.name} <span className="text-xs text-ink-soft">@{u.username}</span></span>
                      <UserPlus className="h-3.5 w-3.5 text-primary" />
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-ink-soft">No user found with that exact username.</p>
                )
              ) : null}
            </div>
          </Field>
        </div>
      </form>
    </Dialog>
  );
}

export function defaultPermissions(): CollectionPermissions {
  return { upload: "collaborators", remove: "uploader", editDetails: "collaborators" };
}

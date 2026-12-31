"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, UserPlus, X } from "lucide-react";
import type { CollectionAppearance, CollectionPermissions } from "../model";
import { selectCurrentUser, selectUsers } from "@/features/profile";
import { useAppSelector } from "@/store";
import { cn, isValidImage } from "@/shared/lib/utils";
import { uploadImageFile } from "@/shared/lib/uploads";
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
  const users = useAppSelector(selectUsers);
  const currentUser = useAppSelector(selectCurrentUser);
  const { createCollection } = useCollectionActions();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [coverColor, setCoverColor] = useState(coverPresets[0]);
  const [accent, setAccent] = useState("#b0764f");
  const [background, setBackground] = useState("#f7efe4");
  const [cardRadius, setCardRadius] = useState(18);
  const [frame, setFrame] = useState<CollectionAppearance["frame"]>("soft");
  const [privacy, setPrivacy] = useState<"private" | "shared">("private");
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ name?: string; cover?: string }>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setCover(null);
      setCoverColor(coverPresets[0]);
      setAccent("#b0764f");
      setBackground("#f7efe4");
      setCardRadius(18);
      setFrame("soft");
      setPrivacy("private");
      setCollaborators([]);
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
      setCover(await uploadImageFile(file, { maxSize: 1200, quality: 0.82 }));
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

  const others = users.filter((u) => u.id !== currentUser.id);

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
                  <Button type="button" size="sm" variant="ghost" onClick={() => setCover(null)}>Remove</Button>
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
          <Field label="Invite collaborators" optional hint="They can add pictures right away.">
            <div className="flex flex-wrap gap-2">
              {others.map((u) => {
                const active = collaborators.includes(u.username);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setCollaborators((prev) => (active ? prev.filter((x) => x !== u.username) : [...prev, u.username]))}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs font-medium transition-colors",
                      active ? "border-primary bg-primary/10 text-ink" : "border-line bg-surface text-ink-soft hover:bg-hover"
                    )}
                  >
                    <Avatar user={u} size={22} />
                    {u.name.split(" ")[0]}
                    {active ? <X className="h-3 w-3" /> : <UserPlus className="h-3 w-3 opacity-60" />}
                  </button>
                );
              })}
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

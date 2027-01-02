"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, LogOut, Palette, Pencil, Settings, Sparkles } from "lucide-react";
import type { User } from "../model";
import { selectCollections } from "@/features/collections";
import { selectCurrentUser, selectProfileAppearance, selectProfileStats, selectUsers } from "../selectors";
import { selectHydrated } from "@/store/app-slice";
import { selectPictures } from "@/features/pictures";
import { useAppSelector } from "@/store";
import { compressImage, isValidImage } from "@/shared/lib/utils";
import { compressImageToBlob } from "@/shared/lib/image-upload";
import { uploadImageAsset } from "@/shared/lib/uploads";
import { useLogout } from "@/features/session";
import { Avatar } from "./avatar";
import { ProfileView } from "./profile-view";
import { Button, Dialog, Field, Input, Skeleton, Textarea } from "@/shared/ui";
import { useProfileActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

export default function ProfilePage() {
  const hydrated = useAppSelector(selectHydrated);
  const currentUser = useAppSelector(selectCurrentUser);
  const users = useAppSelector(selectUsers);
  const profileAppearance = useAppSelector(selectProfileAppearance);
  const collections = useAppSelector(selectCollections);
  const pictures = useAppSelector(selectPictures);
  const { stats } = useAppSelector(selectProfileStats);
  const logoutUser = useLogout();
  const [editOpen, setEditOpen] = useState(false);

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-56" />
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="mb-12 sm:mb-0 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Your corner</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">Profile</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Edit profile
          </Button>
          <Link href="/profile/appearance" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105 active:scale-[0.97]">
            <Palette className="h-4 w-4" /> Customize appearance
          </Link>
          <Link href="/settings" aria-label="Open settings" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:bg-hover hover:text-ink">
            <Settings className="h-4 w-4" />
          </Link>
          <Button variant="secondary" onClick={logoutUser}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </div>

      <div>
        <ProfileView
          user={currentUser}
          appearance={profileAppearance}
          collections={collections}
          pictures={pictures}
          users={users}
          stats={stats}
        />
      </div>

      <p className="flex items-center gap-2 text-xs text-ink-soft">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        This profile uses its own colors, fonts and decorations. They do not change the rest of Nanaven.
      </p>

      <EditProfileDialog open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}

function EditProfileDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const currentUser = useAppSelector(selectCurrentUser);
  const { updateProfile, uploadAvatar } = useProfileActions();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [location, setLocation] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [cover, setCover] = useState<string | null>(null);
  const [coverPublicId, setCoverPublicId] = useState<string | null>(null);
  const [coverTouched, setCoverTouched] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; username?: string; avatar?: string; cover?: string }>({});
  const [busy, setBusy] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(currentUser.name);
      setUsername(currentUser.username);
      setBio(currentUser.bio);
      setPronouns(currentUser.pronouns ?? "");
      setLocation(currentUser.location ?? "");
      setAvatar(currentUser.avatar);
      setAvatarFile(null);
      setAvatarRemoved(false);
      setCover(currentUser.cover);
      setCoverPublicId(null);
      setCoverTouched(false);
      setErrors({});
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = async (file: File | undefined, kind: "avatar" | "cover") => {
    if (!file) return;
    if (!isValidImage(file)) {
      setErrors((e) => ({ ...e, [kind]: "Choose an image under 8 MB." }));
      return;
    }
    setErrors((e) => ({ ...e, [kind]: undefined }));
    try {
      if (kind === "avatar") {
        setAvatar(await compressImage(file, 600, 0.84));
        setAvatarFile(file);
        setAvatarRemoved(false);
      } else {
        const asset = await uploadImageAsset(file, { maxSize: 1400, quality: 0.82 });
        setCover(asset.url);
        setCoverPublicId(asset.publicId);
        setCoverTouched(true);
      }
    } catch {
      setErrors((e) => ({ ...e, [kind]: kind === "avatar" ? "Could not read that image." : "Could not upload that image." }));
    }
  };

  const save = async () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Display name is required.";
    else if (name.trim().length < 2) next.name = "Use at least 2 characters.";
    const u = username.trim().toLowerCase();
    if (!u) next.username = "Username is required.";
    else if (!/^[a-z0-9_.]{3,20}$/.test(u)) next.username = "Use 3–20 letters, numbers, dots or underscores.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const ok = await updateProfile({
      name: name.trim(),
      username: u,
      bio: bio.trim(),
      pronouns: pronouns.trim(),
      location: location.trim(),
      ...(coverTouched ? { cover, coverPublicId } : {}),
      ...(avatarRemoved ? { avatar: null } : {}),
    });
    if (ok && avatarFile) {
      try {
        const blob = await compressImageToBlob(avatarFile, 512, 0.85);
        await uploadAvatar(blob);
      } catch {
        setErrors((e) => ({ ...e, avatar: "Could not upload that image." }));
      }
    }
    setBusy(false);
    if (!ok) return;
    toast("Profile updated.");
    onClose();
  };

  const previewUser: Pick<User, "name" | "avatar" | "avatarColor"> = {
    name: name || currentUser.name,
    avatar,
    avatarColor: currentUser.avatarColor,
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Edit profile"
      description="These details show on your profile page."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={() => void save()} loading={busy}>{busy ? "Saving…" : "Save profile"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-bg-soft/50 p-3">
          <Avatar user={previewUser} size={52} />
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-semibold text-ink">{name || "Your name"}</p>
            <p className="truncate text-xs text-ink-soft">@{username || "username"}</p>
          </div>
          <span className="ml-auto hidden text-[11px] text-ink-soft sm:block">Live preview</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Display name" required htmlFor="ep-name" error={errors.name}>
            <Input id="ep-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Username" required htmlFor="ep-username" error={errors.username} hint="3–20 letters, numbers, dots or underscores.">
            <Input id="ep-username" value={username} maxLength={20} onChange={(e) => setUsername(e.target.value)} placeholder="yourname" />
          </Field>
        </div>

        <Field label="Bio" optional htmlFor="ep-bio" hint={`${bio.length}/240`}>
          <Textarea id="ep-bio" value={bio} maxLength={240} rows={3} onChange={(e) => setBio(e.target.value)} placeholder="A few words about you and what you like to keep." />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pronouns" optional htmlFor="ep-pronouns">
            <Input id="ep-pronouns" value={pronouns} maxLength={24} onChange={(e) => setPronouns(e.target.value)} placeholder="e.g. she/her" />
          </Field>
          <Field label="Location" optional htmlFor="ep-location">
            <Input id="ep-location" value={location} maxLength={40} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Portland" />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Profile picture" optional error={errors.avatar}>
            <div className="flex items-center gap-3">
              <Avatar user={previewUser} size={56} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={() => avatarRef.current?.click()}>
                  <ImagePlus className="h-3.5 w-3.5" /> {avatar ? "Change" : "Upload"}
                </Button>
                {avatar ? <Button type="button" size="sm" variant="ghost" onClick={() => { setAvatar(null); setAvatarFile(null); setAvatarRemoved(true); }}>Remove</Button> : null}
              </div>
              <input ref={avatarRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0], "avatar"); e.target.value = ""; }} />
            </div>
          </Field>
          <Field label="Cover image" optional error={errors.cover} hint="You can also use a color or gradient in Profile Appearance.">
            <div className="flex items-center gap-3">
              <div className="h-12 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-soft">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="secondary" onClick={() => coverRef.current?.click()}>
                  <ImagePlus className="h-3.5 w-3.5" /> {cover ? "Change" : "Upload"}
                </Button>
                {cover ? <Button type="button" size="sm" variant="ghost" onClick={() => { setCover(null); setCoverPublicId(null); setCoverTouched(true); }}>Remove</Button> : null}
              </div>
              <input ref={coverRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0], "cover"); e.target.value = ""; }} />
            </div>
          </Field>
        </div>
      </div>
    </Dialog>
  );
}

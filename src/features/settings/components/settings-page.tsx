"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Check, ChevronRight, Monitor, Moon, Palette, Save, Sun, Trash2, UserCog } from "lucide-react";
import type { ThemeMode } from "@/features/appearance";
import { selectCurrentUser, useProfileActions } from "@/features/profile";
import { selectHydrated } from "@/store/app-slice";
import { selectSpaceTheme, useAppearanceActions } from "@/features/appearance";
import { useAppSelector } from "@/store";
import { Button, Dialog, Field, Input, PageHeader, Segmented } from "@/shared/ui";
import { useToast } from "@/store/toasts-slice";

export default function SettingsPage() {
  const hydrated = useAppSelector(selectHydrated);
  const currentUser = useAppSelector(selectCurrentUser);
  const spaceTheme = useAppSelector(selectSpaceTheme);
  const { updateProfile } = useProfileActions();
  const { updateSpaceTheme } = useAppearanceActions();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [location, setLocation] = useState("");
  const [errors, setErrors] = useState<{ name?: string; username?: string }>({});
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  useEffect(() => {
    if (hydrated) {
      setName(currentUser.name);
      setUsername(currentUser.username);
      setPronouns(currentUser.pronouns ?? "");
      setLocation(currentUser.location ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const dirty =
    name !== currentUser.name ||
    username !== currentUser.username ||
    pronouns !== (currentUser.pronouns ?? "") ||
    location !== (currentUser.location ?? "");

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: { name?: string; username?: string } = {};
    if (!name.trim() || name.trim().length < 2) next.name = "Use at least 2 characters.";
    const u = username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) next.username = "Use 3–20 letters, numbers, dots or underscores.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    const ok = await updateProfile({ name: name.trim(), username: u, pronouns: pronouns.trim(), location: location.trim() });
    setSaving(false);
    if (ok) toast("Account details saved.");
  };

  if (!hydrated) {
    return <div className="py-24 text-center text-sm text-ink-soft">Loading settings…</div>;
  }

  const activePreset = spaceTheme.preset;
  const modeLabels: Array<{ value: ThemeMode; label: React.ReactNode; title: string }> = [
    { value: "light", label: <span className="inline-flex items-center gap-1.5"><Sun className="h-3.5 w-3.5" /> Light</span>, title: "Light mode" },
    { value: "dark", label: <span className="inline-flex items-center gap-1.5"><Moon className="h-3.5 w-3.5" /> Dark</span>, title: "Dark mode" },
    { value: "system", label: <span className="inline-flex items-center gap-1.5"><Monitor className="h-3.5 w-3.5" /> System</span>, title: "Follow device setting" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        subtitle="Your account details, how Nanaven behaves, and how the whole space looks."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account information */}
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink"><UserCog className="h-5 w-5 text-primary" /> Account information</h2>
          <p className="mt-1 text-sm text-ink-soft">Basic details for your Nanaven account.</p>
          <form onSubmit={(e) => void saveAccount(e)} className="mt-4 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Display name" required htmlFor="st-name" error={errors.name}>
                <Input id="st-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Username" required htmlFor="st-username" error={errors.username}>
                <Input id="st-username" value={username} maxLength={20} onChange={(e) => setUsername(e.target.value)} />
              </Field>
              <Field label="Pronouns" optional htmlFor="st-pronouns">
                <Input id="st-pronouns" value={pronouns} maxLength={24} onChange={(e) => setPronouns(e.target.value)} placeholder="e.g. she/her" />
              </Field>
              <Field label="Location" optional htmlFor="st-location">
                <Input id="st-location" value={location} maxLength={40} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Portland" />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-ink-soft">Bio, photo and cover are edited on your profile.</p>
              <Button type="submit" disabled={!dirty} loading={saving}>
                <Save className="h-4 w-4" /> Save details
              </Button>
            </div>
          </form>
        </section>

        {/* General preferences */}
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">Appearance mode</h2>
          <p className="mt-1 text-sm text-ink-soft">Choose how Nanaven looks. This is the global Space theme.</p>
          <div className="mt-4 space-y-4">
            <Segmented value={spaceTheme.mode} onChange={(v) => { updateSpaceTheme({ mode: v }); toast(`Mode set to ${v}.`); }} options={modeLabels} />
            <div className="grid grid-cols-5 gap-2">
              {(["bg", "surface", "primary", "accent", "ink"] as const).map((k) => {
                const pal = spaceTheme.mode === "dark" ? spaceTheme.dark : spaceTheme.light;
                const isDarkEffective = spaceTheme.mode === "dark";
                return (
                  <div key={k} className="overflow-hidden rounded-xl border border-line">
                    <div className="h-9" style={{ background: isDarkEffective ? pal[k] : pal[k] }} />
                    <p className="truncate px-1.5 py-1 text-[10px] font-medium text-ink-soft">{k}</p>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-ink-soft">
              Current preset: <span className="font-semibold text-ink capitalize">{activePreset}</span>. Light and dark palettes can be edited separately.
            </p>
            <Link
              href="/settings/appearance"
              className="flex items-center gap-3 rounded-2xl border border-line bg-bg-soft/50 p-3.5 transition-colors hover:bg-hover"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary"><Palette className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Space Appearance</span>
                <span className="block text-xs text-ink-soft">Presets, colors and separate light and dark palettes</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft" />
            </Link>
          </div>
        </section>

        {/* Quick links to the other appearance layers */}
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">Where appearance lives</h2>
          <p className="mt-1 text-sm text-ink-soft">Each layer is separate. Changing one never changes the others.</p>
          <div className="mt-4 space-y-2">
            <Link href="/settings/appearance" className="flex items-center gap-3 rounded-2xl border border-line bg-bg-soft/40 p-3 transition-colors hover:bg-hover">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary"><Palette className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Space Appearance</span>
                <span className="block text-xs text-ink-soft">The whole app: background, cards, text, accent</span>
              </span>
              <ChevronRight className="h-4 w-4 text-ink-soft" />
            </Link>
            <Link href="/profile/appearance" className="flex items-center gap-3 rounded-2xl border border-line bg-bg-soft/40 p-3 transition-colors hover:bg-hover">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/25 text-primary"><Sun className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Profile Appearance</span>
                <span className="block text-xs text-ink-soft">Your profile: avatar frames, effects, cover, fonts</span>
              </span>
              <ChevronRight className="h-4 w-4 text-ink-soft" />
            </Link>
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-hover text-primary"><Check className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Collection Appearance</span>
                <span className="block text-xs text-ink-soft">Open a collection, then choose Settings to style it</span>
              </span>
            </div>
          </div>
        </section>

        {/* Account access */}
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">Account access</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Your collections, canvases, pictures, profile and theme are saved to your account. Signing out lives on your
            profile page, with your other account actions.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href="/profile" className="text-sm font-semibold text-primary hover:underline">Go to profile</Link>
          </div>
        </section>

        {/* Danger zone: account deletion */}
        <section className="rounded-3xl border border-danger/30 bg-surface p-5 shadow-soft sm:p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
            <AlertTriangle className="h-5 w-5 text-danger" /> Delete account
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Permanently delete your Nanaven account. This removes your owned collections and canvases, your pictures,
            your profile, your theme and your sign-in. This cannot be undone.
          </p>
          <div className="mt-4">
            <Button type="button" variant="danger" onClick={() => { setDeleteConfirm(""); setDeleteOpen(true); }}>
              <Trash2 className="h-4 w-4" /> Delete my account
            </Button>
          </div>
        </section>
      </div>

      <DeleteAccountDialog
        open={deleteOpen}
        username={currentUser.username}
        confirmValue={deleteConfirm}
        onConfirmChange={setDeleteConfirm}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}

function DeleteAccountDialog({
  open,
  username,
  confirmValue,
  onConfirmChange,
  onClose,
}: {
  open: boolean;
  username: string;
  confirmValue: string;
  onConfirmChange: (value: string) => void;
  onClose: () => void;
}) {
  const { deleteAccount } = useProfileActions();
  const [busy, setBusy] = useState(false);
  const matches = confirmValue.trim().toLowerCase() === username.toLowerCase();

  const submit = async () => {
    if (!matches || busy) return;
    setBusy(true);
    const ok = await deleteAccount();
    if (!ok) setBusy(false);
  };

  return (
    <Dialog
      open={open}
      onClose={() => { if (!busy) onClose(); }}
      title="Delete your account permanently?"
      description="Please read what will be removed before you continue."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={() => void submit()} disabled={!matches} loading={busy}>
            {busy ? "Deleting…" : "Delete account forever"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
          <li>Your profile, profile picture, theme and sign-in credentials are deleted.</li>
          <li>Collections and canvases that you own are deleted, with their pictures.</li>
          <li>Pictures that you uploaded to other people&apos;s collections are removed.</li>
          <li>You are removed from shared collections and canvases.</li>
          <li>Backup copies of uploaded images are kept in the backup folder.</li>
          <li>This action is permanent and cannot be undone.</li>
        </ul>
        <Field label={`Type "${username}" to confirm`} required htmlFor="delete-confirm">
          <Input
            id="delete-confirm"
            value={confirmValue}
            onChange={(e) => onConfirmChange(e.target.value)}
            placeholder={username}
            autoComplete="off"
          />
        </Field>
      </div>
    </Dialog>
  );
}

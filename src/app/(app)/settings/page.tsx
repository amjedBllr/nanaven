"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, ChevronRight, Monitor, Moon, Palette, RotateCcw, Save, Sun, UserCog } from "lucide-react";
import type { ThemeMode } from "@/lib/types";
import {
  selectCurrentUser,
  selectHydrated,
  selectProfileAppearance,
  selectSpaceTheme,
  useAppActions,
  useAppSelector,
} from "@/lib/store";
import { Button, ConfirmDialog, Field, Input, PageHeader, Segmented, Switch } from "@/components/ui";

export default function SettingsPage() {
  const hydrated = useAppSelector(selectHydrated);
  const currentUser = useAppSelector(selectCurrentUser);
  const spaceTheme = useAppSelector(selectSpaceTheme);
  const profileAppearance = useAppSelector(selectProfileAppearance);
  const { updateProfile, updateSpaceTheme, resetDemoData, toast } = useAppActions();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [location, setLocation] = useState("");
  const [errors, setErrors] = useState<{ name?: string; username?: string }>({});
  const [resetOpen, setResetOpen] = useState(false);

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

  const saveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const next: { name?: string; username?: string } = {};
    if (!name.trim() || name.trim().length < 2) next.name = "Use at least 2 characters.";
    const u = username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) next.username = "Use 3–20 letters, numbers, dots or underscores.";
    setErrors(next);
    if (Object.keys(next).length) return;
    updateProfile({ name: name.trim(), username: u, pronouns: pronouns.trim(), location: location.trim() });
    toast("Account details saved.");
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
          <form onSubmit={saveAccount} className="mt-4 space-y-4" noValidate>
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
              <Button type="submit" disabled={!dirty}>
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

        {/* Demo data */}
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="font-serif text-xl font-semibold text-ink">Local demo data</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Nanaven keeps your collections, canvases, profile and theme in this browser only. Nothing is sent to a server yet.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-bg-soft/60 px-3 py-2">
              <dt className="text-xs text-ink-soft">Profile layout</dt>
              <dd className="font-semibold capitalize text-ink">{profileAppearance.layout}</dd>
            </div>
            <div className="rounded-xl bg-bg-soft/60 px-3 py-2">
              <dt className="text-xs text-ink-soft">Avatar frame</dt>
              <dd className="font-semibold capitalize text-ink">{profileAppearance.decorations.ringId.replace(/-/g, " ")}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" /> Reset demo data
            </Button>
            <Link href="/profile" className="text-sm font-semibold text-primary hover:underline">Go to profile</Link>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all demo data?"
        message="Your collections, canvases, profile changes, theme and feedback notes will go back to the starting demo state. This cannot be undone."
        confirmLabel="Reset everything"
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
          toast("Demo data was reset.");
        }}
      />
    </div>
  );
}

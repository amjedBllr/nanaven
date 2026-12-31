"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  ImagePlus,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import type { AvatarShape, CoverKind, ProfileAppearance, ProfileLayout } from "../model";
import { selectCollections } from "@/features/collections";
import { selectCurrentUser, selectProfileAppearance, selectUsers } from "../selectors";
import { selectHydrated } from "@/store/app-slice";
import { selectPictures } from "@/features/pictures";
import { useAppSelector } from "@/store";
import {
  avatarFrames,
  coverGradients,
  defaultProfileAppearance,
  displayFonts,
  profileDecorations,
  profileEffects,
  profileLayouts,
  profileOrnaments,
  profileSeparators,
} from "../decorations";
import { isValidImage } from "@/shared/lib/utils";
import { compressImageToBlob } from "@/shared/lib/image-upload";
import { uploadImageFile } from "@/shared/lib/uploads";
import { Avatar } from "./avatar";
import { ProfileView } from "./profile-view";
import { Button, ColorField, ConfirmDialog, Field, Segmented, Select, Slider, Switch, Tooltip } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import { useProfileActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

type TabId = "avatar" | "frame" | "effects" | "cover" | "colors" | "type" | "layout" | "decor";

const tabs: Array<{ id: TabId; label: string }> = [
  { id: "avatar", label: "Avatar" },
  { id: "frame", label: "Frames" },
  { id: "effects", label: "Effects" },
  { id: "cover", label: "Cover" },
  { id: "colors", label: "Colors" },
  { id: "type", label: "Type" },
  { id: "layout", label: "Layout" },
  { id: "decor", label: "Decor" },
];

const sectionLabels: Record<string, string> = {
  about: "About / bio",
  stats: "Little numbers",
  collections: "Collections",
  contributions: "Recent contributions",
};

export default function ProfileAppearancePage() {
  const router = useRouter();
  const hydrated = useAppSelector(selectHydrated);
  const currentUser = useAppSelector(selectCurrentUser);
  const profileAppearance = useAppSelector(selectProfileAppearance);
  const collections = useAppSelector(selectCollections);
  const pictures = useAppSelector(selectPictures);
  const users = useAppSelector(selectUsers);
  const { uploadAvatar, updateProfileAppearance } = useProfileActions();
  const { toast } = useToast();

  const [draft, setDraft] = useState<ProfileAppearance>(profileAppearance);
  const [tab, setTab] = useState<TabId>("avatar");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [avatarError, setAvatarError] = useState("");

  useEffect(() => {
    if (hydrated) setDraft(profileAppearance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(profileAppearance), [draft, profileAppearance]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = (patch: Partial<ProfileAppearance>) => setDraft((prev) => ({ ...prev, ...patch }));
  const setDeco = (patch: Partial<ProfileAppearance["decorations"]>) => setDraft((prev) => ({ ...prev, decorations: { ...prev.decorations, ...patch } }));

  const save = async () => {
    const ok = await updateProfileAppearance(draft);
    if (!ok) return;
    toast("Profile appearance saved.");
    router.push("/profile");
  };

  const onAvatarPick = async (file: File | undefined) => {
    if (!file) return;
    if (!isValidImage(file)) {
      setAvatarError("Choose an image under 8 MB.");
      return;
    }
    setAvatarError("");
    try {
      const blob = await compressImageToBlob(file, 512, 0.85);
      const ok = await uploadAvatar(blob);
      if (!ok) setAvatarError("Could not upload that image.");
    } catch {
      setAvatarError("Could not read that image.");
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const order = [...draft.sectionOrder];
    const target = index + dir;
    if (target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    set({ sectionOrder: order });
  };

  if (!hydrated) {
    return <div className="grid place-items-center py-24 text-sm text-ink-soft">Loading profile appearance…</div>;
  }

  const preview = (
    <ProfileView
      user={currentUser}
      appearance={draft}
      collections={collections}
      pictures={pictures}
      users={users}
      interactive={false}
      preview
    />
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Back to profile
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">Profile appearance</h1>
          <p className="mt-1 text-sm text-ink-soft">Make your profile feel like you. Changes show in the preview right away.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Unsaved changes</span> : null}
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
          <Button variant="secondary" onClick={() => (dirty ? setConfirmCancel(true) : router.push("/profile"))}>Cancel</Button>
          <Button onClick={() => void save()} disabled={!dirty}>
            <Save className="h-4 w-4" /> Save changes
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_460px]">
        {/* Controls */}
        <div className="min-w-0 lg:order-1">
          {/* Mobile preview toggle */}
          <div className="mb-3 lg:hidden">
            <Button variant="secondary" className="w-full" onClick={() => setShowMobilePreview((v) => !v)}>
              <Eye className="h-4 w-4" /> {showMobilePreview ? "Hide live preview" : "Show live preview"}
            </Button>
            {showMobilePreview ? <div className="mt-3">{preview}</div> : null}
          </div>

          <div className="rounded-3xl border border-line bg-surface shadow-soft">
            <div className="flex gap-1 overflow-x-auto border-b border-line p-2" role="tablist" aria-label="Customization sections">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                    tab === t.id ? "bg-primary text-primary-ink shadow-soft" : "text-ink-soft hover:bg-hover hover:text-ink"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="space-y-5 p-4 sm:p-5">
              {tab === "avatar" ? (
                <>
                  <Field label="Profile picture" optional error={avatarError}>
                    <div className="flex items-center gap-3">
                      <Avatar user={currentUser} size={60} shape={draft.avatarShape} bg={draft.avatarBackground} borderColor={draft.avatarBorderColor} borderWidth={draft.avatarBorderWidth} borderStyle={draft.avatarBorderStyle} decorations={draft.decorations} showEffects />
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="secondary" onClick={() => avatarRef.current?.click()}>
                          <ImagePlus className="h-3.5 w-3.5" /> Change picture
                        </Button>
                      </div>
                      <input ref={avatarRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { void onAvatarPick(e.target.files?.[0]); e.target.value = ""; }} />
                    </div>
                  </Field>

                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Avatar shape</span>
                    <Segmented
                      value={draft.avatarShape}
                      onChange={(v) => set({ avatarShape: v as AvatarShape })}
                      options={[
                        { value: "circle", label: "Circle" },
                        { value: "rounded", label: "Rounded" },
                        { value: "squircle", label: "Squircle" },
                        { value: "hexagon", label: "Hexagon" },
                      ]}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <ColorField label="Border color" value={draft.avatarBorderColor} onChange={(v) => set({ avatarBorderColor: v })} />
                    <ColorField label="Avatar background" value={draft.avatarBackground} onChange={(v) => set({ avatarBackground: v })} />
                  </div>

                  <Slider label="Border thickness" value={draft.avatarBorderWidth} min={0} max={12} onChange={(v) => set({ avatarBorderWidth: v })} suffix="px" />

                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Border style</span>
                    <Segmented
                      value={draft.avatarBorderStyle}
                      onChange={(v) => set({ avatarBorderStyle: v as ProfileAppearance["avatarBorderStyle"] })}
                      options={[
                        { value: "solid", label: "Solid" },
                        { value: "dashed", label: "Dashed" },
                        { value: "double", label: "Double" },
                        { value: "none", label: "None" },
                      ]}
                    />
                  </div>
                </>
              ) : null}

              {tab === "frame" ? (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">Avatar ring or frame</p>
                    <Switch checked={draft.decorations.ringEnabled} onChange={(v) => setDeco({ ringEnabled: v })} label="Enabled" />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {avatarFrames.map((f) => {
                      const active = draft.decorations.ringId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setDeco({ ringId: f.id, ringEnabled: true })}
                          aria-pressed={active}
                          title={f.description}
                          className={cn(
                            "flex flex-col items-center gap-2 rounded-2xl border px-2 pb-3 pt-4 transition-all",
                            active ? "border-primary bg-primary/10" : "border-line bg-surface hover:-translate-y-0.5 hover:bg-hover"
                          )}
                        >
                          <Avatar
                            user={currentUser}
                            size={54}
                            shape={draft.avatarShape}
                            bg={draft.avatarBackground}
                            decorations={{ ...draft.decorations, ringId: f.id, ringEnabled: f.id !== "none", ringScale: 100, ringOffsetX: 0, ringOffsetY: 0, effectId: "none" }}
                          />
                          <span className="text-[11px] font-semibold leading-tight text-ink">{f.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {draft.decorations.ringId !== "none" ? (
                    <div className="space-y-4 rounded-2xl border border-line bg-bg-soft/40 p-4">
                      <ColorField label="Frame color" value={draft.decorations.ringColor} onChange={(v) => setDeco({ ringColor: v })} />
                      <Slider label="Frame size" value={draft.decorations.ringScale} min={80} max={130} onChange={(v) => setDeco({ ringScale: v })} suffix="%" />
                      <Slider label="Shift left / right" value={draft.decorations.ringOffsetX} min={-20} max={20} onChange={(v) => setDeco({ ringOffsetX: v })} suffix="px" />
                      <Slider label="Shift up / down" value={draft.decorations.ringOffsetY} min={-20} max={20} onChange={(v) => setDeco({ ringOffsetY: v })} suffix="px" />
                      <p className="text-xs text-ink-soft">Click a frame above to preview it. The preview panel shows the full result.</p>
                    </div>
                  ) : null}
                </>
              ) : null}

              {tab === "effects" ? (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">Avatar effects</p>
                    <Switch checked={draft.decorations.effectEnabled} onChange={(v) => setDeco({ effectEnabled: v })} label="Enabled" />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-3">
                    {profileEffects.map((fx) => {
                      const active = draft.decorations.effectId === fx.id;
                      return (
                        <button
                          key={fx.id}
                          type="button"
                          onClick={() => setDeco({ effectId: fx.id, effectEnabled: true })}
                          aria-pressed={active}
                          title={fx.description}
                          className={cn(
                            "flex flex-col items-center gap-2 rounded-2xl border px-2 pb-3 pt-4 transition-all",
                            active ? "border-primary bg-primary/10" : "border-line bg-surface hover:-translate-y-0.5 hover:bg-hover"
                          )}
                        >
                          <Avatar
                            user={currentUser}
                            size={54}
                            shape={draft.avatarShape}
                            bg={draft.avatarBackground}
                            decorations={{ ...draft.decorations, effectId: fx.id, effectEnabled: fx.id !== "none" }}
                            showEffects
                          />
                          <span className="text-[11px] font-semibold leading-tight text-ink">{fx.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-ink-soft">{profileEffects.find((f) => f.id === draft.decorations.effectId)?.description}</p>
                  <ColorField label="Effect color" value={draft.decorations.effectColor} onChange={(v) => setDeco({ effectColor: v })} />
                  <Switch checked={draft.decorations.animations} onChange={(v) => setDeco({ animations: v })} label="Animate effects" />
                </>
              ) : null}

              {tab === "cover" ? (
                <>
                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Cover style</span>
                    <Segmented
                      value={draft.coverKind}
                      onChange={(v) => set({ coverKind: v as CoverKind })}
                      options={[
                        { value: "color", label: "Color" },
                        { value: "gradient", label: "Gradient" },
                        { value: "image", label: "Image" },
                      ]}
                    />
                  </div>

                  {draft.coverKind === "color" ? <ColorField label="Cover color" value={draft.coverColor} onChange={(v) => set({ coverColor: v })} /> : null}

                  {draft.coverKind === "gradient" ? (
                    <div>
                      <p className="mb-2 text-sm text-ink">Gradient presets</p>
                      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                        {coverGradients.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => set({ coverGradient: g.css })}
                            aria-label={`${g.name} gradient`}
                            aria-pressed={draft.coverGradient === g.css}
                            title={g.name}
                            className={cn("h-14 rounded-xl border-2 transition-transform hover:scale-105", draft.coverGradient === g.css ? "border-ink" : "border-transparent")}
                            style={{ background: g.css }}
                          />
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {draft.coverKind === "image" ? (
                    <Field label="Cover image" optional hint="PNG or JPG up to 8 MB.">
                      <div className="flex items-center gap-3">
                        <div className="h-16 w-28 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-soft">
                          {draft.coverImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={draft.coverImage} alt="" className="h-full w-full object-cover" style={{ objectPosition: `50% ${draft.coverPositionY}%` }} />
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
                                if (!isValidImage(f)) { toast("Choose an image under 8 MB.", "error"); return; }
                                try {
                                  set({ coverImage: await uploadImageFile(f, { maxSize: 1500, quality: 0.8 }) });
                                } catch {
                                  toast("Could not upload that image.", "error");
                                }
                              };
                              input.click();
                            }}
                          >
                            <ImagePlus className="h-3.5 w-3.5" /> {draft.coverImage ? "Change image" : "Upload image"}
                          </Button>
                          {draft.coverImage ? <Button type="button" size="sm" variant="ghost" onClick={() => set({ coverImage: null })}>Remove</Button> : null}
                        </div>
                      </div>
                    </Field>
                  ) : null}

                  <Slider label="Cover height" value={draft.coverHeight} min={140} max={340} step={4} onChange={(v) => set({ coverHeight: v })} suffix="px" />
                  <Slider label="Image vertical position" value={draft.coverPositionY} min={0} max={100} onChange={(v) => set({ coverPositionY: v })} suffix="%" />
                  <Slider label="Cover overlay" value={Math.round(draft.coverOverlay * 100)} min={0} max={60} onChange={(v) => set({ coverOverlay: v / 100 })} suffix="%" />
                </>
              ) : null}

              {tab === "colors" ? (
                <>
                  <p className="text-xs text-ink-soft">These colors belong to your profile only. They do not change the Nanaven theme.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ColorField label="Accent color" value={draft.accent} onChange={(v) => set({ accent: v })} />
                    <ColorField label="Profile background" value={draft.background} onChange={(v) => set({ background: v })} />
                    <ColorField label="Card surface" value={draft.surface} onChange={(v) => set({ surface: v })} />
                    <ColorField label="Primary text" value={draft.textColor} onChange={(v) => set({ textColor: v })} />
                    <ColorField label="Secondary text" value={draft.mutedColor} onChange={(v) => set({ mutedColor: v })} />
                  </div>
                  <p className="rounded-xl bg-bg-soft px-3 py-2 text-xs text-ink-soft">Tip: keep text dark on light backgrounds and light on dark backgrounds for easy reading.</p>
                </>
              ) : null}

              {tab === "type" ? (
                <>
                  <div>
                    <p className="mb-2 text-sm text-ink">Display name font</p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {displayFonts.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => set({ displayFont: f.id })}
                          aria-pressed={draft.displayFont === f.id}
                          className={cn("rounded-2xl border px-3 py-3 text-left transition-colors", draft.displayFont === f.id ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-hover")}
                        >
                          <span className="block truncate text-xl" style={{ fontFamily: f.css, color: draft.textColor }}>{currentUser.name}</span>
                          <span className="mt-1 block text-[11px] font-semibold text-ink-soft">{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-sm text-ink">Heading font</p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {displayFonts.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => set({ headingFont: f.id })}
                          aria-pressed={draft.headingFont === f.id}
                          className={cn("rounded-2xl border px-3 py-3 text-left transition-colors", draft.headingFont === f.id ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-hover")}
                        >
                          <span className="block truncate text-base font-semibold" style={{ fontFamily: f.css, color: draft.textColor }}>Collections</span>
                          <span className="mt-1 block text-[11px] font-semibold text-ink-soft">{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Section spacing</span>
                    <Segmented
                      value={draft.sectionSpacing}
                      onChange={(v) => set({ sectionSpacing: v as ProfileAppearance["sectionSpacing"] })}
                      options={[
                        { value: "cozy", label: "Cozy" },
                        { value: "balanced", label: "Balanced" },
                        { value: "airy", label: "Airy" },
                      ]}
                    />
                  </div>
                </>
              ) : null}

              {tab === "layout" ? (
                <>
                  <div>
                    <p className="mb-2 text-sm text-ink">Layout preset</p>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {profileLayouts.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => set({ layout: l.id as ProfileLayout })}
                          aria-pressed={draft.layout === l.id}
                          title={l.description}
                          className={cn("rounded-2xl border p-2.5 text-left transition-colors", draft.layout === l.id ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-hover")}
                        >
                          <span className={cn("mb-2 flex h-14 flex-col overflow-hidden rounded-lg border border-line bg-bg-soft/60", l.id === "compact" ? "justify-start" : "")}>
                            <span className="block h-4 w-full" style={{ background: draft.coverGradient }} />
                            <span className={cn("block h-5 w-5 rounded-full border-2 border-surface bg-primary/70", l.id === "classic" || l.id === "creative" ? "-mt-2.5 mx-auto" : "-mt-2.5 ml-2")} />
                            <span className={cn("mt-auto mb-1 block h-1 rounded bg-ink/20", l.id === "editorial" ? "mx-2 w-2/3" : "mx-auto w-1/2")} />
                          </span>
                          <span className="block text-xs font-semibold text-ink">{l.name}</span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-ink-soft">{profileLayouts.find((l) => l.id === draft.layout)?.description}</p>
                  </div>

                  <Slider label="Avatar size" value={draft.avatarSize} min={84} max={184} step={2} onChange={(v) => set({ avatarSize: v })} suffix="px" />
                  <div className="space-y-1.5">
                    <span className="text-sm text-ink">Avatar alignment</span>
                    <Segmented
                      value={draft.avatarAlign}
                      onChange={(v) => set({ avatarAlign: v as "left" | "center" })}
                      options={[
                        { value: "left", label: "Left" },
                        { value: "center", label: "Center" },
                      ]}
                    />
                    <p className="text-[11px] text-ink-soft">Classic and Creative layouts center the avatar. Editorial and Compact align it to the left.</p>
                  </div>

                  <div>
                    <p className="mb-2 text-sm text-ink">Visible sections</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(Object.keys(draft.sections) as Array<keyof ProfileAppearance["sections"]>).map((key) => (
                        <div key={key} className="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2">
                          <span className="text-sm text-ink">{key === "bio" ? "About / bio" : key === "stats" ? "Little numbers" : key === "collections" ? "Collections" : "Recent contributions"}</span>
                          <Switch checked={draft.sections[key]} onChange={(v) => set({ sections: { ...draft.sections, [key]: v } })} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm text-ink">Section order</p>
                    <ul className="space-y-1.5">
                      {draft.sectionOrder.map((key, i) => (
                        <li key={key} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                          <span className="flex-1 text-sm text-ink">{sectionLabels[key] ?? key}</span>
                          <button type="button" onClick={() => moveSection(i, -1)} disabled={i === 0} aria-label={`Move ${sectionLabels[key]} up`} className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-hover disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                          <button type="button" onClick={() => moveSection(i, 1)} disabled={i === draft.sectionOrder.length - 1} aria-label={`Move ${sectionLabels[key]} down`} className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-hover disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : null}

              {tab === "decor" ? (
                <>
                  <div>
                    <p className="mb-2 text-sm text-ink">Profile decorations <span className="text-xs font-normal text-ink-soft">(pick any)</span></p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {profileDecorations.map((d) => {
                        const active = draft.decorations.decorIds.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() =>
                              setDeco({
                                decorIds: active ? draft.decorations.decorIds.filter((x) => x !== d.id) : [...draft.decorations.decorIds, d.id],
                              })
                            }
                            aria-pressed={active}
                            title={d.description}
                            className={cn("flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors", active ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-hover")}
                          >
                            <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", active ? "border-primary bg-primary text-primary-ink" : "border-line")}>{active ? <Check className="h-3 w-3" /> : null}</span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-ink">{d.name}</span>
                              <span className="block truncate text-[11px] text-ink-soft">{d.description}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Decorative separator" htmlFor="pa-sep" hint="Shown between the profile header and the sections.">
                      <Select id="pa-sep" value={draft.decorations.separatorId} onChange={(e) => setDeco({ separatorId: e.target.value })}>
                        {profileSeparators.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </Select>
                    </Field>
                    <Field label="Name ornament" htmlFor="pa-orn" hint="A small motif next to your display name.">
                      <Select id="pa-orn" value={draft.decorations.ornamentId} onChange={(e) => setDeco({ ornamentId: e.target.value })}>
                        {profileOrnaments.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                      </Select>
                    </Field>
                  </div>

                  <p className="flex items-start gap-2 rounded-xl bg-bg-soft px-3 py-2.5 text-xs text-ink-soft">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    A little goes a long way. Try one or two decorations so your profile stays calm and readable.
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Preview */}
        <aside className="hidden lg:order-2 lg:block">
          <div className="sticky top-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft"><Eye className="h-3.5 w-3.5" /> Live preview</p>
              <Tooltip label="This is how your profile page will look.">
                <span className="cursor-help text-[11px] text-ink-soft">?</span>
              </Tooltip>
            </div>
            <div className="max-h-[calc(100dvh-110px)] overflow-y-auto rounded-[28px] p-1">
              {preview}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky save bar */}
      <div className="fixed inset-x-0 bottom-[76px] z-30 px-3 lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-line bg-surface/95 p-2 shadow-lift backdrop-blur">
          <Button variant="secondary" size="sm" className="flex-1" onClick={() => (dirty ? setConfirmCancel(true) : router.push("/profile"))}>Cancel</Button>
          <Button size="sm" className="flex-1" onClick={() => void save()} disabled={!dirty}>
            <Save className="h-3.5 w-3.5" /> {dirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Discard your changes?"
        message="Your profile appearance changes have not been saved."
        confirmLabel="Discard changes"
        onConfirm={() => {
          setDraft(profileAppearance);
          setConfirmCancel(false);
          router.push("/profile");
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset profile appearance?"
        message="All appearance options go back to the Nanaven defaults. Your saved profile does not change until you press Save changes."
        confirmLabel="Reset to defaults"
        onConfirm={() => {
          setDraft({ ...defaultProfileAppearance, decorations: { ...defaultProfileAppearance.decorations } });
          setConfirmReset(false);
        }}
      />
    </div>
  );
}

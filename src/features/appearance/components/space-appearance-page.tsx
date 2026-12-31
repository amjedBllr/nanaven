"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import type { SpaceTheme, ThemeMode, ThemePalette } from "../model";
import { selectHydrated } from "@/store/app-slice";
import { selectSpaceTheme } from "../selectors";
import { useAppSelector } from "@/store";
import { defaultDark, defaultLight, paletteSwatches, themePresets } from "@/features/appearance";
import { readable } from "@/shared/lib/utils";
import { Button, ColorField, ConfirmDialog, PageHeader, Segmented } from "@/shared/ui";
import { cn } from "@/shared/lib/utils";
import { useAppearanceActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

const groups: Array<{ title: string; hint: string; keys: Array<keyof ThemePalette> }> = [
  { title: "Backgrounds", hint: "Page and secondary surfaces.", keys: ["bg", "bgSoft"] },
  { title: "Surfaces", hint: "Cards, muted areas, navigation and hover states.", keys: ["surface", "surface2", "nav", "hover"] },
  { title: "Text", hint: "Main and secondary reading colors.", keys: ["ink", "inkSoft"] },
  { title: "Brand", hint: "Primary actions, accent highlights and borders.", keys: ["primary", "primaryInk", "accent", "line"] },
];

export default function SpaceAppearancePage() {
  const hydrated = useAppSelector(selectHydrated);
  const spaceTheme = useAppSelector(selectSpaceTheme);
  const { updateSpaceTheme, applyThemePreset, resetSpaceTheme } = useAppearanceActions();
  const { toast } = useToast();
  const [editMode, setEditMode] = useState<"light" | "dark">("light");
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (spaceTheme.mode === "dark") setEditMode("dark");
    else if (spaceTheme.mode === "light") setEditMode("light");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spaceTheme.mode]);

  if (!hydrated) {
    return <div className="py-24 text-center text-sm text-ink-soft">Loading appearance…</div>;
  }

  const palette = spaceTheme[editMode];
  const palettes: Record<"light" | "dark", ThemePalette> = { light: spaceTheme.light, dark: spaceTheme.dark };
  const labelFor = (key: keyof ThemePalette) => paletteSwatches.find((s) => s.key === key)?.label ?? key;

  const setColor = (key: keyof ThemePalette, value: string) => {
    const next: SpaceTheme = { ...spaceTheme, [editMode]: { ...palette, [key]: value } };
    updateSpaceTheme(next);
  };

  const resetPalette = () => {
    const base = editMode === "light" ? defaultLight : defaultDark;
    updateSpaceTheme({ ...spaceTheme, [editMode]: { ...base } });
    toast(`${editMode === "light" ? "Light" : "Dark"} palette reset to Parchment defaults.`);
  };

  const modeOptions: Array<{ value: ThemeMode; label: React.ReactNode; title: string }> = [
    { value: "light", label: <span className="inline-flex items-center gap-1.5"><Sun className="h-3.5 w-3.5" /> Light</span>, title: "Always light" },
    { value: "dark", label: <span className="inline-flex items-center gap-1.5"><Moon className="h-3.5 w-3.5" /> Dark</span>, title: "Always dark" },
    { value: "system", label: <span className="inline-flex items-center gap-1.5"><Monitor className="h-3.5 w-3.5" /> System</span>, title: "Follow device" },
  ];

  return (
    <div>
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Back to settings
      </Link>
      <div className="mt-3">
        <PageHeader
          eyebrow="General settings"
          title="Space Appearance"
          subtitle="Choose a preset, then fine-tune light and dark palettes separately. Changes apply to Nanaven right away and stay separate from your profile and collections."
          actions={
            <>
              <Button variant="secondary" onClick={resetPalette}>
                <RotateCcw className="h-4 w-4" /> Reset {editMode} palette
              </Button>
              <Button variant="ghost" onClick={() => setResetOpen(true)}>
                Reset all
              </Button>
            </>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* Mode + presets */}
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft">
            <h2 className="font-serif text-xl font-semibold text-ink">Theme mode</h2>
            <p className="mt-1 text-sm text-ink-soft">Pick which palette Nanaven uses right now.</p>
            <div className="mt-3">
              <Segmented
                value={spaceTheme.mode}
                onChange={(v) => {
                  updateSpaceTheme({ ...spaceTheme, mode: v });
                  if (v !== "system") setEditMode(v);
                }}
                options={modeOptions}
              />
            </div>

            <h3 className="mt-6 text-sm font-semibold text-ink">Theme presets</h3>
            <p className="text-xs text-ink-soft">Each preset sets both the light and dark palette. You can edit them after.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {themePresets.map((p) => {
                const active = spaceTheme.preset === p.id && JSON.stringify(spaceTheme.light) === JSON.stringify(p.light) && JSON.stringify(spaceTheme.dark) === JSON.stringify(p.dark);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { applyThemePreset(p.id); toast(`“${p.name}” preset applied.`); }}
                    aria-pressed={active}
                    className={cn(
                      "rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5",
                      active ? "border-primary bg-primary/5 shadow-soft" : "border-line bg-surface hover:bg-hover"
                    )}
                  >
                    <div className="flex h-14 overflow-hidden rounded-xl border border-black/10">
                      <div className="flex flex-1 flex-col justify-end gap-1 p-2" style={{ background: p.light.bg }}>
                        <span className="block h-3 w-10 rounded-full" style={{ background: p.light.primary }} />
                        <span className="block h-5 w-full rounded-md" style={{ background: p.light.surface, border: `1px solid ${p.light.line}` }} />
                      </div>
                      <div className="flex flex-1 flex-col justify-end gap-1 p-2" style={{ background: p.dark.bg }}>
                        <span className="block h-3 w-10 rounded-full" style={{ background: p.dark.primary }} />
                        <span className="block h-5 w-full rounded-md" style={{ background: p.dark.surface, border: `1px solid ${p.dark.line}` }} />
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span>
                        <span className="block text-sm font-semibold text-ink">{p.name}</span>
                        <span className="block text-[11px] text-ink-soft">{p.description}</span>
                      </span>
                      {active ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Palette editor */}
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">Custom colors</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Edit one palette at a time. Changing dark does not change light, and the other way around.
                </p>
              </div>
              <Segmented
                value={editMode}
                onChange={(v) => setEditMode(v)}
                options={[
                  { value: "light", label: <span className="inline-flex items-center gap-1.5"><Sun className="h-3.5 w-3.5" /> Light palette</span> },
                  { value: "dark", label: <span className="inline-flex items-center gap-1.5"><Moon className="h-3.5 w-3.5" /> Dark palette</span> },
                ]}
              />
            </div>

            <div className="mt-5 space-y-5">
              {groups.map((g) => (
                <div key={g.title}>
                  <h3 className="text-sm font-semibold text-ink">{g.title}</h3>
                  <p className="mb-2 text-xs text-ink-soft">{g.hint}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {g.keys.map((key) => (
                      <ColorField key={key} label={labelFor(key)} value={palette[key]} onChange={(v) => setColor(key, v)} />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-2xl bg-bg-soft/60 p-4 text-sm text-ink-soft">
              <p className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                You are editing the <span className="font-semibold text-ink">{editMode}</span> palette
                {spaceTheme.mode === editMode || (spaceTheme.mode === "system") ? " — it is active now, so the app updates as you pick colors." : " — switch mode to see it across the app."}
              </p>
            </div>
          </section>
        </div>

        {/* Live preview using the edited palette */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl border border-line bg-surface p-4 shadow-soft">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Live preview</p>
              <span className="rounded-full bg-bg-soft px-2.5 py-0.5 text-[11px] font-semibold capitalize text-ink-soft">{editMode} palette</span>
            </div>
            <PalettePreview palette={palette} />
            <div className="mt-4 grid grid-cols-6 gap-1.5">
              {paletteSwatches.map((s) => (
                <div key={s.key} title={`${s.label}: ${palette[s.key]}`} className="aspect-square rounded-lg border border-black/10" style={{ background: palette[s.key] }} />
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
              The preview uses the palette you are editing, even when that mode is not active.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset Space Appearance?"
        message="Both the light and dark palettes go back to the Parchment defaults, and the preset is cleared. Your profile and collections are not touched."
        confirmLabel="Reset appearance"
        onConfirm={() => {
          resetSpaceTheme();
          setEditMode("light");
          setResetOpen(false);
          toast("Space Appearance was reset to defaults.");
        }}
      />
    </div>
  );
}

function PalettePreview({ palette: p }: { palette: ThemePalette }) {
  const primaryInk = readable(p.primary);
  return (
    <div className="overflow-hidden rounded-2xl p-4" style={{ background: p.bg, border: `1px solid ${p.line}` }}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl font-serif text-sm font-bold" style={{ background: p.primary, color: p.primaryInk }}>N</span>
          <span className="font-serif text-base font-semibold" style={{ color: p.ink }}>Nanaven</span>
        </div>
        <span className="rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ background: p.hover, color: p.inkSoft }}>Beta</span>
      </div>

      <div className="mt-3 flex gap-3">
        <div className="hidden w-20 shrink-0 flex-col gap-1 rounded-xl p-2 sm:flex" style={{ background: p.nav, border: `1px solid ${p.line}` }}>
          {["Home", "Collections", "Canvas"].map((x, i) => (
            <span key={x} className="rounded-lg px-2 py-1 text-[10px] font-semibold" style={{ background: i === 0 ? p.hover : "transparent", color: i === 0 ? p.ink : p.inkSoft }}>{x}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="rounded-xl p-3" style={{ background: p.surface, border: `1px solid ${p.line}` }}>
            <p className="text-sm font-semibold" style={{ color: p.ink }}>Slow Mornings</p>
            <p className="mt-0.5 text-[11px]" style={{ color: p.inkSoft }}>A shared space for quiet pictures.</p>
            <div className="mt-2 flex gap-1.5">
              <span className="rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ background: p.primary, color: p.primaryInk }}>Open</span>
              <span className="rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ background: p.hover, color: p.ink }}>Share</span>
            </div>
          </div>
          <div className="rounded-xl p-3" style={{ background: p.surface2, border: `1px solid ${p.line}` }}>
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full" style={{ background: p.accent }} />
              <span className="h-2 w-24 rounded-full" style={{ background: p.ink, opacity: 0.85 }} />
              <span className="ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: p.accent, color: readable(p.accent) }}>New</span>
            </div>
            <p className="mt-2 text-[11px]" style={{ color: p.inkSoft }}>Secondary text on a muted surface.</p>
            <div className="mt-2 rounded-lg px-2.5 py-1.5 text-[11px]" style={{ background: p.bgSoft, border: `1px solid ${p.line}`, color: p.inkSoft }}>Write a caption…</div>
            <span className="mt-2 inline-block rounded-lg px-2 py-1 text-[10px] font-semibold" style={{ background: p.hover, color: p.primary }}>Hover / active state</span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[10px]" style={{ color: p.inkSoft, background: p.bgSoft, padding: "4px 0", borderRadius: 8 }}>
        Text on primary: <span style={{ color: primaryInk, background: p.primary, padding: "1px 6px", borderRadius: 6 }}>{primaryInk}</span>
      </p>
    </div>
  );
}

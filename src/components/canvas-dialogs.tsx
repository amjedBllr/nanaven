"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import type { CanvasProject } from "@/lib/types";
import { useAppActions } from "@/lib/store";
import { compressImage, isValidImage } from "@/lib/utils";
import { Button, ColorField, Dialog, Field, Input, Segmented } from "./ui";

type Format = "square" | "portrait" | "landscape" | "custom";

const formats: Record<Exclude<Format, "custom">, { w: number; h: number; label: string }> = {
  square: { w: 1080, h: 1080, label: "Square · 1080 × 1080" },
  portrait: { w: 1080, h: 1350, label: "Portrait · 1080 × 1350" },
  landscape: { w: 1200, h: 800, label: "Landscape · 1200 × 800" },
};

export function CreateCanvasDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { createCanvas, toast } = useAppActions();
  const [name, setName] = useState("");
  const [format, setFormat] = useState<Format>("square");
  const [customW, setCustomW] = useState(1080);
  const [customH, setCustomH] = useState(1080);
  const [background, setBackground] = useState("#f6efe4");
  const [bgImage, setBgImage] = useState<string | null>(null);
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
      setBgImage(await compressImage(file, 1600, 0.8));
    } catch {
      setErrors((e) => ({ ...e, bg: "Could not read that image." }));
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
    await new Promise((r) => setTimeout(r, 300));
    const project = createCanvas({ name: name.trim(), width: dims.w, height: dims.h, background, backgroundImage: bgImage });
    setBusy(false);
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
              {bgImage ? <Button type="button" size="sm" variant="ghost" onClick={() => setBgImage(null)}>Remove</Button> : null}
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
  const { updateCanvas, toast } = useAppActions();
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
      updateCanvas(project.id, { name: value.trim() });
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
  const { updateCanvas, toast } = useAppActions();
  const [color, setColor] = useState("#f6efe4");
  const [image, setImage] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (project) {
      setColor(project.background);
      setImage(project.backgroundImage);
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
              if (image && image.length > 1_800_000) {
                setErr("That image is too large for local storage. Try a smaller one.");
                return;
              }
              updateCanvas(project.id, { background: color, backgroundImage: image });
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
              {image ? <Button type="button" size="sm" variant="ghost" onClick={() => setImage(null)}>Remove</Button> : null}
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
                setImage(await compressImage(f, 1500, 0.75));
                setErr("");
              } catch {
                setErr("Could not read that image.");
              }
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}

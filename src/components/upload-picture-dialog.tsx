"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { useApp } from "@/lib/store";
import { compressImage, imageDims, isValidImage } from "@/lib/utils";
import { Button, Dialog, Field, Input, Select } from "./ui";

interface Picked {
  id: string;
  name: string;
  preview: string;
  caption: string;
}

export function UploadPictureDialog({
  open,
  onClose,
  fixedCollectionId,
  initialCollectionId,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  fixedCollectionId?: string;
  initialCollectionId?: string;
  onUploaded?: (collectionId: string) => void;
}) {
  const { collections, canUpload, addPicture, toast } = useApp();
  const uploadable = useMemo(() => collections.filter((c) => !c.archived && canUpload(c)), [collections, canUpload]);
  const [collectionId, setCollectionId] = useState(fixedCollectionId ?? initialCollectionId ?? "");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setCollectionId(fixedCollectionId ?? initialCollectionId ?? uploadable[0]?.id ?? "");
      setPicked([]);
      setError("");
      setUploading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError("");
    const next: Picked[] = [];
    const bad: string[] = [];
    for (const file of Array.from(files)) {
      if (!isValidImage(file)) {
        bad.push(file.name);
        continue;
      }
      try {
        const preview = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = () => reject(new Error("read"));
          r.readAsDataURL(file);
        });
        next.push({ id: `${file.name}-${Date.now()}-${Math.random()}`, name: file.name, preview, caption: "" });
      } catch {
        bad.push(file.name);
      }
    }
    setPicked((prev) => [...prev, ...next]);
    if (bad.length) setError(`${bad.length} file${bad.length === 1 ? " was" : "s were"} skipped. Use images under 8 MB.`);
  };

  const submit = async () => {
    if (!collectionId) {
      setError("Choose a collection first.");
      return;
    }
    if (!picked.length) {
      setError("Add at least one picture.");
      return;
    }
    setUploading(true);
    try {
      for (const item of picked) {
        const res = await fetch(item.preview);
        const blob = await res.blob();
        const file = new File([blob], item.name, { type: blob.type || "image/jpeg" });
        const data = await compressImage(file, 1400, 0.82);
        const dims = await imageDims(data);
        addPicture(collectionId, {
          url: data,
          caption: item.caption.trim(),
          width: dims.width,
          height: dims.height,
        });
      }
      toast(`${picked.length} picture${picked.length === 1 ? "" : "s"} added.`);
      onUploaded?.(collectionId);
      onClose();
    } catch {
      setError("Upload failed. Try smaller images.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Upload pictures"
      description="Pictures stay on this device in the demo. They are stored locally."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={uploading}>Cancel</Button>
          <Button onClick={() => void submit()} loading={uploading} disabled={!uploadable.length}>
            {uploading ? "Adding…" : `Add ${picked.length || ""} picture${picked.length === 1 ? "" : "s"}`.replace(/\s+/g, " ").trim()}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!fixedCollectionId ? (
          <Field label="Collection" required htmlFor="upload-collection" hint={uploadable.length ? undefined : "You cannot upload to any collection right now."}>
            <Select id="upload-collection" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
              {uploadable.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
        ) : null}

        <div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-bg-soft/50 px-4 py-7 text-center transition-colors hover:border-primary/50 hover:bg-hover/50"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-primary shadow-soft">
              <UploadCloud className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold text-ink">Choose pictures</span>
            <span className="text-xs text-ink-soft">Select one or more images. PNG, JPG or WebP, up to 8 MB each.</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              void onFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {error ? <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{error}</p> : null}

        {picked.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {picked.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt={p.name} className="aspect-[4/3] w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPicked((prev) => prev.filter((x) => x.id !== p.id))}
                    aria-label={`Remove ${p.name}`}
                    className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-surface/90 text-ink shadow-soft hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="p-2">
                  <Input
                    value={p.caption}
                    onChange={(e) =>
                      setPicked((prev) => prev.map((x) => (x.id === p.id ? { ...x, caption: e.target.value } : x)))
                    }
                    placeholder="Add a caption"
                    aria-label={`Caption for ${p.name}`}
                    className="!py-1.5 !text-xs"
                    maxLength={140}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="flex items-center gap-2 text-xs text-ink-soft">
            <ImagePlus className="h-4 w-4" /> Your selected pictures will show here before you add them.
          </p>
        )}
      </div>
    </Dialog>
  );
}

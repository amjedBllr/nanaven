"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { selectUploadableCollections } from "@/features/collections";
import { useAppSelector } from "@/store";
import { compressImageToBlob } from "@/shared/lib/image-upload";
import { apiErrorMessage } from "@/shared/lib/api";
import { isValidImage } from "@/shared/lib/utils";
import { Button, Dialog, Field, Input, Select } from "@/shared/ui";
import { usePictureActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

interface Picked {
  id: string;
  file: File;
  /** Temporary object URL used only for the on-screen preview. */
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
  const uploadable = useAppSelector(selectUploadableCollections);
  const { uploadPicture } = usePictureActions();
  const { toast } = useToast();
  const [collectionId, setCollectionId] = useState(fixedCollectionId ?? initialCollectionId ?? "");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickedRef = useRef<Picked[]>([]);
  pickedRef.current = picked;

  /** Release a temporary preview URL. */
  const release = useCallback((preview: string) => {
    try {
      URL.revokeObjectURL(preview);
    } catch {
      /* ignore */
    }
  }, []);

  // Release all previews when the dialog unmounts.
  useEffect(() => {
    return () => {
      for (const item of pickedRef.current) release(item.preview);
    };
  }, [release]);

  useEffect(() => {
    if (open) {
      setCollectionId(fixedCollectionId ?? initialCollectionId ?? uploadable[0]?.id ?? "");
      setPicked((prev) => {
        for (const item of prev) release(item.preview);
        return [];
      });
      setError("");
      setUploading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onFiles = (files: FileList | null) => {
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
        // Only create a lightweight preview URL. The file itself is compressed
        // once, directly from the File object, when the user confirms.
        const preview = URL.createObjectURL(file);
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          preview,
          caption: "",
        });
      } catch {
        bad.push(file.name);
      }
    }
    setPicked((prev) => [...prev, ...next]);
    if (bad.length) setError(`${bad.length} file${bad.length === 1 ? " was" : "s were"} skipped: ${bad.join(", ")}. Use images under 8 MB.`);
  };

  const removePicked = (id: string) => {
    setPicked((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) release(target.preview);
      return prev.filter((x) => x.id !== id);
    });
  };

  const closeDialog = () => {
    if (uploading) return;
    onClose();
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
    setError("");
    let added = 0;
    const failed: string[] = [];
    let lastError = "";
    for (const item of picked) {
      try {
        const blob = await compressImageToBlob(item.file, 1600, 0.82);
        await uploadPicture(collectionId, blob, item.caption.trim());
        added += 1;
      } catch (err) {
        failed.push(item.file.name);
        lastError = apiErrorMessage(err, "");
      }
    }
    setUploading(false);
    if (added > 0) {
      toast(`${added} picture${added === 1 ? "" : "s"} added.`);
      onUploaded?.(collectionId);
    }
    if (failed.length) {
      // Keep the failed files in the list so the user can retry.
      setPicked((prev) => {
        const keep = prev.filter((x) => failed.includes(x.file.name));
        for (const item of prev) if (!failed.includes(item.file.name)) release(item.preview);
        return keep;
      });
      setError(
        `${failed.length} picture${failed.length === 1 ? "" : "s"} could not be added: ${failed.join(", ")}.${
          lastError ? ` ${lastError}` : " Try smaller images."
        }`
      );
      return;
    }
    setPicked((prev) => {
      for (const item of prev) release(item.preview);
      return [];
    });
    onClose();
  };

  const countLabel = useMemo(
    () => (uploading ? "Adding…" : `Add ${picked.length || ""} picture${picked.length === 1 ? "" : "s"}`.replace(/\s+/g, " ").trim()),
    [uploading, picked.length]
  );

  return (
    <Dialog
      open={open}
      onClose={closeDialog}
      title="Upload pictures"
      description="Pictures are lightened before upload, then kept safely in your collection."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={closeDialog} disabled={uploading}>Cancel</Button>
          <Button onClick={() => void submit()} loading={uploading} disabled={!uploadable.length}>
            {countLabel}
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
              onFiles(e.target.files);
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
                  <img src={p.preview} alt={p.file.name} className="aspect-[4/3] w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePicked(p.id)}
                    aria-label={`Remove ${p.file.name}`}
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
                    aria-label={`Caption for ${p.file.name}`}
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

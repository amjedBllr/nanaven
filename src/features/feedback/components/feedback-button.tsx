"use client";

import { useCallback, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, MessageSquareHeart, X } from "lucide-react";
import type { FeedbackType } from "../model";
import { selectFeedback } from "../selectors";
import { useAppSelector } from "@/store";
import { compressImage, isValidImage } from "@/shared/lib/utils";
import { Button, Dialog, Field, Input, Textarea } from "@/shared/ui";
import { useFeedbackActions } from "../operations";
import { useToast } from "@/store/toasts-slice";

const types: Array<{ value: FeedbackType; label: string }> = [
  { value: "feature", label: "Feature request" },
  { value: "suggestion", label: "Suggestion" },
  { value: "bug", label: "Bug report" },
  { value: "general", label: "General feedback" },
];

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Contact the editor"
        title="Contact the editor"
        className="group fixed bottom-24 right-4 z-40 flex h-12 items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 text-sm font-semibold text-ink shadow-lift backdrop-blur transition-all hover:border-primary/40 hover:text-primary sm:bottom-6 sm:right-6 sm:h-11 sm:px-4"
      >
        <MessageSquareHeart className="h-5 w-5 text-primary sm:h-4 sm:w-4" aria-hidden />
        <span className="hidden sm:inline">Feedback</span>
      </button>
      <FeedbackDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function FeedbackDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const feedback = useAppSelector(selectFeedback);
  const { submitFeedback } = useFeedbackActions();
  const { toast } = useToast();
  const [type, setType] = useState<FeedbackType>("suggestion");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState("");
  const [errors, setErrors] = useState<{ subject?: string; description?: string; attachment?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setType("suggestion");
    setSubject("");
    setDescription("");
    setAttachment(null);
    setAttachmentName("");
    setErrors({});
    setDone(false);
    setSubmitting(false);
  }, []);

  const close = useCallback(() => {
    onClose();
    window.setTimeout(reset, 250);
  }, [onClose, reset]);

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    if (!isValidImage(file)) {
      setErrors((e) => ({ ...e, attachment: "Choose an image under 8 MB." }));
      return;
    }
    setErrors((e) => ({ ...e, attachment: undefined }));
    try {
      setAttachment(await compressImage(file, 1000, 0.75));
      setAttachmentName(file.name);
    } catch {
      setErrors((e) => ({ ...e, attachment: "Could not read that file." }));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!subject.trim()) next.subject = "Give your request a short subject.";
    else if (subject.trim().length < 3) next.subject = "Use at least 3 characters.";
    if (!description.trim()) next.description = "Tell us a little more.";
    else if (description.trim().length < 10) next.description = "Use at least 10 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 650));
    try {
      submitFeedback({ type, subject: subject.trim(), description: description.trim(), attachment });
      setSubmitting(false);
      setDone(true);
      toast("Your note was sent to the editor.");
    } catch {
      setSubmitting(false);
      setErrors({ description: "Could not save your note. Try again." });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={done ? "Thank you" : "Contact the editor"}
      description={done ? undefined : "Share an idea, report a problem, or just say hello. Your note is saved on this device for now."}
    >
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-primary/15 text-primary">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
            Your {type === "bug" ? "bug report" : type === "feature" ? "feature request" : type === "general" ? "feedback" : "suggestion"} is saved. You have sent {feedback.length} note{feedback.length === 1 ? "" : "s"} so far.
          </p>
          <Button className="mt-5" onClick={close}>Close</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Request type" required>
            <div className="grid grid-cols-2 gap-2">
              {types.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  aria-pressed={type === t.value}
                  className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-all ${
                    type === t.value
                      ? "border-primary bg-primary/10 text-ink"
                      : "border-line bg-surface text-ink-soft hover:bg-hover hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Subject" required htmlFor="fb-subject" error={errors.subject}>
            <Input
              id="fb-subject"
              value={subject}
              maxLength={80}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="A short title for your request"
              aria-invalid={Boolean(errors.subject)}
            />
          </Field>
          <Field label="Description" required htmlFor="fb-desc" error={errors.description} hint={`${description.length}/1000`}>
            <Textarea
              id="fb-desc"
              value={description}
              maxLength={1000}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain your idea, the problem you saw, or what could feel better."
              rows={5}
              aria-invalid={Boolean(errors.description)}
            />
          </Field>
          <Field label="Attachment" optional error={errors.attachment} hint="PNG or JPG, up to 8 MB. Stored only on this device.">
            {attachment ? (
              <div className="relative overflow-hidden rounded-xl border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={attachment} alt="Attachment preview" className="max-h-40 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => { setAttachment(null); setAttachmentName(""); }}
                  aria-label="Remove attachment"
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-surface/90 text-ink shadow-soft hover:bg-hover"
                >
                  <X className="h-4 w-4" />
                </button>
                <p className="truncate bg-surface px-3 py-1.5 text-xs text-ink-soft">{attachmentName}</p>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-bg-soft/50 px-4 py-4 text-sm text-ink-soft transition-colors hover:border-primary/50 hover:text-ink"
                >
                  <ImagePlus className="h-4 w-4" />
                  Add a screenshot or image
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void onPick(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </>
            )}
          </Field>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={submitting}>{submitting ? "Sending…" : "Send note"}</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

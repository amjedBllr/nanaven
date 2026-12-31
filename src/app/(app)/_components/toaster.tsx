"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { selectToasts } from "@/store/toasts-slice";
import { useAppSelector } from "@/store";
import { useToast } from "@/store/toasts-slice";

export function Toaster() {
  const toasts = useAppSelector(selectToasts);
  const { dismissToast } = useToast();
  if (!toasts.length) return null;
  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />,
    error: <AlertCircle className="h-4 w-4 text-danger" />,
    info: <Info className="h-4 w-4 text-primary" />,
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end lg:px-0" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="nv-anim-scale pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-ink shadow-lift"
        >
          {icons[t.kind]}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="rounded-full p-1 text-ink-soft hover:bg-hover hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

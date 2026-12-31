"use client";

import { AlertTriangle, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import { appActions, selectStorageError } from "@/store/app-slice";

/** Shows a visible warning when local saving failed (quota, blocked storage, and so on). */
export function StorageNotice() {
  const error = useAppSelector(selectStorageError);
  const dispatch = useAppDispatch();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="nv-anim-scale fixed inset-x-3 top-3 z-[95] mx-auto flex max-w-md items-start gap-2.5 rounded-2xl border border-danger/40 bg-surface px-4 py-3 text-sm text-ink shadow-lift sm:left-auto sm:right-6 sm:mx-0"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-danger">Changes not saved</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{error}</p>
      </div>
      <button
        type="button"
        onClick={() => dispatch(appActions.setStorageError(null))}
        aria-label="Dismiss storage warning"
        className="rounded-full p-1 text-ink-soft hover:bg-hover hover:text-ink"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

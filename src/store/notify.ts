import type { UnknownAction } from "@reduxjs/toolkit";
import { uid } from "@/shared/lib/utils";
import { apiErrorMessage } from "@/shared/lib/api";
import { toastsActions } from "./toasts-slice";

type Dispatch = (action: UnknownAction) => unknown;

/** Show a toast from outside React components (for example inside thunks). */
export function toastMessage(dispatch: Dispatch, message: string, kind: "success" | "error" | "info" = "error") {
  const id = uid("toast");
  dispatch(toastsActions.pushToast({ id, message, kind }));
  if (typeof window !== "undefined") {
    window.setTimeout(() => dispatch(toastsActions.dismissToast(id)), 4200);
  }
}

/** Show the API error message as an error toast. */
export function toastError(dispatch: Dispatch, error: unknown, fallback?: string) {
  toastMessage(dispatch, apiErrorMessage(error, fallback), "error");
}

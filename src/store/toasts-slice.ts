import { useMemo } from "react";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { uid } from "@/shared/lib/utils";
import { useAppDispatch } from "./index";
import type { RootState } from "./root-reducer";

export interface Toast {
  id: string;
  message: string;
  kind: "success" | "error" | "info";
}

const toastsSlice = createSlice({
  name: "toasts",
  initialState: [] as Toast[],
  reducers: {
    pushToast(state, action: PayloadAction<Toast>) {
      state.push(action.payload);
      if (state.length > 4) state.splice(0, state.length - 4);
    },
    dismissToast(state, action: PayloadAction<string>) {
      return state.filter((t) => t.id !== action.payload);
    },
  },
});

export const toastsActions = toastsSlice.actions;
export const toastsReducer = toastsSlice.reducer;
export const selectToasts = (s: RootState) => s.toasts;

/** App-level toast messages. Toasts are UI feedback, not domain state. */
export function useToast() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      toast: (message: string, kind: Toast["kind"] = "success") => {
        const id = uid("toast");
        dispatch(toastsActions.pushToast({ id, message, kind }));
        window.setTimeout(() => dispatch(toastsActions.dismissToast(id)), 3200);
      },
      dismissToast: (id: string) => dispatch(toastsActions.dismissToast(id)),
    }),
    [dispatch]
  );
}

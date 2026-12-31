"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Provider } from "react-redux";
import { appActions } from "./app-slice";
import { makeStore, type AppStore } from "./index";
import { hydrateWorkspace } from "./hydrate";
import { apiErrorMessage } from "@/shared/lib/api";
import { ThemeEffect } from "@/features/appearance/components/theme-effect";

const PUBLIC_PATHS = ["/", "/login", "/signup"];

/** Loads the signed-in workspace once from the API. */
function StoreHydrator({ store }: { store: AppStore }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let alive = true;

    void (async () => {
      try {
        const result = await hydrateWorkspace(store);
        if (!alive) return;
        if (result === "unauthenticated" && !PUBLIC_PATHS.includes(window.location.pathname)) {
          window.location.replace("/login");
          return;
        }
        store.dispatch(appActions.setHydrated(true));
      } catch (error) {
        if (!alive) return;
        store.dispatch(appActions.setHydrated(true));
        store.dispatch(
          appActions.setStorageError(apiErrorMessage(error, "Could not load your data. Reload the page to try again."))
        );
      }
    })();

    return () => {
      alive = false;
    };
  }, [store]);

  return null;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());
  const value = useMemo(() => ({ store }), [store]);
  return (
    <Provider store={value.store}>
      <StoreHydrator store={value.store} />
      <ThemeEffect />
      {children}
    </Provider>
  );
}

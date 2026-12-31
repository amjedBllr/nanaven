import type { UnknownAction } from "@reduxjs/toolkit";
import {
  MIGRATED_FLAG,
  createIndexedDbBackend,
  loadDomain,
  saveDomain,
  storageErrorMessage,
  STORAGE_ERRORS,
  type DomainKeys,
  type KVBackend,
  type KeyValueStore,
  type LoadedDomain,
} from "@/shared/lib/storage";
import { appActions } from "./app-slice";
import type { RootState } from "./root-reducer";
import { spaceThemePersistence } from "@/features/appearance";
import { profileAppearancePersistence, profilePersistence } from "@/features/profile";
import { collectionsPersistence } from "@/features/collections";
import { picturesPersistence } from "@/features/pictures";
import { canvasesPersistence } from "@/features/canvas";
import { activityPersistence } from "@/features/activity";
import { feedbackPersistence } from "@/features/feedback";

/**
 * One saved domain owned by a feature. `pick` selects the state part used to
 * detect changes, `serialize` returns the stored value, and `hydrate` builds
 * the action that restores a loaded value.
 */
export interface PersistenceDescriptor {
  keys: DomainKeys;
  pick: (state: RootState) => unknown;
  serialize: (state: RootState) => unknown;
  hydrate: (value: unknown) => UnknownAction | null;
}

/**
 * Registry order also defines hydration order. Small domains use localStorage;
 * collections, pictures and canvases use IndexedDB (v2 keys) with a legacy
 * localStorage fallback. Stored key names are kept exactly as before.
 */
export const persistenceDescriptors: PersistenceDescriptor[] = [
  spaceThemePersistence,
  profilePersistence,
  profileAppearancePersistence,
  collectionsPersistence,
  picturesPersistence,
  canvasesPersistence,
  activityPersistence,
  feedbackPersistence,
];

export interface HydratedDomains {
  actions: UnknownAction[];
  loaded: Record<string, LoadedDomain>;
  errors: string[];
}

/** Load every registered domain without deleting any legacy key. */
export async function loadAllDomains(backend: KVBackend | null, ls: KeyValueStore): Promise<HydratedDomains> {
  const results = await Promise.all(
    persistenceDescriptors.map(async (descriptor) => ({
      descriptor,
      loaded: await loadDomain(descriptor.keys, backend, ls),
    }))
  );
  const actions: UnknownAction[] = [];
  const loaded: Record<string, LoadedDomain> = {};
  const errors: string[] = [];
  for (const { descriptor, loaded: result } of results) {
    loaded[descriptor.keys.domain] = result;
    if (result.error && !errors.includes(result.error)) errors.push(result.error);
    if (result.value != null) {
      const action = descriptor.hydrate(result.value);
      if (action) actions.push(action);
    }
  }
  return { actions, loaded, errors };
}

/** Remove every saved key for every registered domain (used by "Reset demo data"). */
export async function clearPersistedDomains(backend: KVBackend | null, ls: KeyValueStore): Promise<void> {
  try {
    for (const { keys } of persistenceDescriptors) {
      ls.removeItem(keys.legacyKey);
      if (keys.v2Key) ls.removeItem(keys.v2Key);
      ls.removeItem(MIGRATED_FLAG(keys.domain));
    }
  } catch {
    /* ignore */
  }
  try {
    if (backend) {
      for (const { keys } of persistenceDescriptors) {
        if (keys.v2Key) await backend.remove(keys.v2Key);
      }
    }
  } catch {
    /* ignore */
  }
}

export interface StoreLike {
  getState: () => RootState;
  subscribe: (listener: () => void) => () => void;
  dispatch: (action: unknown) => unknown;
}

export interface PersistenceOptions {
  backend?: KVBackend | null;
  ls?: KeyValueStore;
  delayMs?: number;
  schedule?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  cancel?: (handle: ReturnType<typeof setTimeout>) => void;
  onError?: (message: string | null) => void;
}

/**
 * Watch the store and persist only the domain that changed. Returns a stop function.
 */
export function subscribePersistence(store: StoreLike, options: PersistenceOptions = {}): () => void {
  const backend = options.backend === undefined ? createIndexedDbBackend() : options.backend;
  const ls = options.ls ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!ls) return () => {};
  const delay = options.delayMs ?? 250;
  const schedule = options.schedule ?? ((fn, ms) => setTimeout(fn, ms));
  const cancel = options.cancel ?? ((h) => clearTimeout(h));
  const onError = options.onError ?? ((message: string | null) => store.dispatch(appActions.setStorageError(message)));

  let prev = store.getState();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const failures = new Map<string, string>();
  let stopped = false;

  const report = () => {
    const first = failures.values().next();
    onError(first.done ? null : (first.value as string));
  };

  const flush = async (descriptor: PersistenceDescriptor) => {
    const domain = descriptor.keys.domain;
    timers.delete(domain);
    if (stopped) return;
    const state = store.getState();
    let json: string;
    try {
      json = JSON.stringify(descriptor.serialize(state));
    } catch {
      failures.set(domain, STORAGE_ERRORS.generic);
      report();
      return;
    }
    const res = await saveDomain(descriptor.keys, json, backend, ls);
    if (res.ok) {
      failures.delete(domain);
      report();
    } else {
      failures.set(domain, res.error ?? STORAGE_ERRORS.generic);
      report();
    }
  };

  const unsubscribe = store.subscribe(() => {
    if (stopped) return;
    const next = store.getState();
    if (next === prev) return;
    for (const descriptor of persistenceDescriptors) {
      if (descriptor.pick(next) === descriptor.pick(prev)) continue;
      const domain = descriptor.keys.domain;
      const existing = timers.get(domain);
      if (existing) cancel(existing);
      timers.set(
        domain,
        schedule(() => {
          void flush(descriptor);
        }, delay)
      );
    }
    prev = next;
  });

  return () => {
    stopped = true;
    unsubscribe();
    for (const handle of timers.values()) cancel(handle);
    timers.clear();
  };
}

export { createIndexedDbBackend, storageErrorMessage };

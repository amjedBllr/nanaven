/**
 * Local persistence for Nanaven.
 *
 * - Small domains (theme, profile, appearance, activity, feedback) stay in localStorage.
 * - Large domains (collections, pictures, canvases) are saved to IndexedDB with an
 *   asynchronous write. Old `nanaven:v1:*` localStorage values stay readable.
 * - The first time a large domain is loaded from a legacy key, it is copied to
 *   IndexedDB. The legacy key is NOT deleted, so the old data stays readable until
 *   the migration is known to succeed.
 * - Only the domain that changed is written. Serialization runs in a timer, away
 *   from the dispatch that changed the state.
 * - Write failures set a visible error. Data is never silently dropped.
 */
import type { ActivityItem, CanvasProject, Collection, FeedbackRequest, Picture, SpaceTheme, User, ProfileAppearance } from "./types";
import { currentUserId, mockCollections } from "./mock-data";
import type { RootState } from "./store/selectors";
import { selectCanvases, selectCollections, selectPictures } from "./store/selectors";
import { appActions } from "./store/slices";

export const LEGACY_KEYS = {
  theme: "nanaven:v1:space-theme",
  profile: "nanaven:v1:profile",
  profileAppearance: "nanaven:v1:profile-appearance",
  collections: "nanaven:v1:collections",
  pictures: "nanaven:v1:pictures",
  canvases: "nanaven:v1:canvases",
  activity: "nanaven:v1:activity",
  feedback: "nanaven:v1:feedback",
} as const;

export type PersistDomain = keyof typeof LEGACY_KEYS;

export const V2_KEYS: Partial<Record<PersistDomain, string>> = {
  collections: "nanaven:v2:collections",
  pictures: "nanaven:v2:pictures",
  canvases: "nanaven:v2:canvases",
};

export const MIGRATED_FLAG = (domain: PersistDomain) => `nanaven:v2:migrated:${domain}`;

/** Domains that can hold large image data URLs and use IndexedDB. */
export const LARGE_DOMAINS: PersistDomain[] = ["collections", "pictures", "canvases"];

export const STORAGE_ERRORS = {
  quota: "Storage is full. Your latest changes were not saved. Free some space and try again.",
  generic: "Could not save your latest changes on this device.",
};

export function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: string; code?: number };
  return e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014;
}

export function storageErrorMessage(err: unknown): string {
  return isQuotaError(err) ? STORAGE_ERRORS.quota : STORAGE_ERRORS.generic;
}

export interface KVBackend {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

const DB_NAME = "nanaven-storage";
const STORE_NAME = "kv";

/** Asynchronous IndexedDB key/value backend. Rejects when IndexedDB is not usable. */
export function createIndexedDbBackend(factory?: IDBFactory): KVBackend {
  let dbPromise: Promise<IDBDatabase> | null = null;

  const open = () => {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const idb = factory ?? (typeof indexedDB !== "undefined" ? indexedDB : undefined);
      if (!idb) {
        reject(new Error("IndexedDB is not available"));
        return;
      }
      let req: IDBOpenDBRequest;
      try {
        req = idb.open(DB_NAME, 1);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Could not open IndexedDB"));
      req.onblocked = () => reject(new Error("IndexedDB is blocked"));
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
    return dbPromise;
  };

  return {
    async get(key: string) {
      const db = await open();
      return new Promise<string | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(typeof req.result === "string" ? req.result : null);
        req.onerror = () => reject(req.error ?? new Error("read failed"));
      });
    },
    async set(key: string, value: string) {
      const db = await open();
      return new Promise<void>((resolve, reject) => {
        let tx: IDBTransaction;
        try {
          tx = db.transaction(STORE_NAME, "readwrite");
        } catch (err) {
          reject(err);
          return;
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("write failed"));
        tx.onabort = () => reject(tx.error ?? new Error("write aborted"));
        try {
          tx.objectStore(STORE_NAME).put(value, key);
        } catch (err) {
          reject(err);
        }
      });
    },
    async remove(key: string) {
      const db = await open();
      return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("delete failed"));
        tx.onabort = () => reject(tx.error ?? new Error("delete aborted"));
        try {
          tx.objectStore(STORE_NAME).delete(key);
        } catch (err) {
          reject(err);
        }
      });
    },
  };
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function safeGet(ls: KeyValueStore, key: string): string | null {
  try {
    return ls.getItem(key);
  } catch {
    return null;
  }
}

function parseJSON<T>(raw: string | null): T | null {
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface LoadedDomain {
  value: unknown | null;
  source: "indexeddb" | "localStorage" | "none";
  migrated?: boolean;
  error?: string;
}

/**
 * Load a domain from the best available source. For large domains, a legacy
 * localStorage value is copied to IndexedDB (non-destructive: the legacy key stays).
 */
export async function loadDomain(
  domain: PersistDomain,
  backend: KVBackend | null,
  ls: KeyValueStore
): Promise<LoadedDomain> {
  const v2Key = V2_KEYS[domain];
  let error: string | undefined;

  if (v2Key && backend) {
    try {
      const raw = await backend.get(v2Key);
      if (raw != null) {
        const value = parseJSON(raw);
        if (value != null) return { value, source: "indexeddb" };
      }
    } catch (err) {
      error = storageErrorMessage(err);
    }
  }

  const legacyRaw = safeGet(ls, LEGACY_KEYS[domain]);
  const legacyValue = parseJSON(legacyRaw);
  if (legacyValue != null) {
    if (v2Key && backend) {
      try {
        await backend.set(v2Key, legacyRaw as string);
        try {
          ls.setItem(MIGRATED_FLAG(domain), "1");
        } catch {
          /* the flag is only informational */
        }
        return { value: legacyValue, source: "localStorage", migrated: true };
      } catch (err) {
        // Migration failed. The legacy key is still intact and readable.
        error = error ?? storageErrorMessage(err);
      }
    }
    return { value: legacyValue, source: "localStorage", migrated: false, error };
  }

  return { value: null, source: "none", error };
}

export interface SaveResult {
  ok: boolean;
  error?: string;
  usedFallback?: boolean;
}

/** Save one domain. Large domains go to IndexedDB first, then fall back to localStorage. */
export async function saveDomain(
  domain: PersistDomain,
  json: string,
  backend: KVBackend | null,
  ls: KeyValueStore
): Promise<SaveResult> {
  const v2Key = V2_KEYS[domain];
  if (v2Key && backend) {
    try {
      await backend.set(v2Key, json);
      return { ok: true };
    } catch {
      // Fall through to localStorage fallback below.
    }
  }
  try {
    ls.setItem(LEGACY_KEYS[domain], json);
    return { ok: true, usedFallback: true };
  } catch (err) {
    return { ok: false, error: storageErrorMessage(err) };
  }
}

/* ----------------------------- state selection ----------------------------- */

function domainData(domain: PersistDomain, state: RootState): unknown {
  switch (domain) {
    case "collections":
      return selectCollections(state);
    case "pictures":
      return selectPictures(state);
    case "canvases":
      return selectCanvases(state);
    case "activity":
      return state.activity;
    case "feedback":
      return state.feedback;
    case "profileAppearance":
      return state.profileAppearance;
    case "theme":
      return state.spaceTheme;
    case "profile":
      return state.users.byId[currentUserId] ?? null;
  }
}

const DOMAINS: PersistDomain[] = [
  "theme",
  "profile",
  "profileAppearance",
  "collections",
  "pictures",
  "canvases",
  "activity",
  "feedback",
];

function domainSliceInput(domain: PersistDomain, state: RootState): unknown {
  switch (domain) {
    case "theme":
      return state.spaceTheme;
    case "profile":
      return state.users.byId[currentUserId];
    case "profileAppearance":
      return state.profileAppearance;
    case "collections":
      return [state.collections.byId, state.collections.allIds];
    case "pictures":
      return [state.pictures.byId, state.pictures.allIds];
    case "canvases":
      return [state.canvases.byId, state.canvases.allIds];
    case "activity":
      return state.activity;
    case "feedback":
      return state.feedback;
  }
}

function changed(domain: PersistDomain, a: RootState, b: RootState): boolean {
  if (domain === "collections") {
    return a.collections.byId !== b.collections.byId || a.collections.allIds !== b.collections.allIds;
  }
  if (domain === "pictures") {
    return a.pictures.byId !== b.pictures.byId || a.pictures.allIds !== b.pictures.allIds;
  }
  if (domain === "canvases") {
    return a.canvases.byId !== b.canvases.byId || a.canvases.allIds !== b.canvases.allIds;
  }
  return domainSliceInput(domain, a) !== domainSliceInput(domain, b);
}

/* ----------------------------- hydration ----------------------------- */

export interface HydratedData {
  theme: Partial<SpaceTheme> | null;
  profile: Partial<User> | null;
  profileAppearance: Partial<ProfileAppearance> | null;
  collections: Collection[] | null;
  pictures: Picture[] | null;
  canvases: CanvasProject[] | null;
  activity: ActivityItem[] | null;
  feedback: FeedbackRequest[] | null;
  errors: string[];
}

export async function loadAllDomains(
  backend: KVBackend | null,
  ls: KeyValueStore
): Promise<HydratedData> {
  const results = await Promise.all(DOMAINS.map((d) => loadDomain(d, backend, ls)));
  const byDomain = Object.fromEntries(DOMAINS.map((d, i) => [d, results[i]])) as Record<PersistDomain, LoadedDomain>;
  const errors: string[] = [];
  for (const d of DOMAINS) {
    const e = byDomain[d].error;
    if (e && !errors.includes(e)) errors.push(e);
  }
  const arr = <T,>(v: unknown): T[] | null => (Array.isArray(v) ? (v as T[]) : null);
  const cols = arr<Collection>(byDomain.collections.value);
  return {
    theme: (byDomain.theme.value as Partial<SpaceTheme> | null) ?? null,
    profile: (byDomain.profile.value as Partial<User> | null) ?? null,
    profileAppearance: (byDomain.profileAppearance.value as Partial<ProfileAppearance> | null) ?? null,
    collections: cols && cols.length ? cols.map((x) => ({ ...x, appearance: { ...mockCollections[0].appearance, ...x.appearance } })) : null,
    pictures: arr<Picture>(byDomain.pictures.value),
    canvases: arr<CanvasProject>(byDomain.canvases.value),
    activity: arr<ActivityItem>(byDomain.activity.value),
    feedback: arr<FeedbackRequest>(byDomain.feedback.value),
    errors,
  };
}

/* ----------------------------- change subscription ----------------------------- */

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
  const timers = new Map<PersistDomain, ReturnType<typeof setTimeout>>();
  const failures = new Map<PersistDomain, string>();
  let stopped = false;

  const report = () => {
    const first = failures.values().next();
    onError(first.done ? null : (first.value as string));
  };

  const flush = async (domain: PersistDomain) => {
    timers.delete(domain);
    if (stopped) return;
    const state = store.getState();
    let json: string;
    try {
      json = JSON.stringify(domainData(domain, state));
    } catch {
      failures.set(domain, STORAGE_ERRORS.generic);
      report();
      return;
    }
    const res = await saveDomain(domain, json, backend, ls);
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
    for (const domain of DOMAINS) {
      if (!changed(domain, prev, next)) continue;
      const existing = timers.get(domain);
      if (existing) cancel(existing);
      timers.set(
        domain,
        schedule(() => {
          void flush(domain);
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

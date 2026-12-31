/**
 * Generic local storage helpers for Nanaven.
 *
 * - Small domains stay in localStorage.
 * - Large domains can use an asynchronous IndexedDB key/value backend.
 * - Legacy localStorage values stay readable. When a large domain is copied to
 *   IndexedDB for the first time, the legacy key is NOT deleted.
 * - Write failures set a visible error. Data is never silently dropped.
 *
 * Domain keys and hydration live with each feature. This module has no
 * knowledge of any feature.
 */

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

/** Keys that describe one persisted domain. Stored key names never change. */
export interface DomainKeys {
  domain: string;
  legacyKey: string;
  v2Key?: string;
}

export const MIGRATED_FLAG = (domain: string) => `nanaven:v2:migrated:${domain}`;

export interface LoadedDomain {
  value: unknown | null;
  source: "indexeddb" | "localStorage" | "none";
  migrated?: boolean;
  error?: string;
}

/**
 * Load a domain from the best available source. For domains with a v2 key, a
 * legacy localStorage value is copied to IndexedDB (non-destructive: the
 * legacy key stays).
 */
export async function loadDomain(
  keys: DomainKeys,
  backend: KVBackend | null,
  ls: KeyValueStore
): Promise<LoadedDomain> {
  const v2Key = keys.v2Key;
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

  const legacyRaw = safeGet(ls, keys.legacyKey);
  const legacyValue = parseJSON(legacyRaw);
  if (legacyValue != null) {
    if (v2Key && backend) {
      try {
        await backend.set(v2Key, legacyRaw as string);
        try {
          ls.setItem(MIGRATED_FLAG(keys.domain), "1");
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

/** Save one domain. Domains with a v2 key go to IndexedDB first, then fall back to localStorage. */
export async function saveDomain(
  keys: DomainKeys,
  json: string,
  backend: KVBackend | null,
  ls: KeyValueStore
): Promise<SaveResult> {
  const v2Key = keys.v2Key;
  if (v2Key && backend) {
    try {
      await backend.set(v2Key, json);
      return { ok: true };
    } catch {
      // Fall through to localStorage fallback below.
    }
  }
  try {
    ls.setItem(keys.legacyKey, json);
    return { ok: true, usedFallback: true };
  } catch (err) {
    return { ok: false, error: storageErrorMessage(err) };
  }
}

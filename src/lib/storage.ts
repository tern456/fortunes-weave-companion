/**
 * A small async key-value store backed by IndexedDB, falling back to an in-memory map when
 * IndexedDB is unavailable (private browsing, old browsers, blocked storage).
 */

const DATABASE_NAME = 'fortunes-weave-companion';
const STORE_NAME = 'kv';

let databasePromise: Promise<IDBDatabase | null> | null = null;
const memoryStore = new Map<string, unknown>();

/** Opens the database once; resolves to `null` if IndexedDB can't be used. */
function openDatabase(): Promise<IDBDatabase | null> {
  if (!databasePromise) {
    databasePromise = new Promise((resolve) => {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null);
        const request = indexedDB.open(DATABASE_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
        request.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return databasePromise;
}

/** Runs one request against the store; resolves to its result, or `undefined` on any failure. */
function runRequest<T>(
  mode: IDBTransactionMode,
  makeRequest: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | undefined> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve) => {
        if (!database) return resolve(undefined);
        try {
          const request = makeRequest(
            database.transaction(STORE_NAME, mode).objectStore(STORE_NAME),
          );
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve(undefined);
        } catch {
          resolve(undefined);
        }
      }),
  );
}

/** The app's key-value store. Values must be structured-cloneable. */
export const kvStore = {
  /** Reads a value; `undefined` when missing or unreadable. The caller vouches for its type. */
  async get<T>(key: string): Promise<T | undefined> {
    return (await openDatabase())
      ? (runRequest('readonly', (store) => store.get(key)) as Promise<T | undefined>)
      : (memoryStore.get(key) as T | undefined);
  },
  async set(key: string, value: unknown): Promise<void> {
    if (!(await openDatabase())) {
      memoryStore.set(key, value);
      return;
    }
    await runRequest('readwrite', (store) => store.put(value, key));
  },
  async del(key: string): Promise<void> {
    if (!(await openDatabase())) {
      memoryStore.delete(key);
      return;
    }
    await runRequest('readwrite', (store) => store.delete(key));
  },
  /** Whether values survive a reload (IndexedDB is available). */
  async persistent(): Promise<boolean> {
    return (await openDatabase()) != null;
  },
};

/**
 * Asks the browser to keep this site's storage from being evicted.
 * Resolves to whether storage is persistent, or `null` if the browser can't tell.
 */
export async function requestPersistentStorage(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persist) return null;
    return (await navigator.storage.persisted()) ? true : await navigator.storage.persist();
  } catch {
    return null;
  }
}

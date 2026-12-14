const DB_NAME = 'ekflight';
const DB_VERSION = 1;
const STORE = 'handles';

export const DATA_FILE_HANDLE_KEY = 'data-file';

const memory = new Map<string, FileSystemFileHandle>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    dbPromise = Promise.resolve(null);
    return dbPromise;
  }
  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        if (!db) {
          reject(new Error('IndexedDB unavailable'));
          return;
        }
        try {
          const tx = db.transaction(STORE, mode);
          const request = action(tx.objectStore(STORE));
          let result: T | undefined;
          request.onsuccess = () => {
            result = request.result;
          };
          request.onerror = () => reject(request.error);
          tx.oncomplete = () => resolve(result as T);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        } catch (error) {
          reject(error);
        }
      }),
  );
}

export async function putFileHandle(
  handle: FileSystemFileHandle,
  key: string = DATA_FILE_HANDLE_KEY,
): Promise<boolean> {
  memory.set(key, handle);
  try {
    await runTransaction('readwrite', (store) => store.put(handle, key));
    return true;
  } catch {
    return typeof indexedDB === 'undefined';
  }
}

export async function getFileHandle(
  key: string = DATA_FILE_HANDLE_KEY,
): Promise<FileSystemFileHandle | null> {
  const cached = memory.get(key);
  if (cached) return cached;
  try {
    const stored = await runTransaction<FileSystemFileHandle | undefined>(
      'readonly',
      (store) => store.get(key),
    );
    if (stored) {
      memory.set(key, stored);
      return stored;
    }
  } catch {
    /* fall back to memory */
  }
  return memory.get(key) ?? null;
}

export async function deleteFileHandle(
  key: string = DATA_FILE_HANDLE_KEY,
): Promise<void> {
  memory.delete(key);
  try {
    await runTransaction('readwrite', (store) => store.delete(key));
  } catch {
    /* ignore */
  }
}

export function resetFileHandleMemory(): void {
  memory.clear();
}

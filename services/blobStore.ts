import { ManagedFile } from '../types';

const DB_NAME = 'AMPCGPortalBlobDB';
const DB_VERSION = 1;
const BLOB_STORE = 'blobs';
const KV_STORE = 'kv';
const MANAGED_FILES_KEY = 'persistedManagedFiles';

const memoryBlobCache = new Map<string, string>();

const openDatabase = (): Promise<IDBDatabase | null> => {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE);
        }
        if (!db.objectStoreNames.contains(KV_STORE)) {
          db.createObjectStore(KV_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

export const setMemoryBlob = (key: string, content: string): void => {
  if (key && content) {
    memoryBlobCache.set(key, content);
  }
};

export const getMemoryBlob = (key: string): string | undefined => {
  return memoryBlobCache.get(key);
};

export const saveBlobsToIdb = async (entries: Array<{ key: string; content: string }>): Promise<void> => {
  if (!entries || entries.length === 0) return;
  entries.forEach(({ key, content }) => {
    if (key && content) memoryBlobCache.set(key, content);
  });

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(BLOB_STORE, 'readwrite');
      const store = tx.objectStore(BLOB_STORE);
      entries.forEach(({ key, content }) => {
        if (key && content) {
          store.put(content, key);
        }
      });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
};

export const loadAllBlobsFromIdb = async (): Promise<Record<string, string>> => {
  const result: Record<string, string> = {};
  memoryBlobCache.forEach((val, key) => {
    result[key] = val;
  });

  const db = await openDatabase();
  if (!db) return result;

  return new Promise<Record<string, string>>((resolve) => {
    try {
      const tx = db.transaction(BLOB_STORE, 'readonly');
      const store = tx.objectStore(BLOB_STORE);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();
      tx.oncomplete = () => {
        const keys = (keysReq.result || []) as string[];
        const vals = (valsReq.result || []) as string[];
        keys.forEach((k, idx) => {
          if (typeof k === 'string' && typeof vals[idx] === 'string') {
            result[k] = vals[idx];
            memoryBlobCache.set(k, vals[idx]);
          }
        });
        db.close();
        resolve(result);
      };
      tx.onerror = () => {
        db.close();
        resolve(result);
      };
    } catch {
      db.close();
      resolve(result);
    }
  });
};

export const saveManagedFilesToIdb = async (files: ManagedFile[]): Promise<void> => {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(KV_STORE, 'readwrite');
      const store = tx.objectStore(KV_STORE);
      store.put(files, MANAGED_FILES_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
};

export const loadManagedFilesFromIdb = async (): Promise<ManagedFile[]> => {
  const db = await openDatabase();
  if (!db) return [];

  return new Promise<ManagedFile[]>((resolve) => {
    try {
      const tx = db.transaction(KV_STORE, 'readonly');
      const store = tx.objectStore(KV_STORE);
      const req = store.get(MANAGED_FILES_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(Array.isArray(req.result) ? req.result : []);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
};

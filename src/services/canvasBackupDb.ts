import type { CanvasBackupMetadata, CanvasBackupSnapshot } from '../types/annotator';
import { silently } from '../utils/common';

export const BACKUP_DB_NAME = 'sakutto-canvas-backup-db';
export const BACKUP_STORE_NAME = 'backup-store';
export const BACKUP_DB_VERSION = 1;
export const BACKUP_META_KEY = 'meta';
export const BACKUP_LATEST_KEY = 'latest';

let backupMutationQueue: Promise<unknown> = Promise.resolve();
const pendingBackupTasks = new Set<Promise<unknown>>();

function enqueueBackupMutation<T>(fn: () => Promise<T>): Promise<T> {
  const next = backupMutationQueue.then(fn, fn);
  backupMutationQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function registerPendingBackupTask<T>(task: Promise<T>): Promise<T> {
  const tracked = task.finally(() => {
    pendingBackupTasks.delete(tracked);
  });
  pendingBackupTasks.add(tracked);
  return tracked;
}

export async function awaitPendingBackupTasks(): Promise<void> {
  while (pendingBackupTasks.size > 0) {
    await Promise.allSettled([...pendingBackupTasks]);
  }
}

function openBackupDb(idb: IDBFactory): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = idb.open(BACKUP_DB_NAME, BACKUP_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(BACKUP_STORE_NAME)) {
          db.createObjectStore(BACKUP_STORE_NAME);
        }
      };
      req.onblocked = () => resolve(null);
      req.onerror = () => resolve(null);
      req.onsuccess = () => {
        const db = req.result;
        try {
          db.onversionchange = () => silently(() => db.close());
        } catch {
          // ignore read-only onversionchange in minimal IDB shims
        }
        resolve(db);
      };
    } catch {
      resolve(null);
    }
  });
}

async function withBackupStore<T>(
  idb: IDBFactory | null,
  mode: IDBTransactionMode,
  fallback: T,
  run: (store: IDBObjectStore, tx: IDBTransaction, finish: (result: T) => void) => void,
): Promise<T> {
  if (!idb || typeof idb.open !== 'function') return fallback;
  const db = await openBackupDb(idb);
  if (!db) return fallback;

  return new Promise<T>((resolve) => {
    let settled = false;
    const settle = (value: T) => {
      if (settled) return;
      settled = true;
      silently(() => db.close());
      resolve(value);
    };

    try {
      if (!db.objectStoreNames?.contains(BACKUP_STORE_NAME)) {
        settle(fallback);
        return;
      }
      const tx = db.transaction(BACKUP_STORE_NAME, mode);
      tx.onabort = () => settle(fallback);
      tx.onerror = () => settle(fallback);
      const store = tx.objectStore(BACKUP_STORE_NAME);
      run(store, tx, settle);
    } catch {
      settle(fallback);
    }
  });
}

function isValidBackupMeta(raw: unknown): raw is CanvasBackupMetadata {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const { savedAt, elementCount } = raw as Partial<CanvasBackupMetadata>;
  return (
    typeof savedAt === 'number' &&
    Number.isFinite(savedAt) &&
    savedAt >= 0 &&
    typeof elementCount === 'number' &&
    Number.isInteger(elementCount) &&
    elementCount > 0
  );
}

function isValidBackupSnapshot(raw: unknown): raw is CanvasBackupSnapshot {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const s = raw as Partial<CanvasBackupSnapshot>;
  return (
    s.version === 1 &&
    typeof s.savedAt === 'number' &&
    Number.isFinite(s.savedAt) &&
    s.savedAt >= 0 &&
    typeof s.elementCount === 'number' &&
    Number.isInteger(s.elementCount) &&
    s.elementCount > 0 &&
    Array.isArray(s.elements) &&
    s.elements.length > 0 &&
    Boolean(s.appState) &&
    typeof s.appState === 'object' &&
    !Array.isArray(s.appState) &&
    typeof s.appState?.viewBackgroundColor === 'string' &&
    Boolean(s.files) &&
    typeof s.files === 'object' &&
    !Array.isArray(s.files)
  );
}

function clearKeysInStore(idb: IDBFactory | null): Promise<boolean> {
  return withBackupStore(idb, 'readwrite', false, (store, tx, finish) => {
    tx.oncomplete = () => finish(true);
    store.delete(BACKUP_META_KEY);
    store.delete(BACKUP_LATEST_KEY);
  });
}

export async function saveCanvasBackup(
  snapshot: CanvasBackupSnapshot,
  idb: IDBFactory | null = typeof indexedDB !== 'undefined' ? indexedDB : null,
): Promise<boolean> {
  const meta: CanvasBackupMetadata = {
    savedAt: snapshot.savedAt,
    elementCount: snapshot.elementCount,
  };
  return enqueueBackupMutation(() =>
    withBackupStore(idb, 'readwrite', false, (store, tx, finish) => {
      tx.oncomplete = () => finish(true);
      store.put(meta, BACKUP_META_KEY);
      store.put(snapshot, BACKUP_LATEST_KEY);
    }),
  );
}

export async function loadCanvasBackupMeta(
  idb: IDBFactory | null = typeof indexedDB !== 'undefined' ? indexedDB : null,
): Promise<CanvasBackupMetadata | null> {
  return enqueueBackupMutation(() =>
    withBackupStore<CanvasBackupMetadata | null>(idb, 'readonly', null, (store, _tx, finish) => {
      const req = store.get(BACKUP_META_KEY);
      req.onsuccess = () => {
        const res = req.result;
        finish(isValidBackupMeta(res) ? { savedAt: res.savedAt, elementCount: res.elementCount } : null);
      };
      req.onerror = () => finish(null);
    }),
  );
}

export async function loadCanvasBackup(
  idb: IDBFactory | null = typeof indexedDB !== 'undefined' ? indexedDB : null,
): Promise<CanvasBackupSnapshot | null> {
  return enqueueBackupMutation(async () => {
    const raw = await withBackupStore<unknown>(
      idb,
      'readonly',
      undefined,
      (store, _tx, finish) => {
        const req = store.get(BACKUP_LATEST_KEY);
        req.onsuccess = () => finish(req.result);
        req.onerror = () => finish(undefined);
      },
    );
    if (isValidBackupSnapshot(raw)) {
      return raw;
    }
    if (raw !== undefined) {
      await clearKeysInStore(idb);
    }
    return null;
  });
}

export async function clearCanvasBackup(
  idb: IDBFactory | null = typeof indexedDB !== 'undefined' ? indexedDB : null,
): Promise<boolean> {
  return enqueueBackupMutation(() => clearKeysInStore(idb));
}

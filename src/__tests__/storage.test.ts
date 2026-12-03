import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { IDBFactory } from 'fake-indexeddb';
import { runInstantResetWithApi } from '../annotator/apiActions';
import {
  awaitPendingBackupTasks,
  BACKUP_STORE_NAME,
  clearCanvasBackup,
  loadCanvasBackup,
  loadCanvasBackupMeta,
  saveCanvasBackup,
} from '../services/canvasBackupDb';
import {
  clearIndexedDbFiles,
  FILES_DB_NAME,
  FILES_DB_VERSION,
  FILES_STORE_NAME,
  loadFilesFromIndexedDb,
  saveFilesToIndexedDb,
} from '../services/filesDb';
import {
  applyExportPreset,
  bootstrapCleanCanvas,
  buildCanvasBackupSnapshot,
  cancelPendingScenePersist,
  DEFAULT_PEN_COLOR,
  flushPendingScenePersist,
  loadInitialSceneData,
  loadPrefs,
  LS_ELEMENTS_KEY,
  LS_PREFS_KEY,
  LS_STATE_KEY,
  markPersistedFileIds,
  normalizeFormat,
  persistSceneImmediately,
  resetPersistedFilesCache,
  resolveExportPreset,
  resolveFontProfile,
  resolveTheme,
  savePrefs,
  scheduleScenePersist,
  shouldSkipAutoReset,
} from '../services/storageBridge';

describe('storageBridge, filesDb & debounced persistence race prevention', () => {
  beforeEach(() => {
    localStorage.clear();
    resetPersistedFilesCache();
    vi.useRealTimers();
  });

  afterEach(() => {
    cancelPendingScenePersist();
    resetPersistedFilesCache();
    vi.useRealTimers();
  });

  it('normalizes format values and resolves/applies export presets cleanly', () => {
    expect(normalizeFormat('SVG')).toBe('svg');
    expect(normalizeFormat('png')).toBe('png');
    expect(normalizeFormat('invalid')).toBe('png');

    expect(resolveExportPreset({ background: false, padding: false })).toBe('screenshot');
    expect(resolveExportPreset({ background: true, padding: true })).toBe('whiteboard');
    expect(resolveExportPreset({ background: true, padding: false })).toBe('custom');
    expect(resolveExportPreset({ background: false, padding: true })).toBe('custom');

    const base = loadPrefs(localStorage).exportOpts;
    const wb = applyExportPreset({ ...base, darkMode: true, format: 'svg' }, 'whiteboard');
    expect(wb).toEqual({
      onlySelected: true,
      background: true,
      darkMode: true,
      embedScene: false,
      padding: true,
      format: 'svg',
    });
    const ss = applyExportPreset(wb, 'screenshot');
    expect(ss).toEqual({
      onlySelected: true,
      background: false,
      darkMode: true,
      embedScene: false,
      padding: false,
      format: 'svg',
    });
  });

  it('bootstraps clean canvas and applies default pen color, screenshot export preset, and overlap selection', () => {
    localStorage.setItem(LS_ELEMENTS_KEY, JSON.stringify([{ id: 'old-el' }]));
    const res = bootstrapCleanCanvas({ storage: localStorage, hash: '' });
    expect(res.skipped).toBe(false);
    expect(res.autoReset).toBe(true);
    expect(res.prefs.boxSelectionMode).toBe('overlap');
    expect(res.prefs.inputDevice).toBe('trackpad');
    expect(res.prefs.exportOpts.background).toBe(false);
    expect(res.prefs.exportOpts.padding).toBe(false);
    expect(resolveExportPreset(res.prefs.exportOpts)).toBe('screenshot');
    expect(localStorage.getItem(LS_ELEMENTS_KEY)).toBe('[]');
    const st = JSON.parse(localStorage.getItem(LS_STATE_KEY) || '{}');
    expect(st.currentItemStrokeColor).toBe(DEFAULT_PEN_COLOR);
    expect(st.boxSelectionMode).toBe('overlap');
    expect(st.inputDevice).toBe('trackpad');
    expect('exportScale' in st).toBe(false);
  });

  it('migrates legacy defaultPink: false, preserves saved background/padding, and handles corrupted payloads', () => {
    localStorage.setItem(
      LS_PREFS_KEY,
      JSON.stringify({
        quickOpts: { defaultPink: false },
        exportOpts: { background: true, padding: false },
      }),
    );
    const prefs = loadPrefs(localStorage);
    expect(prefs.quickOpts.defaultPenColor).toBe('#1e1e1e');
    expect(prefs.exportOpts.background).toBe(true);
    expect(prefs.exportOpts.padding).toBe(false);
    expect(resolveExportPreset(prefs.exportOpts)).toBe('custom');

    localStorage.setItem(LS_PREFS_KEY, '[]');
    expect(loadPrefs(localStorage).exportOpts.padding).toBe(false);
    expect(loadPrefs(localStorage).exportOpts.background).toBe(false);

    localStorage.setItem(LS_PREFS_KEY, '{broken-json');
    expect(loadPrefs(localStorage).quickOpts.defaultPenColor).toBe(DEFAULT_PEN_COLOR);
  });

  it('skips auto-reset when hash contains #json= or #addLibrary=', () => {
    expect(shouldSkipAutoReset('#json=abc')).toBe(true);
    expect(shouldSkipAutoReset('#addLibrary=xyz')).toBe(true);
    expect(shouldSkipAutoReset('')).toBe(false);
  });

  it('saves and reloads preferences including language, themeMode, boxSelectionMode, inputDevice, quickSaveMode, and pen color', () => {
    const prefs = loadPrefs(localStorage);
    expect(prefs.quickSaveMode).toBe('direct');
    prefs.lang = 'zh-TW';
    prefs.themeMode = 'system';
    prefs.boxSelectionMode = 'contain';
    prefs.inputDevice = 'mouse';
    prefs.quickSaveMode = 'dialog';
    prefs.exportOpts.format = 'svg';
    prefs.quickOpts.autoResetOnOpen = false;
    prefs.quickOpts.defaultPenColor = '#1971c2';
    savePrefs(prefs, localStorage);

    const reloaded = loadPrefs(localStorage);
    expect(reloaded.lang).toBe('zh-TW');
    expect(reloaded.themeMode).toBe('system');
    expect(reloaded.boxSelectionMode).toBe('contain');
    expect(reloaded.inputDevice).toBe('mouse');
    expect(reloaded.quickSaveMode).toBe('dialog');
    expect(reloaded.exportOpts.format).toBe('svg');
    expect(reloaded.quickOpts.autoResetOnOpen).toBe(false);
    expect(reloaded.quickOpts.defaultPenColor).toBe('#1971c2');
    expect(localStorage.getItem(LS_PREFS_KEY)).toBeTruthy();

    localStorage.setItem(LS_PREFS_KEY, JSON.stringify({ quickSaveMode: 'invalid-mode' }));
    expect(loadPrefs(localStorage).quickSaveMode).toBe('direct');
  });

  it('migrates legacy preferJpFont to preferredFontProfile and auto-resolves by UI language', () => {
    expect(resolveFontProfile({ lang: 'en', preferredFontProfile: null })).toBe('default');
    expect(resolveFontProfile({ lang: 'ja-JP', preferredFontProfile: null })).toBe('ja');
    expect(resolveFontProfile({ lang: 'ko-KR', preferredFontProfile: null })).toBe('ko');
    expect(resolveFontProfile({ lang: 'zh-CN', preferredFontProfile: null })).toBe('zh-CN');
    expect(resolveFontProfile({ lang: 'zh-TW', preferredFontProfile: null })).toBe('zh-TW');

    localStorage.setItem(LS_PREFS_KEY, JSON.stringify({ lang: 'en', preferJpFont: true }));
    expect(loadPrefs(localStorage).preferredFontProfile).toBe('ja');

    localStorage.setItem(LS_PREFS_KEY, JSON.stringify({ lang: 'ja-JP', preferJpFont: false }));
    expect(loadPrefs(localStorage).preferredFontProfile).toBe('default');

    localStorage.setItem(LS_PREFS_KEY, JSON.stringify({ lang: 'zh-TW', preferredFontProfile: 'ko' }));
    const koPref = loadPrefs(localStorage);
    expect(koPref.preferredFontProfile).toBe('ko');
    expect(resolveFontProfile(koPref)).toBe('ko');
  });

  it('cancels pending debounced scene persist when instant reset runs within 250ms', async () => {
    vi.useFakeTimers();
    const mockApi = {
      resetScene: vi.fn(),
      updateScene: vi.fn(),
      history: { clear: vi.fn() },
    } as unknown as ExcalidrawImperativeAPI;

    scheduleScenePersist(
      [{ id: 'stale-el', isDeleted: false } as never],
      { viewBackgroundColor: '#ffffff' },
      {},
      { delayMs: 250, storage: localStorage },
    );

    vi.advanceTimersByTime(100);
    await runInstantResetWithApi(mockApi, loadPrefs(localStorage), { storage: localStorage });

    vi.advanceTimersByTime(300);
    expect(JSON.parse(localStorage.getItem(LS_ELEMENTS_KEY) || '[]')).toEqual([]);
  });

  it('auto-heals broken v1 IndexedDB without files-store and preserves images across reload when autoResetOnOpen is OFF', async () => {
    const fakeIdb = new IDBFactory();

    await new Promise<void>((resolve, reject) => {
      const req = fakeIdb.open(FILES_DB_NAME, 1);
      req.onsuccess = () => {
        req.result.close();
        resolve();
      };
      req.onerror = () => reject(req.error);
    });

    expect(await clearIndexedDbFiles(fakeIdb)).toBe(true);

    const prefs = loadPrefs(localStorage);
    prefs.quickOpts.autoResetOnOpen = false;
    savePrefs(prefs, localStorage);

    const imgElement = { id: 'img-1', type: 'image', fileId: 'file-abc', isDeleted: false } as never;
    const imgFile = {
      id: 'file-abc',
      dataURL: 'data:image/png;base64,iVBORw0KGgo=',
      mimeType: 'image/png',
      created: Date.now(),
    } as never;

    scheduleScenePersist([imgElement], { viewBackgroundColor: '#ffffff' }, { 'file-abc': imgFile }, {
      delayMs: 250,
      storage: localStorage,
      idb: fakeIdb,
    });
    flushPendingScenePersist();
    expect(await saveFilesToIndexedDb({ 'file-abc': imgFile }, fakeIdb)).toBe(true);

    const boot = bootstrapCleanCanvas({ storage: localStorage, hash: '', idb: fakeIdb });
    expect(boot.autoReset).toBe(false);

    const initial = await loadInitialSceneData(localStorage, fakeIdb);
    expect(initial.elements?.length).toBe(1);
    expect(initial.files?.['file-abc']).toBeTruthy();
    expect(initial.files?.['file-abc']?.dataURL).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(initial.appState?.preferredSelectionTool).toEqual({ type: 'selection', initialized: true });
    expect('preferredSelectionTool' in JSON.parse(localStorage.getItem(LS_STATE_KEY) || '{}')).toBe(false);
  });

  it('resolves cleanly without hanging when an IndexedDB transaction aborts', async () => {
    const close = vi.fn();
    const fakeTx = {
      oncomplete: null as (() => void) | null,
      onerror: null as (() => void) | null,
      onabort: null as (() => void) | null,
      objectStore: () => ({
        clear: () => {
          queueMicrotask(() => fakeTx.onabort?.());
        },
        put: () => {
          queueMicrotask(() => fakeTx.onabort?.());
        },
        getAll: () => {
          queueMicrotask(() => fakeTx.onabort?.());
          return { onsuccess: null, onerror: null };
        },
      }),
    };
    const fakeDb = {
      objectStoreNames: { contains: (name: string) => name === FILES_STORE_NAME },
      transaction: () => fakeTx,
      close,
    };
    const fakeIdb = {
      open: () => {
        const req = {
          result: fakeDb,
          onupgradeneeded: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => req.onsuccess?.());
        return req;
      },
    } as unknown as IDBFactory;

    expect(FILES_DB_VERSION).toBe(2);
    await expect(clearIndexedDbFiles(fakeIdb)).resolves.toBe(false);
    await expect(loadFilesFromIndexedDb(fakeIdb)).resolves.toEqual({});
    await expect(
      saveFilesToIndexedDb({ f1: { id: 'f1', dataURL: 'data:', mimeType: 'image/png', created: 1 } as never }, fakeIdb),
    ).resolves.toBe(false);
    expect(close).toHaveBeenCalledTimes(3);
  });

  it('keeps default themeMode as light and resolves light, dark, and system themes', () => {
    expect(loadPrefs(localStorage).themeMode).toBe('light');
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');

    const origMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn().mockReturnValue({ matches: true }),
      configurable: true,
      writable: true,
    });
    try {
      expect(resolveTheme('system')).toBe('dark');
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        value: origMatchMedia,
        configurable: true,
        writable: true,
      });
    }
  });

  it('defaults saveResetBackup to true, persists false, and backs up elements + referenced images on bootstrapCleanCanvas', async () => {
    const fakeIdb = new IDBFactory();
    const prefs = loadPrefs(localStorage);
    expect(prefs.quickOpts.saveResetBackup).toBe(true);

    const imgEl = { id: 'img-1', type: 'image', fileId: 'file-used', isDeleted: false };
    const missingImgEl = { id: 'img-2', type: 'image', fileId: 'file-missing', isDeleted: false };
    const rectEl = { id: 'rect-1', type: 'rectangle', isDeleted: false };
    const deletedEl = { id: 'del-1', type: 'ellipse', isDeleted: true };

    const usedFile = {
      id: 'file-used',
      dataURL: 'data:image/png;base64,used=',
      mimeType: 'image/png',
      created: 100,
    } as never;
    const orphanFile = {
      id: 'file-orphan',
      dataURL: 'data:image/png;base64,orphan=',
      mimeType: 'image/png',
      created: 100,
    } as never;

    await saveFilesToIndexedDb({ 'file-used': usedFile, 'file-orphan': orphanFile }, fakeIdb);
    localStorage.setItem(LS_ELEMENTS_KEY, JSON.stringify([imgEl, missingImgEl, rectEl, deletedEl]));
    localStorage.setItem(
      LS_STATE_KEY,
      JSON.stringify({ viewBackgroundColor: '#fffce8', gridModeEnabled: true, name: 'draft' }),
    );

    const boot = bootstrapCleanCanvas({ storage: localStorage, hash: '', idb: fakeIdb });
    expect(boot.autoReset).toBe(true);
    await awaitPendingBackupTasks();

    // files-db was cleared after backup read, and backup contains only non-deleted elements & referenced existing files
    expect(await loadFilesFromIndexedDb(fakeIdb)).toEqual({});
    const meta = await loadCanvasBackupMeta(fakeIdb);
    expect(meta).toMatchObject({ elementCount: 3 });
    const latest = await loadCanvasBackup(fakeIdb);
    expect(latest?.elements.map((e) => e.id)).toEqual(['img-1', 'img-2', 'rect-1']);
    expect(Object.keys(latest?.files || {})).toEqual(['file-used']);
    expect(latest?.appState).toMatchObject({
      viewBackgroundColor: '#fffce8',
      gridModeEnabled: true,
      name: 'draft',
    });

    // Empty-canvas reload does NOT overwrite existing backup
    localStorage.setItem(LS_ELEMENTS_KEY, '[]');
    bootstrapCleanCanvas({ storage: localStorage, hash: '', idb: fakeIdb });
    await awaitPendingBackupTasks();
    expect((await loadCanvasBackupMeta(fakeIdb))?.elementCount).toBe(3);

    // saveResetBackup: false skips backup and preserves previous state unless cleared
    prefs.quickOpts.saveResetBackup = false;
    savePrefs(prefs, localStorage);
    expect(loadPrefs(localStorage).quickOpts.saveResetBackup).toBe(false);
    localStorage.setItem(LS_ELEMENTS_KEY, JSON.stringify([{ id: 'r-new', type: 'rectangle', isDeleted: false }]));
    bootstrapCleanCanvas({ storage: localStorage, hash: '', idb: fakeIdb });
    await awaitPendingBackupTasks();
    expect((await loadCanvasBackupMeta(fakeIdb))?.elementCount).toBe(3);
  });

  it('handles canvasBackupDb meta/latest atomicity, corrupt self-healing, abort close, and persistSceneImmediately', async () => {
    const fakeIdb = new IDBFactory();
    const snapshot = buildCanvasBackupSnapshot({
      elements: [{ id: 'r1', type: 'rectangle', isDeleted: false } as never],
      appState: { viewBackgroundColor: '#f5faff', scrollX: 12, scrollY: 24, zoom: { value: 1.5 } },
      files: {},
      savedAt: 1700000000000,
    });
    expect(await saveCanvasBackup(snapshot, fakeIdb)).toBe(true);
    expect(await loadCanvasBackupMeta(fakeIdb)).toEqual({ savedAt: 1700000000000, elementCount: 1 });
    expect((await loadCanvasBackup(fakeIdb))?.appState.viewport).toEqual({
      scrollX: 12,
      scrollY: 24,
      zoomValue: 1.5,
    });

    // Corrupt 'latest' triggers self-heal clearing both keys
    await new Promise<void>((resolve, reject) => {
      const req = fakeIdb.open('sakutto-canvas-backup-db', 1);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(BACKUP_STORE_NAME, 'readwrite');
        tx.objectStore(BACKUP_STORE_NAME).put({ version: 999 }, 'latest');
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
    });
    expect(await loadCanvasBackup(fakeIdb)).toBeNull();
    expect(await loadCanvasBackupMeta(fakeIdb)).toBeNull();

    // persistSceneImmediately cancels pending debounce and marks persisted file IDs
    vi.useFakeTimers();
    const imgEl = { id: 'img-now', type: 'image', fileId: 'file-now', isDeleted: false } as never;
    const imgFile = {
      id: 'file-now',
      dataURL: 'data:image/png;base64,now=',
      mimeType: 'image/png',
      created: 1,
    } as never;
    scheduleScenePersist(
      [{ id: 'stale', type: 'rectangle', isDeleted: false } as never],
      { viewBackgroundColor: '#ffffff' },
      {},
      { delayMs: 250, storage: localStorage, idb: fakeIdb },
    );
    markPersistedFileIds(fakeIdb, ['file-now']);
    persistSceneImmediately([imgEl], { viewBackgroundColor: '#f8f9fa' }, { 'file-now': imgFile }, localStorage, fakeIdb);
    vi.advanceTimersByTime(300);
    vi.useRealTimers();
    expect(JSON.parse(localStorage.getItem(LS_ELEMENTS_KEY) || '[]').map((e: { id: string }) => e.id)).toEqual([
      'img-now',
    ]);
    // Because file-now was already marked persisted, persistSceneImmediately did not re-write it into fakeIdb
    expect(await loadFilesFromIndexedDb(fakeIdb)).toEqual({});

    // Abort handling closes DB cleanly on every exit path
    const close = vi.fn();
    const abortTx = {
      oncomplete: null as (() => void) | null,
      onerror: null as (() => void) | null,
      onabort: null as (() => void) | null,
      objectStore: () => ({
        put: () => queueMicrotask(() => abortTx.onabort?.()),
        get: () => {
          queueMicrotask(() => abortTx.onabort?.());
          return { onsuccess: null, onerror: null };
        },
        delete: () => queueMicrotask(() => abortTx.onabort?.()),
      }),
    };
    const abortIdb = {
      open: () => {
        const req = {
          result: {
            objectStoreNames: { contains: (n: string) => n === BACKUP_STORE_NAME },
            transaction: () => abortTx,
            close,
          },
          onupgradeneeded: null,
          onsuccess: null as (() => void) | null,
          onerror: null,
        };
        queueMicrotask(() => req.onsuccess?.());
        return req;
      },
    } as unknown as IDBFactory;

    expect(await saveCanvasBackup(snapshot, abortIdb)).toBe(false);
    expect(await loadCanvasBackupMeta(abortIdb)).toBeNull();
    expect(await clearCanvasBackup(abortIdb)).toBe(false);
    expect(close).toHaveBeenCalledTimes(3);
  });
});

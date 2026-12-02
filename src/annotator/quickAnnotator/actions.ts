// Shared quick-annotator user actions (export, reset, pen color, canvas background).
import type { CanvasBackupMetadata } from '../../types/annotator';
import { getMessages } from '../../i18n/messages';
import { awaitPendingBackupTasks, clearCanvasBackup } from '../../services/canvasBackupDb';
import {
  DEFAULT_PEN_COLOR,
  patchSavedAppState,
  readSavedAppState,
  resolvePreferJpFont,
  savePrefs,
} from '../../services/storageBridge';
import { normalizeHexColor, silently } from '../../utils/common';
import {
  applyCanvasBackgroundWithApi,
  applyPenColorWithApi,
  restoreCanvasBackupWithApi,
  runDirectDiskSaveWithApi,
  runInstantExportWithApi,
  runInstantResetWithApi,
} from '../apiActions';
import {
  closeFloatingPopovers,
  notifyRuntimeChange,
  runtime,
  scheduleSync,
  setResetBackupMeta,
  showToast,
} from './runtime';

export async function withBusyLock<T>(
  triggerBtn: HTMLButtonElement | null | undefined,
  fn: () => Promise<T>,
  busyFallback: T,
): Promise<T> {
  if (runtime.isBusy) return busyFallback;
  runtime.isBusy = true;
  if (triggerBtn) triggerBtn.disabled = true;

  try {
    closeFloatingPopovers(null);
    return await fn();
  } finally {
    runtime.isBusy = false;
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

export async function runInstantExport(
  mode: 'copy' | 'save',
  triggerBtn?: HTMLButtonElement | null,
  options?: { showSaveDialog?: boolean },
) {
  return withBusyLock(
    triggerBtn,
    () =>
      runInstantExportWithApi(runtime.api, mode, runtime.prefs.exportOpts, {
        lang: runtime.prefs.lang,
        preferJpFont: resolvePreferJpFont(runtime.prefs),
        showToast,
        showSaveDialog: options?.showSaveDialog ?? runtime.prefs.quickSaveMode === 'dialog',
      }),
    { ok: false, reason: 'busy' } as const,
  );
}

export async function runDirectDiskSave(triggerBtn?: HTMLButtonElement | null) {
  return withBusyLock(
    triggerBtn,
    () =>
      runDirectDiskSaveWithApi(runtime.api, {
        lang: runtime.prefs.lang,
        showToast,
      }),
    false,
  );
}

export async function runInstantReset(triggerBtn?: HTMLButtonElement | null) {
  return withBusyLock(
    triggerBtn,
    async () => {
      const res = await runInstantResetWithApi(runtime.api, runtime.prefs, {
        showToast,
      });
      if (res.ok) {
        setResetBackupMeta(res.backupMeta ?? null);
      }
      return res;
    },
    { ok: false, reason: 'busy' } as const,
  );
}

export async function runRestorePreviousCanvas(triggerBtn?: HTMLButtonElement | null) {
  return withBusyLock<{
    ok: boolean;
    reason?: 'api-not-ready' | 'no-backup' | 'busy';
    swapped: boolean;
    backupMetaAfter: CanvasBackupMetadata | null;
  }>(
    triggerBtn,
    async () => {
      const res = await restoreCanvasBackupWithApi(runtime.api, runtime.prefs, {
        showToast,
      });
      setResetBackupMeta(res.backupMetaAfter);
      scheduleSync();
      return res;
    },
    { ok: false, reason: 'busy', swapped: false, backupMetaAfter: runtime.resetBackupMeta },
  );
}

export async function clearResetBackupAfterOptOut(): Promise<void> {
  setResetBackupMeta(null);
  await awaitPendingBackupTasks();
  if (!runtime.prefs.quickOpts.saveResetBackup) {
    await clearCanvasBackup();
  }
}

export async function runDeletePreviousCanvasBackup(
  triggerBtn?: HTMLButtonElement | null,
): Promise<boolean> {
  return withBusyLock(
    triggerBtn,
    async () => {
      setResetBackupMeta(null);
      await awaitPendingBackupTasks();
      const cleared = await clearCanvasBackup();
      if (cleared) {
        showToast(getMessages(runtime.prefs.lang).toastBackupDeleted);
      }
      return cleared;
    },
    false,
  );
}

export function getCurrentCanvasBg(
  storage: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null,
): string {
  if (runtime.api) {
    const apiBg = silently(() => runtime.api?.getAppState()?.viewBackgroundColor?.trim());
    if (apiBg) return apiBg.toLowerCase();
  }
  if (runtime.lastCanvasBg) return runtime.lastCanvasBg.toLowerCase();
  const st = readSavedAppState(storage);
  if (typeof st.viewBackgroundColor === 'string' && st.viewBackgroundColor) {
    return st.viewBackgroundColor.toLowerCase();
  }
  return '#ffffff';
}

export async function applyCanvasBackground(hex: string): Promise<boolean> {
  return withBusyLock(
    null,
    async () => {
      const normalized = normalizeHexColor(hex, '#ffffff');
      runtime.lastCanvasBg = normalized;

      if (runtime.api) {
        const res = applyCanvasBackgroundWithApi(runtime.api, normalized, {
          lang: runtime.prefs.lang,
          showToast,
        });
        notifyRuntimeChange();
        return res.ok;
      }

      patchSavedAppState({ viewBackgroundColor: normalized });
      notifyRuntimeChange();
      showToast(getMessages(runtime.prefs.lang).toastBgChanged);
      return true;
    },
    false,
  );
}

export function getCurrentPenColor(): string {
  return normalizeHexColor(runtime.prefs.quickOpts.defaultPenColor, DEFAULT_PEN_COLOR);
}

export async function applyPenColor(hex: string): Promise<boolean> {
  return withBusyLock(
    null,
    async () => {
      const normalized = normalizeHexColor(hex, DEFAULT_PEN_COLOR);
      runtime.prefs.quickOpts.defaultPenColor = normalized;
      savePrefs(runtime.prefs);

      if (runtime.api) {
        const res = applyPenColorWithApi(runtime.api, normalized, {
          lang: runtime.prefs.lang,
          showToast,
        });
        notifyRuntimeChange();
        return res.ok;
      }

      patchSavedAppState({ currentItemStrokeColor: normalized });
      notifyRuntimeChange();
      showToast(getMessages(runtime.prefs.lang).toastPenColorChanged);
      return true;
    },
    false,
  );
}

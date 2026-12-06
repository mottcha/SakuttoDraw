// Shared runtime state (Excalidraw API / prefs), language switching, toast, and native tool helpers.
import { FONT_FAMILY } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { AppLang, CanvasBackupMetadata, FontProfile, Prefs } from '../../types/annotator';
import { EXCALIDRAW_SELECTORS, TESTID_TO_TOOL_TYPE } from '../../excalidraw/domContract';
import { getMessages } from '../../i18n/messages';
import { awaitPendingBackupTasks, loadCanvasBackupMeta } from '../../services/canvasBackupDb';
import { createDefaultPrefs, resolveFontProfile, savePrefs } from '../../services/storageBridge';
import { silently } from '../../utils/common';
import { applySakuttoFontOverrides, refreshSceneTextFonts } from '../jpGlyphOverride';
import { reapplyPeleSvgFontsInScene } from '../peleSvgFontInliner';
import { REDACT_TOOL_CUSTOM_TYPE } from './constants';
import { el, svgIcon } from './dom';

export const runtime: {
  api: ExcalidrawImperativeAPI | null;
  prefs: Prefs;
  lastShapeOther: 'arrow' | 'line' | 'diamond' | 'redact';
  lastMobileShapeOther: 'ellipse' | 'arrow' | 'line' | 'diamond' | 'redact';
  isBusy: boolean;
  drawAssistAccOpen: boolean;
  expAccOpen: boolean;
  expAdvAccOpen: boolean;
  lastCanvasBg: string | null;
  onLangChange: ((lang: AppLang) => void) | null;
  resetBackupMeta: CanvasBackupMetadata | null;
  onResetBackupMetaChange: ((meta: CanvasBackupMetadata | null) => void) | null;
} = {
  api: null,
  prefs: createDefaultPrefs(),
  lastShapeOther: 'arrow',
  lastMobileShapeOther: 'ellipse',
  isBusy: false,
  drawAssistAccOpen: false,
  expAccOpen: false,
  expAdvAccOpen: false,
  lastCanvasBg: null,
  onLangChange: null,
  resetBackupMeta: null,
  onResetBackupMetaChange: null,
};

let syncScheduled = false;
let syncRafId: number | null = null;
let syncTimerId: ReturnType<typeof setTimeout> | null = null;
// Registered by index.ts so feature modules can request re-sync without importing index.ts (no cycles).
let syncHandler: (() => void) | null = null;
const runtimeChangeListeners = new Set<() => void>();

export function subscribeRuntimeChange(listener: () => void): () => void {
  runtimeChangeListeners.add(listener);
  return () => {
    runtimeChangeListeners.delete(listener);
  };
}

export function notifyRuntimeChange(): void {
  for (const listener of runtimeChangeListeners) {
    silently(listener);
  }
}

export function setSyncHandler(handler: (() => void) | null): void {
  syncHandler = handler;
}

export function cancelScheduledSync(): void {
  syncScheduled = false;
  if (syncRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(syncRafId);
    syncRafId = null;
  }
  if (syncTimerId !== null) {
    clearTimeout(syncTimerId);
    syncTimerId = null;
  }
}

export function scheduleSync(): void {
  if (syncScheduled) return;
  syncScheduled = true;
  const run = () => {
    syncScheduled = false;
    syncRafId = null;
    syncTimerId = null;
    syncHandler?.();
  };
  if (document.hidden || typeof requestAnimationFrame !== 'function') {
    syncTimerId = setTimeout(run, 0);
  } else {
    syncRafId = requestAnimationFrame(run);
  }
}

let toastNode: HTMLElement | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function clearToastState(): void {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = undefined;
  }
  toastNode?.remove();
  toastNode = null;
}

export function attachExcalidrawAPI(api: ExcalidrawImperativeAPI | null): void {
  runtime.api = api;
}

export function setLangChangeListener(cb: ((lang: AppLang) => void) | null): void {
  runtime.onLangChange = cb;
}

export function setResetBackupMetaListener(
  cb: ((meta: CanvasBackupMetadata | null) => void) | null,
): void {
  runtime.onResetBackupMetaChange = cb;
}

export function setResetBackupMeta(meta: CanvasBackupMetadata | null): void {
  runtime.resetBackupMeta = meta;
  runtime.onResetBackupMetaChange?.(meta);
  notifyRuntimeChange();
}

export async function refreshResetBackupAvailability(
  idb?: IDBFactory | null,
): Promise<CanvasBackupMetadata | null> {
  await awaitPendingBackupTasks();
  const meta = await loadCanvasBackupMeta(idb);
  setResetBackupMeta(meta);
  return meta;
}

export function applyLanguage(nextLang: AppLang): void {
  runtime.prefs.lang = nextLang;
  savePrefs(runtime.prefs);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = nextLang;
  }
  const nextProfile = resolveFontProfile(runtime.prefs);
  applySakuttoFontOverrides({
    fontProfile: nextProfile,
    codeLigatures: runtime.prefs.codeLigatures,
  });
  void refreshSceneTextFonts(runtime.api);
  reapplyPeleSvgFontsInScene(runtime.api, nextProfile);
  runtime.onLangChange?.(nextLang);
  notifyRuntimeChange();
  scheduleSync();
}

export function applyFontProfile(profile: FontProfile): void {
  runtime.prefs.preferredFontProfile = profile;
  runtime.prefs.preferJpFont = profile === 'ja';
  savePrefs(runtime.prefs);
  applySakuttoFontOverrides({
    fontProfile: profile,
    codeLigatures: runtime.prefs.codeLigatures,
  });
  void refreshSceneTextFonts(runtime.api);
  reapplyPeleSvgFontsInScene(runtime.api, profile);
  notifyRuntimeChange();
}

export function applyPreferJpFont(enabled: boolean): void {
  applyFontProfile(enabled ? 'ja' : 'default');
}

export function applyCodeLigatures(enabled: boolean): void {
  runtime.prefs.codeLigatures = enabled;
  savePrefs(runtime.prefs);
  applySakuttoFontOverrides({
    fontProfile: resolveFontProfile(runtime.prefs),
    codeLigatures: enabled,
  });
  void refreshSceneTextFonts(runtime.api, { targetFamilyIds: [FONT_FAMILY.Cascadia] });
  notifyRuntimeChange();
}

export type ToastVariant = 'default' | 'warning';

export interface ToastOptions {
  variant?: ToastVariant;
  durationMs?: number;
}

const DEFAULT_TOAST_DURATION_MS = 1800;
const WARNING_TOAST_DURATION_MS = 5500;

export function showToast(message: string, options?: ToastOptions): void {
  if (typeof document === 'undefined' || !document.body) return;
  const host = document.querySelector(EXCALIDRAW_SELECTORS.root) || document.body;
  if (!toastNode?.isConnected || toastNode.parentElement !== host) {
    toastNode?.remove();
    toastNode = el('div', { class: 'exq-toast', role: 'status', 'aria-live': 'polite' });
    host.append(toastNode);
  }

  const isWarning = options?.variant === 'warning';
  const durationMs =
    options?.durationMs ?? (isWarning ? WARNING_TOAST_DURATION_MS : DEFAULT_TOAST_DURATION_MS);

  toastNode.setAttribute('role', isWarning ? 'alert' : 'status');
  toastNode.setAttribute('aria-live', isWarning ? 'assertive' : 'polite');
  toastNode.classList.toggle('exq-toast--warning', isWarning);

  if (isWarning) {
    const closeLabel = getMessages(runtime.prefs.lang).closeLabel;
    const iconWrap = el(
      'span',
      { class: 'exq-toast-icon', 'aria-hidden': 'true' },
      svgIcon('alertTriangle', 15, '0 0 24 24', 2),
    );
    const textNode = el('span', { class: 'exq-toast-text' }, message);
    const closeBtn = el(
      'button',
      {
        type: 'button',
        class: 'exq-toast-close',
        'aria-label': closeLabel,
        title: closeLabel,
      },
      svgIcon('close', 13, '0 0 24 24', 2.2),
    );
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = undefined;
      }
      toastNode?.classList.remove('exq-toast-show');
    });
    toastNode.replaceChildren(iconWrap, textNode, closeBtn);
  } else {
    toastNode.replaceChildren(message);
  }

  toastNode.classList.add('exq-toast-show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastTimer = undefined;
    toastNode?.classList.remove('exq-toast-show');
  }, durationMs);
}

export function sendEscape(target: EventTarget = document): void {
  silently(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }),
    );
  });
}

export function isRedactToolActive(): boolean {
  const activeTool = silently(() => runtime.api?.getAppState()?.activeTool);
  return activeTool?.type === 'custom' && activeTool?.customType === REDACT_TOOL_CUSTOM_TYPE;
}

export function hasSelectedElements(): boolean {
  if (!runtime.api) return false;
  const st = silently(() => runtime.api?.getAppState());
  if (!st || st.viewModeEnabled) return false;
  const sel = st.selectedElementIds;
  return Boolean(sel && Object.values(sel).some(Boolean));
}

export function activateRedactTool(): boolean {
  if (!runtime.api) return false;
  runtime.api.setActiveTool({ type: 'custom', customType: REDACT_TOOL_CUSTOM_TYPE });
  scheduleSync();
  return true;
}

export function getActiveNativeToolId(): 'arrow' | 'line' | 'diamond' | 'redact' | null {
  if (!runtime.api) return null;
  if (isRedactToolActive()) return 'redact';
  const activeType = silently(() => runtime.api?.getAppState()?.activeTool?.type);
  if (activeType === 'arrow' || activeType === 'line' || activeType === 'diamond') {
    return activeType;
  }
  return null;
}

export function clickNativeTool(testId: string): boolean {
  if (!runtime.api) return false;
  const toolType = TESTID_TO_TOOL_TYPE[testId];
  if (!toolType) return false;
  runtime.api.setActiveTool({ type: toolType as never });
  return true;
}

/* ================= Text Tool Auto-Resize Guard Helpers ================= */
export function isTextToolActive(): boolean {
  if (!runtime.api) return false;
  return silently(() => runtime.api?.getAppState()?.activeTool?.type) === 'text';
}

export function focusActiveTextWysiwyg(): boolean {
  const editable = document.querySelector<HTMLTextAreaElement>(EXCALIDRAW_SELECTORS.wysiwygTextarea);
  if (!editable) return false;
  if (document.activeElement !== editable) {
    silently(() => editable.focus({ preventScroll: true }));
  }
  return true;
}

export function closeFloatingPopovers(exceptNode: Node | null): void {
  document.querySelectorAll('.exq-shape-group.exq-open').forEach((wrap) => {
    if (exceptNode && wrap.contains(exceptNode)) return;
    wrap.classList.remove('exq-open');
    wrap.querySelector('.exq-shape-trigger')?.setAttribute('aria-expanded', 'false');
  });
}

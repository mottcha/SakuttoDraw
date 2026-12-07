import { CaptureUpdateAction } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { attachExcalidrawAPI } from '../annotator/quickAnnotator/runtime';
import { installTouchContextMenuSelectionGuard } from '../annotator/quickAnnotator/touchContextMenuGuard';
import { resetDomAndRuntime } from './testHelpers';

function createTouchPointerEvent(
  type: 'pointerdown' | 'pointerup' | 'pointercancel',
  opts: { pointerId?: number; isPrimary?: boolean; button?: number; pointerType?: string } = {},
): Event {
  const evt = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: opts.button ?? 0,
  });
  Object.defineProperty(evt, 'pointerId', { value: opts.pointerId ?? 1 });
  Object.defineProperty(evt, 'pointerType', { value: opts.pointerType ?? 'touch' });
  Object.defineProperty(evt, 'isPrimary', { value: opts.isPrimary ?? true });
  return evt;
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('installTouchContextMenuSelectionGuard (upstream Excalidraw touch long-press workaround)', () => {
  beforeEach(() => {
    resetDomAndRuntime();
  });

  it('restores multi-selection on pointerup after touch long-press opens context menu', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { img1: true, arrow1: true, text1: true },
      selectedGroupIds: { g1: true },
      editingGroupId: null,
    };

    const updateScene = vi.fn(({ appState: patch }: { appState?: Record<string, unknown> }) => {
      if (patch) appState = { ...appState, ...patch };
    });

    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    // Simulate Excalidraw's handleCanvasPointerDown registering its window pointerup handler
    // which overwrites multi-selection with only the long-pressed element.
    const onCanvasPointerDown = () => {
      const excalidrawOnPointerUp = () => {
        window.removeEventListener('pointerup', excalidrawOnPointerUp);
        appState = {
          ...appState,
          selectedElementIds: { text1: true },
          selectedGroupIds: {},
        };
      };
      window.addEventListener('pointerup', excalidrawOnPointerUp);
    };
    canvas.addEventListener('pointerdown', onCanvasPointerDown);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 10 }));
      await flushMicrotasks();

      // Simulate TOUCH_CTX_MENU_TIMEOUT firing while finger is still down
      appState = { ...appState, contextMenu: { left: 100, top: 120 } };

      // User lifts finger -> Excalidraw overwrites selection, then guard restores it
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 10 }));

      expect(updateScene).toHaveBeenCalledTimes(1);
      expect(updateScene).toHaveBeenCalledWith({
        appState: {
          selectedElementIds: { img1: true, arrow1: true, text1: true },
          selectedGroupIds: { g1: true },
          editingGroupId: null,
          selectedLinearElement: null,
        },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      expect(appState.selectedElementIds).toEqual({ img1: true, arrow1: true, text1: true });
    } finally {
      cleanup();
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    }
  });

  it('restores multi-selection when pointerup clears selection (empty space inside common bounding box)', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn(({ appState: patch }: { appState?: Record<string, unknown> }) => {
      if (patch) appState = { ...appState, ...patch };
    });
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    const onCanvasPointerDown = () => {
      const excalidrawOnPointerUp = () => {
        window.removeEventListener('pointerup', excalidrawOnPointerUp);
        appState = { ...appState, selectedElementIds: {} };
      };
      window.addEventListener('pointerup', excalidrawOnPointerUp);
    };
    canvas.addEventListener('pointerdown', onCanvasPointerDown);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 11 }));
      await flushMicrotasks();

      appState = { ...appState, contextMenu: { left: 50, top: 60 } };
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 11 }));

      expect(updateScene).toHaveBeenCalledTimes(1);
      expect(appState.selectedElementIds).toEqual({ a: true, b: true });
    } finally {
      cleanup();
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    }
  });

  it('restores multi-selection when pointercancel replays Excalidraw pointerup cleanup', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn(({ appState: patch }: { appState?: Record<string, unknown> }) => {
      if (patch) appState = { ...appState, ...patch };
    });
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    const onCanvasPointerCancel = () => {
      appState = { ...appState, selectedElementIds: { a: true } };
    };
    canvas.addEventListener('pointercancel', onCanvasPointerCancel);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 12 }));
      await flushMicrotasks();

      appState = { ...appState, contextMenu: { left: 80, top: 90 } };
      canvas.dispatchEvent(createTouchPointerEvent('pointercancel', { pointerId: 12 }));

      expect(updateScene).toHaveBeenCalledTimes(1);
      expect(appState.selectedElementIds).toEqual({ a: true, b: true });
    } finally {
      cleanup();
      canvas.removeEventListener('pointercancel', onCanvasPointerCancel);
    }
  });

  it('does not interfere with normal short taps (contextMenu stays null)', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn();
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 20 }));
      await flushMicrotasks();

      // Short tap narrows selection without opening context menu
      appState = { ...appState, selectedElementIds: { a: true } };
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 20 }));

      expect(updateScene).not.toHaveBeenCalled();
      expect(appState.selectedElementIds).toEqual({ a: true });
    } finally {
      cleanup();
    }
  });

  it('does not restore old multi-selection when long-pressing an unselected element', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn();
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    // Excalidraw switches selection to unselected element C during handleSelectionOnPointerDown
    const onCanvasPointerDown = () => {
      appState = { ...appState, selectedElementIds: { c: true } };
    };
    canvas.addEventListener('pointerdown', onCanvasPointerDown);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 21 }));
      await flushMicrotasks();

      appState = { ...appState, contextMenu: { left: 200, top: 200 } };
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 21 }));

      expect(updateScene).not.toHaveBeenCalled();
      expect(appState.selectedElementIds).toEqual({ c: true });
    } finally {
      cleanup();
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    }
  });

  it('does not overwrite selection when openContextMenu intentionally selects a locked element outside snapshot', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn();
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 22 }));
      await flushMicrotasks();

      // openContextMenu selects a locked element L that was not in { a, b }
      appState = {
        ...appState,
        contextMenu: { left: 100, top: 100 },
        selectedElementIds: { lockedL: true },
      };
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 22 }));

      expect(updateScene).not.toHaveBeenCalled();
      expect(appState.selectedElementIds).toEqual({ lockedL: true });
    } finally {
      cleanup();
    }
  });

  it('ignores taps that dismiss an already-open context menu, multi-touch interruptions, and window blur', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: { left: 10, top: 10 },
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn();
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    const cleanup = installTouchContextMenuSelectionGuard();
    try {
      // 1. Already-open context menu on pointerdown -> must not arm
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 30 }));
      await flushMicrotasks();
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 30 }));
      expect(updateScene).not.toHaveBeenCalled();

      // 2. Second finger interrupts first touch -> must disarm
      appState = { ...appState, contextMenu: null };
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 31, isPrimary: true }));
      await flushMicrotasks();
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 32, isPrimary: false }));
      appState = { ...appState, contextMenu: { left: 10, top: 10 }, selectedElementIds: { a: true } };
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 31, isPrimary: true }));
      expect(updateScene).not.toHaveBeenCalled();

      // 3. Window blur clears pending state
      appState = {
        ...appState,
        contextMenu: null,
        selectedElementIds: { a: true, b: true },
      };
      canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 33 }));
      await flushMicrotasks();
      window.dispatchEvent(new Event('blur'));
      appState = { ...appState, contextMenu: { left: 10, top: 10 }, selectedElementIds: { a: true } };
      canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 33 }));
      expect(updateScene).not.toHaveBeenCalled();
    } finally {
      cleanup();
    }
  });

  it('ignores non-touch pointers and detaches listeners on cleanup', async () => {
    let appState: Record<string, unknown> = {
      activeTool: { type: 'selection' },
      viewModeEnabled: false,
      editingTextElement: null,
      croppingElementId: null,
      selectedLinearElement: null,
      contextMenu: null,
      selectedElementIds: { a: true, b: true },
      selectedGroupIds: {},
      editingGroupId: null,
    };
    const updateScene = vi.fn();
    attachExcalidrawAPI({
      getAppState: () => appState,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI);

    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    document.body.append(canvas);

    const cleanup = installTouchContextMenuSelectionGuard();
    // Mouse pointer should be ignored
    canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 40, pointerType: 'mouse' }));
    await flushMicrotasks();
    appState = { ...appState, contextMenu: { left: 10, top: 10 }, selectedElementIds: { a: true } };
    canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 40, pointerType: 'mouse' }));
    expect(updateScene).not.toHaveBeenCalled();

    // After cleanup, touch long-press is no longer intercepted
    cleanup();
    appState = { ...appState, contextMenu: null, selectedElementIds: { a: true, b: true } };
    canvas.dispatchEvent(createTouchPointerEvent('pointerdown', { pointerId: 41 }));
    await flushMicrotasks();
    appState = { ...appState, contextMenu: { left: 10, top: 10 }, selectedElementIds: { a: true } };
    canvas.dispatchEvent(createTouchPointerEvent('pointerup', { pointerId: 41 }));
    expect(updateScene).not.toHaveBeenCalled();
  });
});

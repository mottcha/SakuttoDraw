/**
 * Upstream workaround for `@excalidraw/excalidraw@0.18.0-dabd83c`:
 *
 * On touch devices (iOS / Android), long-pressing a selected element inside a
 * multi-selection triggers `openContextMenu()` via `TOUCH_CTX_MENU_TIMEOUT`
 * while the finger is still down, without cancelling the in-flight `pointerdown`
 * gesture. When the finger lifts (`pointerup` or `pointercancel`), Excalidraw's
 * `selectionTool.handleSelectionOnPointerUp()` does not check `appState.contextMenu`
 * and treats the release as a tap, overwriting the multi-selection with only the
 * touched element (or clearing selection on empty space inside the common bounds).
 *
 * Detach / Removal Checklist (once fixed upstream):
 * 1. Delete this file (`src/annotator/quickAnnotator/touchContextMenuGuard.ts`).
 * 2. Delete its dedicated test (`src/__tests__/touchContextMenuGuard.test.ts`).
 * 3. Remove the import, `installTouchContextMenuSelectionGuard()` call, and cleanup
 *    in `src/annotator/quickAnnotator/index.ts`.
 */
import { CaptureUpdateAction } from '@excalidraw/excalidraw';
import type { AppState } from '@excalidraw/excalidraw/types';
import { EXCALIDRAW_SELECTORS } from '../../excalidraw/domContract';
import { silently } from '../../utils/common';
import { runtime } from './runtime';

interface MultiSelectionSnapshot {
  selectedElementIds: Record<string, true>;
  selectedGroupIds: Record<string, boolean>;
  editingGroupId: AppState['editingGroupId'];
  selectedLinearElement: AppState['selectedLinearElement'];
}

function getSelectedElementIds(selectedElementIds: AppState['selectedElementIds'] | undefined): string[] {
  if (!selectedElementIds) return [];
  const ids: string[] = [];
  for (const [id, selected] of Object.entries(selectedElementIds)) {
    if (selected) ids.push(id);
  }
  return ids;
}

function isSelectionModeEligible(appState: AppState | undefined | null): appState is AppState {
  if (!appState) return false;
  return (
    appState.activeTool?.type === 'selection' &&
    !appState.viewModeEnabled &&
    !appState.editingTextElement &&
    !appState.croppingElementId &&
    !appState.selectedLinearElement?.isEditing
  );
}

function captureMultiSelectionSnapshot(appState: AppState): MultiSelectionSnapshot | null {
  const selectedIds = getSelectedElementIds(appState.selectedElementIds);
  if (selectedIds.length < 2) return null;

  const selectedElementIds: Record<string, true> = {};
  for (const id of selectedIds) {
    selectedElementIds[id] = true;
  }

  const selectedGroupIds: Record<string, boolean> = {};
  if (appState.selectedGroupIds) {
    for (const [groupId, selected] of Object.entries(appState.selectedGroupIds)) {
      if (selected) selectedGroupIds[groupId] = true;
    }
  }

  return {
    selectedElementIds,
    selectedGroupIds,
    editingGroupId: appState.editingGroupId ?? null,
    selectedLinearElement: appState.selectedLinearElement ?? null,
  };
}

function isSubsetOfSnapshot(
  currentSelected: AppState['selectedElementIds'] | undefined,
  snapshot: MultiSelectionSnapshot,
): boolean {
  for (const id of getSelectedElementIds(currentSelected)) {
    if (!snapshot.selectedElementIds[id]) {
      return false;
    }
  }
  return true;
}

/**
 * Preserves multi-selection when lifting a finger after a touch long-press
 * opens Excalidraw's context menu.
 */
export function installTouchContextMenuSelectionGuard(): () => void {
  if (typeof window === 'undefined') return () => {};

  let activePointerId: number | null = null;
  let gestureSeq = 0;
  let snapshot: MultiSelectionSnapshot | null = null;
  let cleanupReleaseListeners: (() => void) | null = null;

  const clearPending = () => {
    gestureSeq += 1;
    activePointerId = null;
    snapshot = null;
    if (cleanupReleaseListeners) {
      cleanupReleaseListeners();
      cleanupReleaseListeners = null;
    }
  };

  const onPointerDownCapture = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;

    // A second finger (pinch/pan) or a new gesture invalidates any pending long-press snapshot.
    if (activePointerId !== null) {
      clearPending();
      if (e.isPrimary === false) return;
    }

    if (e.button !== 0 || e.isPrimary === false) return;
    if (!(e.target instanceof Element) || !e.target.matches(EXCALIDRAW_SELECTORS.interactiveCanvas)) return;

    const appState = silently(() => runtime.api?.getAppState());
    if (!isSelectionModeEligible(appState)) return;
    // Ignore taps intended to dismiss an already-open context menu.
    if (appState.contextMenu) return;
    if (getSelectedElementIds(appState.selectedElementIds).length < 2) return;

    activePointerId = e.pointerId;
  };

  // Bubble-phase pointerdown fires after React/Excalidraw's handleCanvasPointerDown
  // registers its window pointerup listener, ensuring our one-shot release listener
  // runs synchronously right after Excalidraw's onPointerUpFromPointerDownHandler.
  const onPointerDownBubble = (e: PointerEvent) => {
    if (activePointerId === null || e.pointerId !== activePointerId) return;

    const expectedPointerId = activePointerId;
    const expectedSeq = gestureSeq;

    // Wait for handleSelectionOnPointerDown's state update to settle before capturing
    // the snapshot so long-pressing an unselected element or outer canvas is never armed.
    queueMicrotask(() => {
      if (activePointerId !== expectedPointerId || gestureSeq !== expectedSeq) return;
      const appState = silently(() => runtime.api?.getAppState());
      if (!isSelectionModeEligible(appState) || appState.contextMenu) {
        clearPending();
        return;
      }
      const nextSnapshot = captureMultiSelectionSnapshot(appState);
      if (!nextSnapshot) {
        clearPending();
        return;
      }
      snapshot = nextSnapshot;
    });

    const onPointerRelease = (releaseEvent: PointerEvent) => {
      if (releaseEvent.pointerId !== expectedPointerId) return;
      const savedSnapshot = snapshot;
      clearPending();
      if (!savedSnapshot || !runtime.api) return;

      const appState = silently(() => runtime.api?.getAppState());
      if (!isSelectionModeEligible(appState) || !appState.contextMenu) return;
      // Do not overwrite if openContextMenu intentionally switched selection to an element
      // outside the original multi-selection (e.g., a locked element).
      if (!isSubsetOfSnapshot(appState.selectedElementIds, savedSnapshot)) return;

      silently(() => {
        runtime.api?.updateScene({
          appState: {
            selectedElementIds: { ...savedSnapshot.selectedElementIds },
            selectedGroupIds: { ...savedSnapshot.selectedGroupIds },
            editingGroupId: savedSnapshot.editingGroupId,
            selectedLinearElement: savedSnapshot.selectedLinearElement,
          },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      });
    };

    window.addEventListener('pointerup', onPointerRelease, false);
    window.addEventListener('pointercancel', onPointerRelease, false);
    cleanupReleaseListeners = () => {
      window.removeEventListener('pointerup', onPointerRelease, false);
      window.removeEventListener('pointercancel', onPointerRelease, false);
    };
  };

  window.addEventListener('pointerdown', onPointerDownCapture, true);
  window.addEventListener('pointerdown', onPointerDownBubble, false);
  window.addEventListener('blur', clearPending);

  return () => {
    clearPending();
    window.removeEventListener('pointerdown', onPointerDownCapture, true);
    window.removeEventListener('pointerdown', onPointerDownBubble, false);
    window.removeEventListener('blur', clearPending);
  };
}

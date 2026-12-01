import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { REDACT_TOOL_CUSTOM_TYPE } from '../annotator/quickAnnotator/constants';
import {
  clearTempFillSnapshot,
  computeSwappedStrokeFill,
  restoreTempFillIfToolChanged,
  syncStylesPanelColorSwap,
  toggleFillOrSwapColorsWithApi,
} from '../annotator/quickAnnotator/fillSwap';
import { syncUI } from '../annotator/quickAnnotator/index';
import { installRedactDragController } from '../annotator/quickAnnotator/redactDrag';
import { applyLanguage, attachExcalidrawAPI, runtime } from '../annotator/quickAnnotator/runtime';
import {
  clearRedactStyleIsolationState,
  createOrUpdateRedactElement,
  getRedactMeta,
  isRedactElement,
  syncRedactStyleIsolation,
  updateRedactElementsColor,
  updateRedactStyleIsolationPenColor,
} from '../annotator/redactProcessor';
import { CustomSettingsVisualPanel } from '../components/CustomSettingsPanel';
import { SakuttoRedactPanel } from '../components/SakuttoRedactPanel';
import { loadPrefs, savePrefs } from '../services/storageBridge';
import { resetDomAndRuntime } from './testHelpers';

describe('CustomSettings, Stroke-Fill Swap, and Blackout/Redact Tool', () => {
  beforeEach(() => {
    resetDomAndRuntime();
    void syncUI;
  });

  it('renders CustomSettingsVisualPanel with 5 icon-badged behavior toggles, pen swatches, and bg swatches', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(CustomSettingsVisualPanel, { lang: 'ja-JP' }));
      });

      expect(host.querySelectorAll('[data-exq-quick-opt]').length).toBe(5);
      expect(host.querySelectorAll('.exq-custom-toggle-icon svg').length).toBe(5);
    expect(host.querySelectorAll('[data-exq-pen-color]').length).toBe(6);
    expect(host.querySelectorAll('[data-exq-bg-color]').length).toBe(5);
    expect(host.querySelectorAll('[data-exq-pen-color].color-picker__button .color-picker__button-outline').length).toBe(6);
    expect(host.querySelectorAll('[data-exq-bg-color].color-picker__button .color-picker__button-outline').length).toBe(5);
    expect(host.querySelector('[data-exq-pen-color="#1e1e1e"]')?.classList.contains('exq-swatch--dark')).toBe(true);
    expect(host.querySelector('[data-exq-pen-color="#c2255c"]')?.classList.contains('exq-swatch--dark')).toBe(false);
    expect(host.querySelector('[data-exq-pen-color="#c2255c"]')?.classList.contains('exq-swatch--light')).toBe(false);
    expect(host.querySelector('[data-exq-bg-color="#ffffff"]')?.classList.contains('exq-swatch--light')).toBe(true);
    expect(host.querySelector('[data-exq-bg-color="#f8f9fa"]')?.classList.contains('exq-swatch--light')).toBe(true);

    const fastSaveBtn = host.querySelector<HTMLButtonElement>('[data-exq-quick-opt="fastLoadSave"]');
    expect(fastSaveBtn?.getAttribute('role')).toBe('switch');
    expect(fastSaveBtn?.getAttribute('aria-checked')).toBe('true');
    expect(fastSaveBtn?.querySelector('.exq-switch')?.classList.contains('exq-on')).toBe(true);
    await act(async () => {
      fastSaveBtn?.click();
    });
    expect(runtime.prefs.quickOpts.fastLoadSave).toBe(false);
    expect(fastSaveBtn?.getAttribute('aria-checked')).toBe('false');
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it('scopes fill swap to shapes, preserves pen/text global colors, and auto-restores on tool switch', () => {
    clearTempFillSnapshot();
    expect(
      computeSwappedStrokeFill({
        strokeColor: '#c2255c',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
      }),
    ).toEqual({
      strokeColor: 'transparent',
      backgroundColor: '#c2255c',
      fillStyle: 'solid',
    });

    expect(
      computeSwappedStrokeFill({
        strokeColor: 'transparent',
        backgroundColor: '#1971c2',
        fillStyle: 'solid',
      }),
    ).toEqual({
      strokeColor: '#1971c2',
      backgroundColor: 'transparent',
      fillStyle: 'solid',
    });

    let captured: { elements?: unknown[]; appState?: Record<string, unknown> } | null = null;
    const elements = [
      {
        id: 'rect-1',
        type: 'rectangle',
        strokeColor: '#c2255c',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        version: 1,
        versionNonce: 10,
        updated: 1,
        isDeleted: false,
      },
      {
        id: 'text-1',
        type: 'text',
        strokeColor: '#c2255c',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        version: 1,
        versionNonce: 11,
        updated: 1,
        isDeleted: false,
      },
      {
        id: 'redact-1',
        type: 'rectangle',
        strokeColor: 'transparent',
        backgroundColor: '#111111',
        fillStyle: 'solid',
        customData: { sakuttoRedact: { v: 1, color: '#111111' } },
        version: 1,
        versionNonce: 12,
        updated: 1,
        isDeleted: false,
      },
    ];
    const mockEditApi = {
      getAppState: () => ({
        selectedElementIds: { 'rect-1': true, 'text-1': true, 'redact-1': true },
        activeTool: { type: 'selection' },
        currentItemStrokeColor: '#c2255c',
        currentItemBackgroundColor: 'transparent',
      }),
      getSceneElements: () => elements,
      updateScene: (arg: { elements?: unknown[]; appState?: Record<string, unknown> }) => {
        captured = arg;
      },
    } as unknown as ExcalidrawImperativeAPI;

    expect(toggleFillOrSwapColorsWithApi(mockEditApi, { lang: 'ja-JP' })).toBe(true);
    const updated = captured!.elements as Array<{ id: string; strokeColor: string; backgroundColor: string; fillStyle: string }>;
    expect(updated[0].strokeColor).toBe('transparent');
    expect(updated[0].backgroundColor).toBe('#c2255c');
    expect(updated[0].fillStyle).toBe('solid');
    expect(updated[1].strokeColor).toBe('#c2255c');
    expect(updated[2].backgroundColor).toBe('#111111');
    expect(captured!.appState).toBeUndefined();

    let toolState: {
      activeTool: { type: string };
      selectedElementIds: Record<string, boolean>;
      currentItemStrokeColor: string;
      currentItemBackgroundColor: string;
      currentItemFillStyle: string;
    } = {
      activeTool: { type: 'rectangle' },
      selectedElementIds: {},
      currentItemStrokeColor: '#c2255c',
      currentItemBackgroundColor: 'transparent',
      currentItemFillStyle: 'hachure',
    };
    const mockToolApi = {
      getAppState: () => toolState,
      getSceneElements: () => [],
      updateScene: (arg: { appState?: Record<string, unknown> }) => {
        if (arg.appState) {
          toolState = { ...toolState, ...arg.appState };
        }
      },
    } as unknown as ExcalidrawImperativeAPI;

    expect(toggleFillOrSwapColorsWithApi(mockToolApi, { lang: 'ja-JP' })).toBe(true);
    expect(toolState.currentItemStrokeColor).toBe('transparent');
    expect(toolState.currentItemBackgroundColor).toBe('#c2255c');
    expect(toolState.currentItemFillStyle).toBe('solid');

    toolState = { ...toolState, activeTool: { type: 'ellipse' } };
    expect(restoreTempFillIfToolChanged(mockToolApi, toolState)).toBe(false);
    expect(toolState.currentItemStrokeColor).toBe('transparent');

    toolState = { ...toolState, activeTool: { type: 'freedraw' } };
    expect(restoreTempFillIfToolChanged(mockToolApi, toolState)).toBe(true);
    expect(toolState.currentItemStrokeColor).toBe('#c2255c');
    expect(toolState.currentItemBackgroundColor).toBe('transparent');
    expect(toolState.currentItemFillStyle).toBe('hachure');

    expect(toggleFillOrSwapColorsWithApi(mockToolApi, { lang: 'ja-JP' })).toBe(false);
  });

  it('injects stroke/background swap button in Slim, Mobile, and Expanded panels when eligible, and hides on pen/text', () => {
    clearTempFillSnapshot();
    applyLanguage('ja-JP');
    let activeToolType = 'rectangle';
    let currentStroke = '#c2255c';
    let currentBg = 'transparent';
    attachExcalidrawAPI({
      getAppState: () => ({
        selectedElementIds: {},
        activeTool: { type: activeToolType },
        currentItemStrokeColor: currentStroke,
        currentItemBackgroundColor: currentBg,
        currentItemFillStyle: 'hachure',
      }),
      getSceneElements: () => [],
    } as unknown as ExcalidrawImperativeAPI);

    document.body.innerHTML = `
      <div class="App-menu_top__left">
        <div class="selected-shape-actions-container selected-shape-actions-container--compact">
          <div class="compact-shape-actions">
            <div class="compact-action-item"><button data-openpopup="elementStroke"></button></div>
            <div class="compact-action-item"><button data-openpopup="elementBackground"></button></div>
            <div class="compact-action-item"><button data-openpopup="compactOtherProperties"></button></div>
          </div>
        </div>
      </div>
      <div class="App-menu__left">
        <div class="selected-shape-actions">
          <div class="stroke-block"><button data-openpopup="elementStroke"></button></div>
          <div class="bg-block"><button data-openpopup="elementBackground"></button></div>
          <fieldset class="stroke-width-block"></fieldset>
        </div>
      </div>
      <div class="mobile-shape-actions">
        <div>
          <div class="compact-action-item"><button data-openpopup="elementStroke"></button></div>
          <div class="compact-action-item"><button data-openpopup="elementBackground"></button></div>
        </div>
        <div></div>
      </div>
    `;

    expect(syncStylesPanelColorSwap()).toBe(true);
    const slimBtn = document.querySelector<HTMLButtonElement>('.App-menu_top__left [data-exq-fill-toggle="1"]');
    const expBtn = document.querySelector<HTMLButtonElement>('.App-menu__left [data-exq-fill-toggle="1"]');
    const mobBtn = document.querySelector<HTMLButtonElement>('.mobile-shape-actions [data-exq-fill-toggle="1"]');
    expect(slimBtn?.textContent).toBe('');
    expect(mobBtn?.textContent).toBe('');
    expect(expBtn?.classList.contains('exq-fill-toggle-btn--expanded')).toBe(true);
    expect(expBtn?.querySelector('.exq-fill-btn-label')?.textContent).toBe('線と背景を入れ替え');
    expect(expBtn?.querySelector('.exq-fill-shortcut')?.textContent).toBe('⇧X');
    // Expanded swap bar is inserted immediately after the background block
    expect(document.querySelector('.App-menu__left .bg-block')?.nextElementSibling?.classList.contains('exq-fill-expanded-item')).toBe(true);
    expect(slimBtn?.getAttribute('aria-label')).toContain('Shift+X');
    expect(slimBtn?.getAttribute('title')).toContain('Shift+X');
    expect(expBtn?.getAttribute('aria-label')).toContain('Shift+X');
    expect(mobBtn?.getAttribute('aria-label')).toContain('Shift+X');
    expect(slimBtn?.classList.contains('exq-is-filled')).toBe(false);
    expect(slimBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(expBtn?.getAttribute('aria-pressed')).toBe('false');
    expect(slimBtn?.querySelector('.exq-fill-btn-icon svg')).toBeTruthy();

    currentStroke = 'transparent';
    currentBg = '#c2255c';
    syncStylesPanelColorSwap();
    expect(slimBtn?.classList.contains('exq-is-filled')).toBe(true);
    expect(slimBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(expBtn?.classList.contains('exq-is-filled')).toBe(true);
    expect(expBtn?.getAttribute('aria-pressed')).toBe('true');
    expect(mobBtn?.classList.contains('exq-is-filled')).toBe(true);

    activeToolType = 'freedraw';
    syncStylesPanelColorSwap();
    expect(document.querySelector('.App-menu_top__left [data-exq-fill-toggle="1"]')).toBeNull();
    expect(document.querySelector('.App-menu__left [data-exq-fill-toggle="1"]')).toBeNull();
    expect(document.querySelector('.mobile-shape-actions [data-exq-fill-toggle="1"]')).toBeNull();
  });

  it('creates native blackout rectangle with customizable color, updates selected blackout color, and mounts color-only SakuttoRedactPanel', async () => {
    const prefs = loadPrefs(localStorage);
    expect(prefs.redactOpts).toEqual({ color: '#111111' });
    prefs.redactOpts = { color: '#1971c2' };
    savePrefs(prefs, localStorage);
    expect(loadPrefs(localStorage).redactOpts).toEqual({ color: '#1971c2' });

    localStorage.setItem('exq-annotator-prefs', JSON.stringify({ redactOpts: { mode: 'mosaic', strength: 'strong' } }));
    expect(loadPrefs(localStorage).redactOpts).toEqual({ color: '#111111' });

    let committedElements: Array<Record<string, unknown>> = [];
    const mockApi = {
      getSceneElements: () => committedElements,
      getAppState: () => ({ viewBackgroundColor: '#ffffff', theme: 'light' }),
      getFiles: () => ({}),
      addFiles: vi.fn(),
      updateScene: (arg: { elements?: Array<Record<string, unknown>> }) => {
        committedElements = arg.elements || [];
      },
    } as unknown as ExcalidrawImperativeAPI;

    const created = createOrUpdateRedactElement({
      api: mockApi,
      rect: { x: 10, y: 20, width: 120, height: 40 },
      color: '#495057',
    });
    expect(created).toBeTruthy();
    expect(created?.type).toBe('rectangle');
    expect(created?.backgroundColor).toBe('#495057');
    expect(committedElements.length).toBe(1);
    expect(isRedactElement(created)).toBe(true);
    expect(getRedactMeta(created)?.color).toBe('#495057');

    expect(
      updateRedactElementsColor({
        api: mockApi,
        elementIds: [created!.id],
        color: '#c2255c',
      }),
    ).toBe(true);
    expect(committedElements[0].backgroundColor).toBe('#c2255c');
    expect(getRedactMeta(committedElements[0] as never)?.color).toBe('#c2255c');

    const updatedViaNativePicker = {
      ...created!,
      backgroundColor: '#1971c2',
    };
    expect(getRedactMeta(updatedViaNativePicker)?.color).toBe('#1971c2');

    document.body.innerHTML = `<div class="excalidraw"><div class="App-menu_top__left"></div></div>`;
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const onColorChange = vi.fn();
    await act(async () => {
      root.render(
        createElement(SakuttoRedactPanel, {
          lang: 'ja-JP',
          active: true,
          uiLayout: 'full',
          color: '#111111',
          onColorChange,
        }),
      );
    });
    expect(document.querySelector('.App-menu_top__left .exq-redact-full-header')).toBeNull();
    expect(document.querySelector('.App-menu_top__left .selected-shape-actions-container.exq-redact-integrated-container .App-menu__left')).toBeTruthy();
    expect(document.querySelectorAll('.App-menu_top__left [data-exq-redact-color]').length).toBe(6);
    expect(document.querySelectorAll('.App-menu_top__left [data-exq-redact-color].color-picker__button .color-picker__button-outline').length).toBe(6);
    expect(document.querySelector('.App-menu_top__left [data-exq-redact-color="#111111"]')?.classList.contains('exq-swatch--dark')).toBe(true);
    expect(document.querySelector('.App-menu_top__left [data-exq-redact-color="#ffffff"]')?.classList.contains('exq-swatch--light')).toBe(true);
    expect(document.querySelector('.App-menu_top__left [data-exq-redact-color="#c2255c"]')?.classList.contains('exq-swatch--dark')).toBe(false);
    document.querySelector<HTMLButtonElement>('.App-menu_top__left [data-exq-redact-color="#c2255c"]')?.click();
    expect(onColorChange).toHaveBeenCalledWith('#c2255c');

    await act(async () => {
      root.render(
        createElement(SakuttoRedactPanel, {
          lang: 'ja-JP',
          active: true,
          uiLayout: 'compact',
          color: '#ffffff',
          onColorChange,
        }),
      );
    });
    const compactTriggerLight = document.querySelector<HTMLButtonElement>(
      '.App-menu_top__left .selected-shape-actions-container--compact [data-exq-redact-trigger="1"]',
    );
    expect(compactTriggerLight?.classList.contains('exq-swatch--light')).toBe(true);

    await act(async () => {
      root.render(
        createElement(SakuttoRedactPanel, {
          lang: 'ja-JP',
          active: true,
          uiLayout: 'compact',
          color: '#c2255c',
          onColorChange,
        }),
      );
    });
    const compactTrigger = document.querySelector<HTMLButtonElement>(
      '.App-menu_top__left .selected-shape-actions-container--compact [data-exq-redact-trigger="1"]',
    );
    expect(compactTrigger).toBeTruthy();
    expect(compactTrigger?.classList.contains('color-picker__button')).toBe(true);
    expect(compactTrigger?.classList.contains('compact-sizing')).toBe(true);
    expect(compactTrigger?.classList.contains('exq-redact-trigger-btn')).toBe(true);
    expect(compactTrigger?.classList.contains('exq-swatch--light')).toBe(false);
    expect(compactTrigger?.style.getPropertyValue('--swatch-color')).toBe('#c2255c');
    expect(document.querySelector('.exq-redact-trigger-swatch')).toBeNull();

    document.body.innerHTML = `
      <div class="excalidraw">
        <div class="mobile-shape-actions"><div></div><div></div></div>
      </div>
    `;
    const phoneHost = document.createElement('div');
    document.body.append(phoneHost);
    const phoneRoot = createRoot(phoneHost);
    await act(async () => {
      phoneRoot.render(
        createElement(SakuttoRedactPanel, {
          lang: 'ja-JP',
          active: true,
          uiLayout: 'phone',
          color: '#111111',
          onColorChange,
        }),
      );
    });
    const phoneTrigger = document.querySelector<HTMLButtonElement>(
      '.mobile-shape-actions [data-exq-redact-trigger="1"]',
    );
    expect(phoneTrigger).toBeTruthy();
    expect(phoneTrigger?.classList.contains('color-picker__button')).toBe(true);
    expect(phoneTrigger?.classList.contains('compact-sizing')).toBe(true);
    expect(phoneTrigger?.classList.contains('mobile-border')).toBe(true);
    expect(phoneTrigger?.classList.contains('exq-redact-trigger-btn')).toBe(true);
    expect(phoneTrigger?.style.getPropertyValue('--swatch-color')).toBe('#111111');
    await act(async () => {
      phoneTrigger?.click();
    });
    const flyout = document.querySelector('[data-exq-redact-flyout="1"]');
    expect(flyout).toBeTruthy();
    expect(flyout?.querySelectorAll('[data-exq-redact-color]').length).toBe(6);

    await act(async () => {
      root.unmount();
      phoneRoot.unmount();
    });
  });

  it('isolates blackout style edits so normal shape/pen defaults remain unaffected', () => {
    clearRedactStyleIsolationState();
    let appState: Record<string, unknown> = {
      currentItemBackgroundColor: 'transparent',
      currentItemStrokeColor: '#c2255c',
      currentItemFillStyle: 'hachure',
      currentItemStrokeWidthKey: 'medium',
      currentItemStrokeStyle: 'solid',
      currentItemRoughness: 1,
      currentItemOpacity: 100,
      currentItemRoundness: 'round',
    };
    const updateSceneMock = vi.fn((arg: { appState?: Record<string, unknown> }) => {
      if (arg.appState) {
        appState = { ...appState, ...arg.appState };
      }
    });
    const mockApi = {
      updateScene: updateSceneMock,
    } as unknown as ExcalidrawImperativeAPI;

    expect(syncRedactStyleIsolation(mockApi, appState as never, false)).toBe(false);
    expect(updateSceneMock).not.toHaveBeenCalled();

    expect(syncRedactStyleIsolation(mockApi, appState as never, true)).toBe(false);
    appState = {
      ...appState,
      currentItemBackgroundColor: '#1971c2',
      currentItemStrokeWidthKey: 'bold',
      currentItemStrokeStyle: 'dashed',
      currentItemRoughness: 0,
      currentItemOpacity: 60,
      currentItemRoundness: 'sharp',
    };
    expect(syncRedactStyleIsolation(mockApi, appState as never, true)).toBe(true);
    expect(updateSceneMock).toHaveBeenCalledTimes(1);
    expect(appState.currentItemBackgroundColor).toBe('transparent');
    expect(appState.currentItemStrokeColor).toBe('#c2255c');
    expect(appState.currentItemStrokeWidthKey).toBe('medium');
    expect(appState.currentItemStrokeStyle).toBe('solid');
    expect(appState.currentItemRoughness).toBe(1);
    expect(appState.currentItemOpacity).toBe(100);
    expect(appState.currentItemRoundness).toBe('round');

    appState = { ...appState, currentItemStrokeColor: '#1971c2' };
    updateRedactStyleIsolationPenColor('#1971c2');
    expect(syncRedactStyleIsolation(mockApi, appState as never, false)).toBe(false);
    expect(appState.currentItemStrokeColor).toBe('#1971c2');

    appState = { ...appState, currentItemBackgroundColor: '#2f9e44' };
    expect(syncRedactStyleIsolation(mockApi, appState as never, false)).toBe(false);
    appState = { ...appState, currentItemBackgroundColor: '#111111' };
    expect(syncRedactStyleIsolation(mockApi, appState as never, true)).toBe(true);
    expect(appState.currentItemBackgroundColor).toBe('#2f9e44');

    syncRedactStyleIsolation(mockApi, appState as never, false);
    clearRedactStyleIsolationState();
    appState = { ...appState, currentItemBackgroundColor: 'transparent', currentItemStrokeColor: '#c2255c' };
    expect(syncRedactStyleIsolation(mockApi, appState as never, true)).toBe(false);
    expect(appState.currentItemBackgroundColor).toBe('transparent');
    expect(appState.currentItemStrokeColor).toBe('#c2255c');
  });

  it('resets stuck Space key and active rubberband drag on window.blur in redactDragController', () => {
    attachExcalidrawAPI({
      getAppState: () => ({
        activeTool: { type: 'custom', customType: REDACT_TOOL_CUSTOM_TYPE },
        zoom: { value: 1 },
        scrollX: 0,
        scrollY: 0,
      }),
    } as unknown as ExcalidrawImperativeAPI);

    const host = document.createElement('div');
    host.className = 'excalidraw';
    const canvas = document.createElement('canvas');
    canvas.className = 'excalidraw__canvas interactive';
    host.append(canvas);
    document.body.append(host);

    const cleanup = installRedactDragController();
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }));
      window.dispatchEvent(new Event('blur'));

      const downEvt = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 10, clientY: 10 });
      Object.defineProperty(downEvt, 'pointerId', { value: 5 });
      canvas.dispatchEvent(downEvt);
      expect(document.querySelector('[data-exq-redact-rubberband="1"]')).toBeTruthy();

      window.dispatchEvent(new Event('blur'));
      expect(document.querySelector('[data-exq-redact-rubberband="1"]')).toBeNull();

      // Multi-touch second pointer aborts active drag cleanly without committing
      const updateSceneMock = vi.fn();
      let sceneEls: Array<Record<string, unknown>> = [];
      attachExcalidrawAPI({
        getSceneElementsIncludingDeleted: () => sceneEls,
        getSceneElements: () => sceneEls,
        getAppState: () => ({
          activeTool: { type: 'custom', customType: REDACT_TOOL_CUSTOM_TYPE, locked: false },
          zoom: { value: 2 },
          scrollX: 100,
          scrollY: 50,
          offsetLeft: 20,
          offsetTop: 10,
        }),
        updateScene: (arg: { elements?: Array<Record<string, unknown>> }) => {
          updateSceneMock(arg);
          if (arg.elements) sceneEls = arg.elements;
        },
        setActiveTool: vi.fn(),
      } as unknown as ExcalidrawImperativeAPI);

      const p1Down = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 60, clientY: 50 });
      Object.defineProperty(p1Down, 'pointerId', { value: 11 });
      canvas.dispatchEvent(p1Down);
      expect(document.querySelector('[data-exq-redact-rubberband="1"]')).toBeTruthy();

      const p2Down = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 90, clientY: 90 });
      Object.defineProperty(p2Down, 'pointerId', { value: 12 });
      canvas.dispatchEvent(p2Down);
      expect(document.querySelector('[data-exq-redact-rubberband="1"]')).toBeNull();
      expect(updateSceneMock).not.toHaveBeenCalled();

      // Complete pointerdown -> pointermove -> pointerup commits scene element with zoom/scroll mapping
      const d1 = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 60, clientY: 50 });
      Object.defineProperty(d1, 'pointerId', { value: 15 });
      canvas.dispatchEvent(d1);
      const m1 = new MouseEvent('pointermove', { bubbles: true, button: 0, clientX: 160, clientY: 110 });
      Object.defineProperty(m1, 'pointerId', { value: 15 });
      window.dispatchEvent(m1);
      const u1 = new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 160, clientY: 110 });
      Object.defineProperty(u1, 'pointerId', { value: 15 });
      window.dispatchEvent(u1);

      expect(updateSceneMock).toHaveBeenCalledTimes(1);
      expect(sceneEls.length).toBe(1);
      expect(sceneEls[0].width).toBe(50);
      expect(sceneEls[0].height).toBe(30);
    } finally {
      cleanup();
    }
  });
});

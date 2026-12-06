// Mermaid (TTDDialog) modal enhancement: SakuttoDraw-native header controls,
// resizable split pane, preview drag-to-pan & zoom, and compact supported-types popover.
import { EXCALIDRAW_SELECTORS } from '../../excalidraw/domContract';
import { getMessages } from '../../i18n/messages';
import { createMountedSlot, el, svgIcon } from './dom';
import { runtime } from './runtime';

export type MermaidLayoutMode = 'split-h' | 'split-v' | 'code' | 'preview';

const DEFAULT_SPLIT_H = 44;
const DEFAULT_SPLIT_V = 42;
const MIN_SPLIT_PCT = 20;
const MAX_SPLIT_H_PCT = 78;
const MAX_SPLIT_V_PCT = 75;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 3;

let persistedMode: MermaidLayoutMode = 'split-h';
let persistedFullscreen = false;
let persistedSplitH = DEFAULT_SPLIT_H;
let persistedSplitV = DEFAULT_SPLIT_V;

interface MermaidDialogSlotState {
  cleanup: () => void;
  refreshState: () => void;
}

const dialogSlot = createMountedSlot<MermaidDialogSlotState>();
let activeDialog: HTMLElement | null = null;
let activeCleanup: (() => void) | null = null;

function teardownActiveDialog(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (activeDialog) {
    dialogSlot.clear(activeDialog);
    activeDialog = null;
  }
}

export function resetMermaidDialogStateForTests(): void {
  teardownActiveDialog();
  persistedMode = 'split-h';
  persistedFullscreen = false;
  persistedSplitH = DEFAULT_SPLIT_H;
  persistedSplitV = DEFAULT_SPLIT_V;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function applyLayoutClasses(dialog: HTMLElement): void {
  dialog.classList.add('exq-ttd-enhanced');
  dialog.dataset.exqTtdMode = persistedMode;
  dialog.classList.toggle('exq-ttd-fullscreen', persistedFullscreen);
  dialog.style.setProperty('--exq-ttd-split-h', `${persistedSplitH}%`);
  dialog.style.setProperty('--exq-ttd-split-v', `${persistedSplitV}%`);
}

export function syncMermaidDialog(root: ParentNode = document): boolean {
  const dialog = root.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.ttdDialog);
  if (!dialog) {
    teardownActiveDialog();
    return false;
  }

  if (activeDialog && (activeDialog !== dialog || !activeDialog.isConnected)) {
    teardownActiveDialog();
  }

  const tabsRoot = dialog.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.ttdDialogTabsRoot);
  const nativeTitle = dialog.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.dialogMermaidTitle);
  const panels = dialog.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.ttdDialogPanels);
  if (!tabsRoot || !nativeTitle || !panels) return false;

  const lang = runtime.prefs.lang;
  const mounted = dialogSlot.get(dialog);
  if (
    mounted &&
    mounted.lang === lang &&
    mounted.nodes.every((n) => n.isConnected)
  ) {
    mounted.state.refreshState();
    return false;
  }

  if (mounted) {
    mounted.state.cleanup();
    dialogSlot.clear(dialog);
    if (activeDialog === dialog) {
      activeDialog = null;
      activeCleanup = null;
    }
  }

  const t = getMessages(lang);

  const listeners: Array<() => void> = [];
  const addListener = <K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K | string,
    handler: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions | boolean,
  ) => {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };

  /* === 1. Header Bar (Title + Supported-types (?) Popover + Layout Switcher + Fullscreen) === */
  const titleEl = el('h2', { class: 'exq-ttd-title' }, t.toolMermaid);

  const infoPopover = el(
    'div',
    {
      class: 'exq-ttd-info-popover',
      'data-exq-ttd-info-popover': '1',
      role: 'dialog',
      'aria-label': t.mermaidInfoTitle,
      hidden: '',
    },
    el('div', { class: 'exq-ttd-info-heading' }, t.mermaidInfoEditableHeading),
    el(
      'div',
      { class: 'exq-ttd-info-tags' },
      ...t.mermaidInfoEditableTypes.map((label) =>
        el('span', { class: 'exq-ttd-info-tag' }, label),
      ),
    ),
    el('div', { class: 'exq-ttd-info-hint' }, t.mermaidInfoOtherHint),
  );

  const infoBtn = el(
    'button',
    {
      type: 'button',
      class: 'exq-ttd-icon-btn exq-ttd-info-btn',
      'data-exq-ttd-info-btn': '1',
      title: t.mermaidInfoTitle,
      'aria-label': t.mermaidInfoTitle,
      'aria-expanded': 'false',
    },
    svgIcon('helpCircle', 15, '0 0 24 24', 1.9),
  );

  const infoWrap = el('div', { class: 'exq-ttd-info-wrap' }, infoBtn, infoPopover);

  const setInfoOpen = (open: boolean) => {
    infoPopover.hidden = !open;
    infoBtn.setAttribute('aria-expanded', String(open));
    infoBtn.classList.toggle('exq-active', open);
  };

  addListener(infoBtn, 'click', (e) => {
    e.stopPropagation();
    setInfoOpen(infoPopover.hidden);
  });
  addListener(infoPopover, 'click', (e) => {
    e.stopPropagation();
  });
  addListener(
    document,
    'pointerdown',
    (e) => {
      if (!infoPopover.hidden && e.target instanceof Node && !infoWrap.contains(e.target)) {
        setInfoOpen(false);
      }
    },
    true,
  );
  addListener(
    document,
    'keydown',
    (ev) => {
      const e = ev as KeyboardEvent;
      if (!infoPopover.hidden && e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        setInfoOpen(false);
      }
    },
    true,
  );

  const modeDefs: ReadonlyArray<{
    mode: MermaidLayoutMode;
    icon: string;
    label: string;
  }> = [
    { mode: 'split-h', icon: 'splitH', label: t.mermaidLayoutSplitH },
    { mode: 'split-v', icon: 'splitV', label: t.mermaidLayoutSplitV },
    { mode: 'code', icon: 'code', label: t.mermaidLayoutCode },
    { mode: 'preview', icon: 'view', label: t.mermaidLayoutPreview },
  ];

  const modeButtons = new Map<MermaidLayoutMode, HTMLButtonElement>();
  const segGroup = el('div', {
    class: 'exq-ttd-seg',
    role: 'group',
    'aria-label': t.toolMermaid,
  });

  let resetPanZoom = () => {};

  const syncControlStates = () => {
    applyLayoutClasses(dialog);
    for (const [mode, btn] of modeButtons) {
      const active = persistedMode === mode;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('exq-active', active);
    }
    fullscreenBtn.setAttribute('aria-pressed', String(persistedFullscreen));
    fullscreenBtn.classList.toggle('exq-active', persistedFullscreen);
    fsExpandIcon.style.display = persistedFullscreen ? 'none' : '';
    fsCompressIcon.style.display = persistedFullscreen ? '' : 'none';
    splitter.setAttribute(
      'aria-orientation',
      persistedMode === 'split-v' ? 'horizontal' : 'vertical',
    );
  };

  for (const def of modeDefs) {
    const btn = el(
      'button',
      {
        type: 'button',
        class: 'exq-ttd-seg-btn',
        'data-exq-ttd-mode': def.mode,
        'aria-pressed': String(persistedMode === def.mode),
        title: def.label,
      },
      svgIcon(def.icon, 14, '0 0 24 24', 1.9),
      el('span', { class: 'exq-ttd-seg-label' }, def.label),
    );
    addListener(btn, 'click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      persistedMode = def.mode;
      syncControlStates();
      resetPanZoom();
    });
    modeButtons.set(def.mode, btn);
    segGroup.append(btn);
  }

  const fsExpandIcon = svgIcon('expand', 15, '0 0 24 24', 1.9);
  const fsCompressIcon = svgIcon('compress', 15, '0 0 24 24', 1.9);
  const fullscreenBtn = el(
    'button',
    {
      type: 'button',
      class: 'exq-ttd-icon-btn exq-ttd-fs-btn',
      'data-exq-ttd-fullscreen': '1',
      title: t.mermaidFullscreenToggle,
      'aria-label': t.mermaidFullscreenToggle,
      'aria-pressed': String(persistedFullscreen),
    },
    fsExpandIcon,
    fsCompressIcon,
  );
  addListener(fullscreenBtn, 'click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    persistedFullscreen = !persistedFullscreen;
    syncControlStates();
    resetPanZoom();
  });

  const headerLeft = el('div', { class: 'exq-ttd-header-left' }, titleEl, infoWrap);
  const headerControls = el(
    'div',
    { class: 'exq-ttd-header-controls' },
    segGroup,
    fullscreenBtn,
  );
  const headerBar = el(
    'div',
    { class: 'exq-ttd-header-bar', 'data-exq-ttd-header': '1' },
    headerLeft,
    headerControls,
  );

  // Appended to tabsRoot and positioned at top via CSS order to preserve React child indices
  tabsRoot.append(headerBar);

  /* === 2. Resizable Splitter (appended with CSS order to preserve React child indices) === */
  const splitter = el(
    'div',
    {
      class: 'exq-ttd-splitter',
      'data-exq-ttd-splitter': '1',
      role: 'separator',
      'aria-orientation': persistedMode === 'split-v' ? 'horizontal' : 'vertical',
      title: t.mermaidSplitterTitle,
      'aria-label': t.mermaidSplitterTitle,
    },
    el('div', { class: 'exq-ttd-splitter-pill', 'aria-hidden': 'true' }),
  );
  panels.append(splitter);

  let draggingSplit = false;
  addListener(splitter, 'pointerdown', (ev) => {
    const e = ev as PointerEvent;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    draggingSplit = true;
    splitter.classList.add('exq-dragging');
    splitter.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  addListener(splitter, 'pointermove', (ev) => {
    if (!draggingSplit) return;
    const e = ev as PointerEvent;
    const rect = panels.getBoundingClientRect();
    if (persistedMode === 'split-h' && rect.width > 0) {
      const half = splitter.offsetWidth / 2;
      const pct = ((e.clientX - rect.left - half) / rect.width) * 100;
      persistedSplitH = clamp(Math.round(pct * 10) / 10, MIN_SPLIT_PCT, MAX_SPLIT_H_PCT);
      dialog.style.setProperty('--exq-ttd-split-h', `${persistedSplitH}%`);
    } else if (persistedMode === 'split-v' && rect.height > 0) {
      const half = splitter.offsetHeight / 2;
      const pct = ((e.clientY - rect.top - half) / rect.height) * 100;
      persistedSplitV = clamp(Math.round(pct * 10) / 10, MIN_SPLIT_PCT, MAX_SPLIT_V_PCT);
      dialog.style.setProperty('--exq-ttd-split-v', `${persistedSplitV}%`);
    }
  });
  const endSplitDrag = () => {
    if (!draggingSplit) return;
    draggingSplit = false;
    splitter.classList.remove('exq-dragging');
  };
  addListener(splitter, 'pointerup', endSplitDrag);
  addListener(splitter, 'pointercancel', endSplitDrag);
  addListener(splitter, 'lostpointercapture', endSplitDrag);
  addListener(splitter, 'dblclick', () => {
    if (persistedMode === 'split-h') {
      persistedSplitH = DEFAULT_SPLIT_H;
      dialog.style.setProperty('--exq-ttd-split-h', `${DEFAULT_SPLIT_H}%`);
    } else if (persistedMode === 'split-v') {
      persistedSplitV = DEFAULT_SPLIT_V;
      dialog.style.setProperty('--exq-ttd-split-v', `${DEFAULT_SPLIT_V}%`);
    }
  });

  /* === 3. Preview Drag-to-Pan & Zoom === */
  const mountedNodes: Element[] = [headerBar, splitter];
  const outputWrapper = dialog.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.ttdDialogOutputWrapper);

  if (outputWrapper) {
    let panX = 0;
    let panY = 0;
    let zoom = 1;
    let panning = false;
    let panStartX = 0;
    let panStartY = 0;
    let originPanX = 0;
    let originPanY = 0;

    const zoomOutBtn = el(
      'button',
      {
        type: 'button',
        class: 'exq-ttd-zoom-btn',
        'data-exq-ttd-zoom': 'out',
        title: t.mermaidZoomOut,
        'aria-label': t.mermaidZoomOut,
      },
      '−',
    );
    const zoomResetBtn = el(
      'button',
      {
        type: 'button',
        class: 'exq-ttd-zoom-btn exq-ttd-zoom-reset',
        'data-exq-ttd-zoom': 'reset',
        title: t.mermaidZoomReset,
        'aria-label': t.mermaidZoomReset,
      },
      '100%',
    );
    const zoomInBtn = el(
      'button',
      {
        type: 'button',
        class: 'exq-ttd-zoom-btn',
        'data-exq-ttd-zoom': 'in',
        title: t.mermaidZoomIn,
        'aria-label': t.mermaidZoomIn,
      },
      '+',
    );
    const zoomBar = el(
      'div',
      { class: 'exq-ttd-zoom-bar', 'data-exq-ttd-zoom-bar': '1' },
      zoomOutBtn,
      zoomResetBtn,
      zoomInBtn,
    );
    outputWrapper.append(zoomBar);
    mountedNodes.push(zoomBar);

    const getCanvasContent = () =>
      outputWrapper.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.ttdDialogOutputCanvasContent);

    const applyTransform = () => {
      const target = getCanvasContent();
      if (target) {
        // Pan via integer translate only (never CSS scale) so Chromium renders the
        // high-resolution <canvas> directly at its zoomed layout dimensions without
        // upscaling a small compositor texture.
        const rx = Math.round(panX);
        const ry = Math.round(panY);
        target.style.transform = rx === 0 && ry === 0 ? '' : `translate(${rx}px, ${ry}px)`;

        const canvas = target.querySelector<HTMLCanvasElement>('canvas');
        if (canvas) {
          const cw = canvas.width;
          const ch = canvas.height;
          const availW = outputWrapper.clientWidth;
          const availH = outputWrapper.clientHeight;
          if (cw > 0 && ch > 0 && availW > 0 && availH > 0) {
            const renderScale = Math.max(
              2,
              (typeof window !== 'undefined' && window.devicePixelRatio) || 1,
            );
            const intrinsicW = cw / renderScale;
            const intrinsicH = ch / renderScale;
            const fitScale = Math.min(1, availW / intrinsicW, availH / intrinsicH);
            const displayW = Math.max(1, Math.round(intrinsicW * fitScale * zoom));
            const displayH = Math.max(1, Math.round(intrinsicH * fitScale * zoom));
            canvas.classList.add('exq-ttd-sized-canvas');
            canvas.style.width = `${displayW}px`;
            canvas.style.height = `${displayH}px`;
          } else {
            canvas.classList.remove('exq-ttd-sized-canvas');
            canvas.style.width = '';
            canvas.style.height = '';
          }
        }
      }
      const nextLabel = `${Math.round(zoom * 100)}%`;
      if (zoomResetBtn.textContent !== nextLabel) {
        zoomResetBtn.textContent = nextLabel;
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        applyTransform();
      });
      ro.observe(outputWrapper);
      listeners.push(() => ro.disconnect());
    }

    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver((records) => {
        if (records.some((r) => !zoomBar.contains(r.target))) {
          applyTransform();
        }
      });
      mo.observe(outputWrapper, { childList: true, subtree: true });
      listeners.push(() => mo.disconnect());
    }

    resetPanZoom = () => {
      panX = 0;
      panY = 0;
      zoom = 1;
      applyTransform();
    };

    applyTransform();

    const hasErrorOverlay = () =>
      Boolean(outputWrapper.querySelector(EXCALIDRAW_SELECTORS.ttdDialogOutputError));

    addListener(zoomOutBtn, 'click', (e) => {
      e.stopPropagation();
      zoom = clamp(Math.round((zoom / 1.2) * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      applyTransform();
    });
    addListener(zoomInBtn, 'click', (e) => {
      e.stopPropagation();
      zoom = clamp(Math.round(zoom * 1.2 * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      applyTransform();
    });
    addListener(zoomResetBtn, 'click', (e) => {
      e.stopPropagation();
      resetPanZoom();
    });

    addListener(outputWrapper, 'pointerdown', (ev) => {
      const e = ev as PointerEvent;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (hasErrorOverlay()) return;
      if (e.target instanceof Element && e.target.closest('.exq-ttd-zoom-bar, button, a')) {
        return;
      }
      e.preventDefault();
      panning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      originPanX = panX;
      originPanY = panY;
      outputWrapper.classList.add('exq-panning');
      outputWrapper.setPointerCapture?.(e.pointerId);
    });
    addListener(outputWrapper, 'pointermove', (ev) => {
      if (!panning) return;
      const e = ev as PointerEvent;
      panX = originPanX + (e.clientX - panStartX);
      panY = originPanY + (e.clientY - panStartY);
      applyTransform();
    });
    const endPan = () => {
      if (!panning) return;
      panning = false;
      outputWrapper.classList.remove('exq-panning');
    };
    addListener(outputWrapper, 'pointerup', endPan);
    addListener(outputWrapper, 'pointercancel', endPan);
    addListener(outputWrapper, 'lostpointercapture', endPan);

    addListener(outputWrapper, 'dblclick', (e) => {
      if (hasErrorOverlay()) return;
      if (e.target instanceof Element && e.target.closest('.exq-ttd-zoom-bar, button, a')) {
        return;
      }
      resetPanZoom();
    });

    addListener(
      outputWrapper,
      'wheel',
      (ev) => {
        if (hasErrorOverlay()) return;
        const e = ev as WheelEvent;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        zoom = clamp(Math.round(zoom * factor * 1000) / 1000, MIN_ZOOM, MAX_ZOOM);
        applyTransform();
      },
      { passive: false },
    );
  }

  syncControlStates();

  const cleanup = () => {
    for (const off of listeners) off();
  };

  activeDialog = dialog;
  activeCleanup = cleanup;

  dialogSlot.mount(dialog, lang, mountedNodes, {
    cleanup,
    refreshState: () => {
      syncControlStates();
    },
  });

  return true;
}

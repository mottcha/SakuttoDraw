// Left main-menu export block injection.
import type { ExportFormat } from '../../types/annotator';
import {
  EXCALIDRAW_CLASSES,
  EXCALIDRAW_SELECTORS,
  EXCALIDRAW_TESTIDS,
  testIdSelector,
} from '../../excalidraw/domContract';
import { getMessages } from '../../i18n/messages';
import {
  applyExportPreset,
  normalizeFormat,
  resolveExportPreset,
  savePrefs,
} from '../../services/storageBridge';
import { runInstantExport } from './actions';
import { EXPORT_TOGGLE_DEFS } from './constants';
import {
  createAccordionSection,
  createMountedSlot,
  createSwitchRow,
  el,
  makeDropdownActionItem,
  svgIcon,
} from './dom';
import { runtime, sendEscape } from './runtime';

const mainMenuSlot = createMountedSlot<Record<string, never>>();

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function buildExportPreviewDiagramSvg(): SVGSVGElement {
  const svg = svgEl('svg', {
    class: 'exq-exp-diagram',
    width: 112,
    height: 44,
    viewBox: '0 0 112 44',
    fill: 'none',
    'aria-hidden': 'true',
  });
  svg.append(
    svgEl('rect', { class: 'exq-exp-d-win', x: 6, y: 4, width: 54, height: 36, rx: 5, 'stroke-width': 1.4 }),
    svgEl('rect', { class: 'exq-exp-d-bar', x: 12, y: 9, width: 22, height: 3, rx: 1.5 }),
    svgEl('rect', { class: 'exq-exp-d-box', x: 11, y: 15, width: 44, height: 20, rx: 3.5, 'stroke-width': 1.8 }),
    svgEl('path', {
      class: 'exq-exp-d-accent',
      d: 'M77 17 C70 17 65 20 60 24',
      'stroke-width': 1.7,
      'stroke-linecap': 'round',
    }),
    svgEl('path', {
      class: 'exq-exp-d-accent',
      d: 'M64 20.5 L59.5 24.5 L65 25.5',
      'stroke-width': 1.7,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
    svgEl('line', {
      class: 'exq-exp-d-accent',
      x1: 81,
      y1: 15,
      x2: 104,
      y2: 15,
      'stroke-width': 1.9,
      'stroke-linecap': 'round',
    }),
    svgEl('line', {
      class: 'exq-exp-d-accent',
      x1: 81,
      y1: 21,
      x2: 98,
      y2: 21,
      'stroke-width': 1.9,
      'stroke-linecap': 'round',
    }),
  );
  return svg;
}

/* ================= Main Menu Injection (Save / Copy / Export Settings) ================= */
function buildMainMenuExportBlock(): DocumentFragment {
  const t = getMessages(runtime.prefs.lang);
  const frag = document.createDocumentFragment();

  const makeExportAction = (iconName: string, label: string, actionMode: 'save' | 'copy') =>
    makeDropdownActionItem({
      className: `${EXCALIDRAW_CLASSES.radixMenuItem} exq-main-export-action`,
      attrs: { 'data-exq-main-action': actionMode === 'save' ? 'png' : 'copy' },
      icon: svgIcon(iconName, 16, undefined, 1.5),
      label,
      onClick: () => {
        if (actionMode === 'save') {
          // Invoke OS save picker in the synchronous user-gesture tick before dismissing menu
          void runInstantExport('save', null, { showSaveDialog: true });
          sendEscape();
        } else {
          sendEscape();
          void runInstantExport('copy');
        }
      },
    });

  frag.append(
    el('div', { class: 'exq-extra-sep', 'aria-hidden': 'true' }),
    makeExportAction('imgSave', t.saveImageAs, 'save'),
    makeExportAction('copy', t.copyToClipboard, 'copy'),
  );

  const switchUpdaters = new Map<string, (on: boolean) => void>();
  const presetBtnMap = new Map<'screenshot' | 'whiteboard', HTMLButtonElement>();
  const formatBtnMap = new Map<ExportFormat, HTMLButtonElement>();
  let presetSegEl: HTMLElement | null = null;
  let stageEl: HTMLElement | null = null;
  let stageBadgeEl: HTMLElement | null = null;
  let advRoot: HTMLElement | null = null;
  let advToggleBtn: HTMLButtonElement | null = null;
  let acc: ReturnType<typeof createAccordionSection> | null = null;

  const refresh = () => {
    acc?.setOpen(runtime.expAccOpen);
    const opts = runtime.prefs.exportOpts;
    const curPreset = resolveExportPreset(opts);
    for (const [preset, btn] of presetBtnMap) {
      const active = curPreset === preset;
      btn.classList.toggle('exq-active', active);
      btn.setAttribute('aria-checked', String(active));
    }
    if (presetSegEl) {
      presetSegEl.classList.toggle('exq-exp-tabs--right', curPreset === 'whiteboard');
      presetSegEl.classList.toggle('exq-exp-tabs--custom', curPreset === 'custom');
    }
    if (stageEl) {
      const baseSummary =
        curPreset === 'screenshot'
          ? t.exportPresetSummaryScreenshot
          : curPreset === 'whiteboard'
            ? t.exportPresetSummaryWhiteboard
            : t.exportPresetSummaryCustom;
      const darkSuffix = opts.darkMode
        ? `${runtime.prefs.lang === 'ja-JP' ? '・' : ' · '}${t.exportSummaryDarkTag}`
        : '';
      const fullSummary = `${baseSummary}${darkSuffix}`;
      stageEl.setAttribute('aria-label', fullSummary);
      stageEl.setAttribute('title', fullSummary);
      stageEl.classList.toggle('exq-exp-stage--transparent', !opts.background);
      stageEl.classList.toggle('exq-exp-stage--tight', !opts.padding);
      stageEl.classList.toggle('exq-exp-stage--dark', Boolean(opts.darkMode));
    }
    if (stageBadgeEl) {
      const badgeParts: string[] = [];
      if (curPreset === 'custom') badgeParts.push(t.exportPresetSummaryCustom);
      if (opts.darkMode) badgeParts.push(t.exportSummaryDarkTag);
      stageBadgeEl.textContent = badgeParts.join(runtime.prefs.lang === 'ja-JP' ? '・' : ' · ');
      stageBadgeEl.classList.toggle('exq-visible', badgeParts.length > 0);
    }
    for (const [key, setChecked] of switchUpdaters) {
      const rawOn = !!opts[key as keyof typeof opts];
      const on = key === 'background' ? !rawOn : rawOn;
      setChecked(on);
    }
    const curFmt = normalizeFormat(opts.format);
    for (const [fmt, btn] of formatBtnMap) {
      const active = curFmt === fmt;
      btn.classList.toggle('exq-active', active);
      btn.setAttribute('aria-checked', String(active));
    }
    if (advRoot && advToggleBtn) {
      advRoot.classList.toggle('exq-open', runtime.expAdvAccOpen);
      advToggleBtn.setAttribute('aria-expanded', String(runtime.expAdvAccOpen));
    }
  };

  acc = createAccordionSection({
    rootClass: 'exq-main-export-root',
    rootAttrs: { 'data-exq-export-settings': '1' },
    toggleAttr: 'data-exq-exp-acc-toggle',
    iconName: 'sliders',
    label: t.exportSettings,
    initialOpen: runtime.expAccOpen,
    onToggle: (nextOpen) => {
      runtime.expAccOpen = nextOpen;
      refresh();
    },
  });
  acc.root.addEventListener('click', (e) => e.stopPropagation());

  presetSegEl = el(
    'div',
    {
      class: 'exq-exp-preset-seg',
      role: 'radiogroup',
      'aria-label': t.exportPresetLabel,
    },
    el('div', { class: 'exq-exp-tab-indicator', 'aria-hidden': 'true' }),
  );
  for (const preset of ['screenshot', 'whiteboard'] as const) {
    const label = preset === 'screenshot' ? t.exportPresetScreenshot : t.exportPresetWhiteboard;
    const btn = el(
      'button',
      {
        type: 'button',
        role: 'radio',
        'aria-checked': 'false',
        class: 'exq-exp-preset-btn',
        'data-exq-exp-preset': preset,
        title: label,
      },
      label,
    );
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      runtime.prefs.exportOpts = applyExportPreset(runtime.prefs.exportOpts, preset);
      savePrefs(runtime.prefs);
      refresh();
    });
    presetBtnMap.set(preset, btn);
    presetSegEl.append(btn);
  }

  stageBadgeEl = el('span', { class: 'exq-exp-stage-badge', 'aria-hidden': 'true' });
  stageEl = el(
    'div',
    {
      class: 'exq-exp-stage',
      role: 'img',
      'data-exq-exp-summary': '1',
    },
    el('div', { class: 'exq-exp-sheet', 'aria-hidden': 'true' }),
    el(
      'div',
      { class: 'exq-exp-crop', 'aria-hidden': 'true' },
      el('span', { class: 'exq-exp-corner exq-exp-corner--tl' }),
      el('span', { class: 'exq-exp-corner exq-exp-corner--tr' }),
      el('span', { class: 'exq-exp-corner exq-exp-corner--bl' }),
      el('span', { class: 'exq-exp-corner exq-exp-corner--br' }),
    ),
    buildExportPreviewDiagramSvg(),
    stageBadgeEl,
  );

  const exportCard = el('div', { class: 'exq-exp-card' }, presetSegEl, stageEl);
  acc.nest.append(exportCard);

  const fmtSeg = el('div', { class: 'exq-scale-seg exq-fmt-seg', role: 'radiogroup', 'aria-label': t.exportFormat });
  for (const fmt of ['png', 'svg'] as const) {
    const b = el(
      'button',
      { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-exq-format': fmt },
      fmt.toUpperCase(),
    );
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      runtime.prefs.exportOpts.format = fmt;
      savePrefs(runtime.prefs);
      refresh();
    });
    formatBtnMap.set(fmt, b);
    fmtSeg.append(b);
  }
  acc.nest.append(el('div', { class: 'exq-scale-row' }, el('span', null, t.exportFormat), fmtSeg));

  advRoot = el('div', {
    class: `exq-exp-adv-root${runtime.expAdvAccOpen ? ' exq-open' : ''}`,
    'data-exq-exp-adv': '1',
  });
  advToggleBtn = el(
    'button',
    {
      type: 'button',
      class: 'exq-exp-adv-toggle',
      'data-exq-exp-adv-toggle': '1',
      'aria-expanded': String(runtime.expAdvAccOpen),
    },
    el('span', null, t.exportAdvancedSettings),
    el('span', { class: 'exq-exp-adv-chev' }, svgIcon('caret', 11, '0 0 12 12', 1.8)),
  );
  advToggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    runtime.expAdvAccOpen = !runtime.expAdvAccOpen;
    refresh();
  });
  const advNest = el('div', { class: 'exq-exp-adv-nest' });
  for (const def of EXPORT_TOGGLE_DEFS) {
    const { row, setChecked } = createSwitchRow({
      label: t[def.msgKey],
      optAttr: 'data-exq-exp-opt',
      optValue: def.key,
      onClick: () => {
        runtime.prefs.exportOpts[def.key] = !runtime.prefs.exportOpts[def.key];
        savePrefs(runtime.prefs);
        refresh();
      },
    });
    switchUpdaters.set(def.key, setChecked);
    advNest.append(row);
  }
  advRoot.append(advToggleBtn, advNest);
  acc.nest.append(advRoot);

  refresh();
  frag.append(acc.root);
  return frag;
}

export function syncMainMenu(root: ParentNode = document): boolean {
  const menu = root.querySelector(EXCALIDRAW_SELECTORS.mainMenuContainer);
  if (!menu) return false;

  const mounted = mainMenuSlot.get(menu);
  if (mounted && mounted.lang === runtime.prefs.lang && mounted.nodes.every((n) => n.isConnected)) {
    return false;
  }

  const anchor = menu.querySelector(testIdSelector(EXCALIDRAW_TESTIDS.imageExport));
  const anchorParent = anchor?.parentElement;
  if (!anchor || !anchorParent) return false;

  const frag = buildMainMenuExportBlock();
  const nodes = Array.from(frag.children);
  anchorParent.insertBefore(frag, anchor);
  mainMenuSlot.mount(menu, runtime.prefs.lang, nodes, {});
  return true;
}

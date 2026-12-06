import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resetMermaidDialogStateForTests,
  syncMermaidDialog,
} from '../annotator/quickAnnotator/mermaidDialog';
import { runtime } from '../annotator/quickAnnotator/runtime';
import { createDefaultPrefs } from '../services/storageBridge';

function buildMockTtdDialogDom(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'excalidraw';
  root.innerHTML = `
    <div class="Modal Dialog ttd-dialog">
      <div class="Modal__content">
        <div class="Island">
          <button type="button" class="Dialog__close">×</button>
          <div class="Dialog__content">
            <div class="ttd-dialog-tabs-root">
              <p class="dialog-mermaid-title">Mermaid を Excalidraw に変換</p>
              <div class="ttd-dialog-content">
                <div class="ttd-dialog-desc">Legacy description</div>
                <div class="ttd-dialog-panels">
                  <div class="ttd-dialog-panel">
                    <div class="ttd-dialog-input ttd-dialog-input--codemirror"></div>
                  </div>
                  <div class="ttd-dialog-panel">
                    <div class="ttd-dialog-output-wrapper">
                      <div class="ttd-dialog-output-canvas-content"><canvas></canvas></div>
                    </div>
                    <div class="ttd-dialog-panel-button-container">挿入</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.append(root);
  return root.querySelector<HTMLElement>('.Modal.Dialog.ttd-dialog')!;
}

describe('mermaidDialog enhancement', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    runtime.prefs = createDefaultPrefs('ja-JP');
    resetMermaidDialogStateForTests();
  });

  it('mounts controls idempotently on real TTDDialog structure and switches layout & fullscreen modes', () => {
    const dialog = buildMockTtdDialogDom();

    expect(syncMermaidDialog()).toBe(true);
    expect(syncMermaidDialog()).toBe(false);

    expect(dialog.classList.contains('exq-ttd-enhanced')).toBe(true);
    expect(dialog.querySelector('.exq-ttd-title')?.textContent).toBe('Mermaid図を挿入');
    expect(dialog.dataset.exqTtdMode).toBe('split-h');
    const splitter = dialog.querySelector<HTMLElement>('[data-exq-ttd-splitter="1"]')!;
    expect(splitter.getAttribute('aria-orientation')).toBe('vertical');

    // Switch to stacked (vertical split), code, preview
    const splitVBtn = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-mode="split-v"]')!;
    splitVBtn.click();
    expect(dialog.dataset.exqTtdMode).toBe('split-v');
    expect(splitVBtn.getAttribute('aria-pressed')).toBe('true');
    expect(splitter.getAttribute('aria-orientation')).toBe('horizontal');

    const codeBtn = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-mode="code"]')!;
    codeBtn.click();
    expect(dialog.dataset.exqTtdMode).toBe('code');

    const previewBtn = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-mode="preview"]')!;
    previewBtn.click();
    expect(dialog.dataset.exqTtdMode).toBe('preview');

    // Toggle fullscreen
    const fsBtn = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-fullscreen="1"]')!;
    fsBtn.click();
    expect(dialog.classList.contains('exq-ttd-fullscreen')).toBe(true);
    expect(fsBtn.getAttribute('aria-pressed')).toBe('true');
    fsBtn.click();
    expect(dialog.classList.contains('exq-ttd-fullscreen')).toBe(false);
  });

  it('toggles supported-types popover and closes it on outside pointerdown or Escape', () => {
    const dialog = buildMockTtdDialogDom();
    syncMermaidDialog();

    const infoBtn = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-info-btn="1"]')!;
    const popover = dialog.querySelector<HTMLElement>('[data-exq-ttd-info-popover="1"]')!;
    expect(popover.hidden).toBe(true);

    infoBtn.click();
    expect(popover.hidden).toBe(false);
    expect(infoBtn.getAttribute('aria-expanded')).toBe('true');

    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    expect(popover.hidden).toBe(true);
    expect(infoBtn.getAttribute('aria-expanded')).toBe('false');

    infoBtn.click();
    expect(popover.hidden).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(popover.hidden).toBe(true);
  });

  it('cleans up document event listeners when dialog unmounts', () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    buildMockTtdDialogDom();
    expect(syncMermaidDialog()).toBe(true);

    document.body.innerHTML = '';
    expect(syncMermaidDialog()).toBe(false);

    const removedTypes = removeSpy.mock.calls.map((c) => c[0]);
    expect(removedTypes).toContain('pointerdown');
    expect(removedTypes).toContain('keydown');
    removeSpy.mockRestore();
  });

  it('updates split ratio via splitter drag, ends on lostpointercapture, and resets on double-click', () => {
    const dialog = buildMockTtdDialogDom();
    syncMermaidDialog();

    const panels = dialog.querySelector<HTMLElement>('.ttd-dialog-panels')!;
    panels.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1000, height: 600, right: 1000, bottom: 600, x: 0, y: 0, toJSON: () => {} }) as DOMRect;

    const splitter = dialog.querySelector<HTMLElement>('[data-exq-ttd-splitter="1"]')!;
    splitter.dispatchEvent(new MouseEvent('pointerdown', { button: 0, clientX: 440, bubbles: true }));
    splitter.dispatchEvent(new MouseEvent('pointermove', { clientX: 600, bubbles: true }));
    splitter.dispatchEvent(new Event('lostpointercapture'));
    expect(dialog.style.getPropertyValue('--exq-ttd-split-h')).toBe('60%');
    expect(splitter.classList.contains('exq-dragging')).toBe(false);

    // Further move after lostpointercapture should be ignored
    splitter.dispatchEvent(new MouseEvent('pointermove', { clientX: 700, bubbles: true }));
    expect(dialog.style.getPropertyValue('--exq-ttd-split-h')).toBe('60%');

    splitter.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(dialog.style.getPropertyValue('--exq-ttd-split-h')).toBe('44%');
  });

  it('supports preview drag-to-pan, layout-based canvas zoom without CSS scale, and ignores pan when error overlay is shown', () => {
    const dialog = buildMockTtdDialogDom();
    const wrapper = dialog.querySelector<HTMLElement>('.ttd-dialog-output-wrapper')!;
    const canvasContent = dialog.querySelector<HTMLElement>('.ttd-dialog-output-canvas-content')!;
    const canvas = canvasContent.querySelector<HTMLCanvasElement>('canvas')!;

    // Simulate a 2x-rendered 2000x1600 canvas inside a 400x600 preview pane
    canvas.width = 2000;
    canvas.height = 1600;
    Object.defineProperty(wrapper, 'clientWidth', { value: 400, configurable: true });
    Object.defineProperty(wrapper, 'clientHeight', { value: 600, configurable: true });

    syncMermaidDialog();

    const zoomIn = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-zoom="in"]')!;
    const zoomReset = dialog.querySelector<HTMLButtonElement>('[data-exq-ttd-zoom="reset"]')!;

    // Initial fit: intrinsic 1000x800 scaled by 0.4 -> 400x320
    expect(canvas.classList.contains('exq-ttd-sized-canvas')).toBe(true);
    expect(canvas.style.width).toBe('400px');
    expect(canvas.style.height).toBe('320px');
    expect(canvasContent.style.transform).toBe('');

    // Drag to pan (translate only, no CSS scale)
    wrapper.dispatchEvent(new MouseEvent('pointerdown', { button: 0, clientX: 100, clientY: 100, bubbles: true }));
    wrapper.dispatchEvent(new MouseEvent('pointermove', { clientX: 140, clientY: 125, bubbles: true }));
    wrapper.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(canvasContent.style.transform).toBe('translate(40px, 25px)');

    // Zoom in updates canvas CSS width/height directly without adding CSS scale()
    zoomIn.click();
    expect(zoomReset.textContent).toBe('120%');
    expect(canvas.style.width).toBe('480px');
    expect(canvas.style.height).toBe('384px');
    expect(canvasContent.style.transform).toBe('translate(40px, 25px)');

    zoomReset.click();
    expect(zoomReset.textContent).toBe('100%');
    expect(canvas.style.width).toBe('400px');
    expect(canvas.style.height).toBe('320px');
    expect(canvasContent.style.transform).toBe('');

    // Error overlay disables panning
    const errDiv = document.createElement('div');
    errDiv.className = 'ttd-dialog-output-error';
    wrapper.append(errDiv);
    wrapper.dispatchEvent(new MouseEvent('pointerdown', { button: 0, clientX: 100, clientY: 100, bubbles: true }));
    wrapper.dispatchEvent(new MouseEvent('pointermove', { clientX: 200, clientY: 200, bubbles: true }));
    wrapper.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(canvasContent.style.transform).toBe('');
  });
});

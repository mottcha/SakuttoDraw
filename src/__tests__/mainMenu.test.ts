import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@excalidraw/excalidraw', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@excalidraw/excalidraw')>();
  const MainMenuItem = ({
    icon,
    children,
    onSelect,
    ...rest
  }: {
    icon?: ReactNode;
    children: ReactNode;
    onSelect?: (e: Event) => void;
    [k: string]: unknown;
  }) =>
    createElement(
      'button',
      {
        type: 'button',
        className: 'dropdown-menu-item-base dropdown-menu-item',
        ...rest,
        onClick: () => onSelect?.(new Event('select')),
      },
      icon && createElement('div', { className: 'dropdown-menu-item__icon' }, icon),
      createElement(
        'div',
        { className: 'dropdown-menu-item__text' },
        createElement(
          'span',
          { style: { textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' } },
          children,
        ),
      ),
    );
  const Sub = Object.assign(
    ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    {
      Trigger: ({ children }: { children: ReactNode }) => createElement('button', { type: 'button' }, children),
      Content: ({ children }: { children: ReactNode }) => createElement('div', null, children),
    },
  );
  const MainMenu = Object.assign(
    ({ children }: { children?: ReactNode }) =>
      createElement('div', { className: 'dropdown-menu' }, children),
    {
      Item: MainMenuItem,
      ItemCustom: ({ children, className }: { children: ReactNode; className?: string }) =>
        createElement('div', { className }, children),
      Separator: () => createElement('hr'),
      Sub,
      DefaultItems: {
        LoadScene: () => createElement('button', { type: 'button', 'data-testid': 'load-scene' }, 'Open'),
        SaveToActiveFile: () => createElement('button', { type: 'button' }, 'Save'),
        SaveAsImage: () => createElement('button', { type: 'button', 'data-testid': 'image-export-button' }, 'SaveImage'),
        Preferences: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
        ToggleTheme: () => createElement('button', { type: 'button' }, 'Theme'),
      },
    },
  );
  return { ...actual, MainMenu };
});

import * as actions from '../annotator/quickAnnotator/actions';
import { applyLanguage, runtime } from '../annotator/quickAnnotator/runtime';
import { SakuttoMainMenu } from '../components/SakuttoMainMenu';
import { loadPrefs } from '../services/storageBridge';
import { resetDomAndRuntime } from './testHelpers';

describe('SakuttoMainMenu restore previous canvas item', () => {
  beforeEach(() => {
    resetDomAndRuntime();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const baseProps = {
    lang: 'ja-JP' as const,
    themeMode: 'light' as const,
    prefState: {
      boxSelectionMode: 'overlap' as const,
      inputDevice: 'trackpad' as const,
      stylesPanelMode: 'auto' as const,
      quickSaveMode: 'direct' as const,
      zenModeEnabled: false,
      viewModeEnabled: false,
    },
    onThemeChange: vi.fn(),
    onStylesPanelModeChange: vi.fn(),
    onQuickSaveModeChange: vi.fn(),
  };

  it('hides restore item when resetBackupMeta is null and renders two-line metadata with delete button when present', async () => {
    const restoreSpy = vi.spyOn(actions, 'runRestorePreviousCanvas').mockResolvedValue({
      ok: true,
      swapped: false,
      backupMetaAfter: null,
    });
    const deleteSpy = vi
      .spyOn(actions, 'runDeletePreviousCanvasBackup')
      .mockResolvedValue(true);

    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(SakuttoMainMenu, { ...baseProps, resetBackupMeta: null }));
      });
      expect(host.querySelector('[data-exq-main-action="restore-previous-canvas"]')).toBeNull();
      expect(host.querySelector('[data-exq-main-action="delete-previous-canvas-backup"]')).toBeNull();

      const now = new Date();
      const todayTs = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        15,
        42,
      ).getTime();

      await act(async () => {
        root.render(
          createElement(SakuttoMainMenu, {
            ...baseProps,
            resetBackupMeta: { savedAt: todayTs, elementCount: 8 },
          }),
        );
      });

      const restoreBtn = host.querySelector<HTMLButtonElement>(
        '[data-exq-main-action="restore-previous-canvas"]',
      );
      const deleteBtn = host.querySelector<HTMLButtonElement>(
        '[data-exq-main-action="delete-previous-canvas-backup"]',
      );
      expect(restoreBtn).toBeTruthy();
      expect(deleteBtn).toBeTruthy();
      expect(deleteBtn?.getAttribute('aria-label')).toBe('直前のキャンバスの記録を削除');
      expect(restoreBtn?.querySelector('.exq-main-restore-label')?.textContent).toBe(
        '直前のキャンバスに戻す',
      );
      expect(restoreBtn?.querySelector('.exq-main-restore-meta')?.textContent).toBe(
        '15:42・8要素',
      );

      // Clicking delete triggers runDeletePreviousCanvasBackup without triggering restore
      await act(async () => {
        deleteBtn?.click();
      });
      expect(deleteSpy).toHaveBeenCalledTimes(1);
      expect(restoreSpy).not.toHaveBeenCalled();

      // Clicking restore triggers runRestorePreviousCanvas
      await act(async () => {
        restoreBtn?.click();
      });
      expect(restoreSpy).toHaveBeenCalledTimes(1);

      // Cross-day timestamp formats as M/D HH:MM
      const prevDayTs = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 1,
        9,
        5,
      ).getTime();
      const expectedDate = new Date(prevDayTs);
      const expectedMd = `${expectedDate.getMonth() + 1}/${expectedDate.getDate()} 09:05`;
      await act(async () => {
        root.render(
          createElement(SakuttoMainMenu, {
            ...baseProps,
            resetBackupMeta: { savedAt: prevDayTs, elementCount: 3 },
          }),
        );
      });
      expect(restoreBtn?.querySelector('.exq-main-restore-meta')?.textContent).toBe(
        `${expectedMd}・3要素`,
      );
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it('renders build version footer at the bottom and moves theme/language into Preferences panel', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(SakuttoMainMenu, { ...baseProps, resetBackupMeta: null }));
      });

      const versionFooter = host.querySelector<HTMLElement>('[data-exq-app-version="1"]');
      expect(versionFooter).toBeTruthy();
      const hashText = versionFooter?.querySelector('.exq-main-version-hash')?.textContent?.trim();
      const dateText = versionFooter?.querySelector('.exq-main-version-date')?.textContent?.trim();
      expect(hashText).toBeTruthy();
      expect(dateText).toMatch(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/);

      // Theme & language live inside PreferencesVisualPanel, not directly at MainMenu root
      const prefPanel = host.querySelector('[data-exq-pref-panel="1"]');
      expect(prefPanel?.querySelector('[data-exq-pref-theme="light"]')).toBeTruthy();
      expect(prefPanel?.querySelector('[data-exq-lang-select="1"]')).toBeTruthy();
      expect(host.querySelector('.exq-main-lang-item')).toBeNull();
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it('renders localized export actions and triggers runInstantExport with expected arguments', async () => {
    const runExportSpy = vi
      .spyOn(actions, 'runInstantExport')
      .mockResolvedValue({ ok: true, mode: 'save', format: 'png' });

    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(SakuttoMainMenu, { ...baseProps, resetBackupMeta: null }));
      });

      const saveBtn = host.querySelector<HTMLButtonElement>('[data-exq-main-action="png"]');
      const copyBtn = host.querySelector<HTMLButtonElement>('[data-exq-main-action="copy"]');
      expect(saveBtn?.textContent).toBe('名前を付けて画像を保存...');
      expect(copyBtn?.textContent).toBe('クリップボードにコピー');
      expect(host.querySelector('[data-testid="image-export-button"]')).toBeNull();

      await act(async () => {
        saveBtn?.click();
      });
      expect(runExportSpy).toHaveBeenCalledWith('save', null, { showSaveDialog: true });

      await act(async () => {
        copyBtn?.click();
      });
      expect(runExportSpy).toHaveBeenCalledWith('copy');

      await act(async () => {
        root.render(
          createElement(SakuttoMainMenu, { ...baseProps, lang: 'en', resetBackupMeta: null }),
        );
      });
      expect(host.querySelector('[data-exq-main-action="png"]')?.textContent).toBe('Save image as...');
      expect(host.querySelector('[data-exq-main-action="copy"]')?.textContent).toBe('Copy to clipboard');
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it('renders screenshot/whiteboard presets, format switcher, collapsible advanced settings, and persists open state across remounts', async () => {
    applyLanguage('ja-JP');

    const host = document.createElement('div');
    document.body.append(host);
    let root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(SakuttoMainMenu, { ...baseProps, resetBackupMeta: null }));
      });

      const accRoot = host.querySelector<HTMLElement>('[data-exq-export-settings="1"]')!;
      const accToggle = host.querySelector<HTMLButtonElement>('[data-exq-exp-acc-toggle="1"]')!;
      const ssBtn = host.querySelector<HTMLButtonElement>('[data-exq-exp-preset="screenshot"]')!;
      const wbBtn = host.querySelector<HTMLButtonElement>('[data-exq-exp-preset="whiteboard"]')!;
      const summaryEl = host.querySelector<HTMLElement>('[data-exq-exp-summary="1"]')!;
      const advRoot = host.querySelector<HTMLElement>('[data-exq-exp-adv="1"]')!;
      const advToggle = host.querySelector<HTMLButtonElement>('[data-exq-exp-adv-toggle="1"]')!;
      const bgSwitch = host.querySelector<HTMLButtonElement>('[data-exq-exp-opt="background"]')!;
      const padSwitch = host.querySelector<HTMLButtonElement>('[data-exq-exp-opt="padding"]')!;
      const darkSwitch = host.querySelector<HTMLButtonElement>('[data-exq-exp-opt="darkMode"]')!;
      const svgBtn = host.querySelector<HTMLButtonElement>('[data-exq-format="svg"]')!;

      expect(host.querySelector('[data-exq-scale]')).toBeNull();
      expect(accRoot.classList.contains('exq-acc-open')).toBe(false);
      expect(accToggle.getAttribute('aria-expanded')).toBe('false');
      expect(ssBtn.textContent).toBe('スクショ');
      expect(wbBtn.textContent).toBe('図解');
      expect(ssBtn.classList.contains('exq-active')).toBe(true);
      expect(ssBtn.getAttribute('aria-checked')).toBe('true');
      expect(wbBtn.classList.contains('exq-active')).toBe(false);
      expect(summaryEl.getAttribute('aria-label')).toBe('背景透過・余白なし');
      expect(summaryEl.classList.contains('exq-exp-stage--transparent')).toBe(true);
      expect(summaryEl.classList.contains('exq-exp-stage--tight')).toBe(true);
      expect(summaryEl.classList.contains('exq-exp-stage--dark')).toBe(false);
      expect(summaryEl.querySelector('.exq-exp-stage-badge')?.classList.contains('exq-visible')).toBe(false);
      expect(advRoot.classList.contains('exq-open')).toBe(false);
      expect(advToggle.getAttribute('aria-expanded')).toBe('false');

      // Transparent background switch is ON by default (background: false) and padding is OFF
      expect(bgSwitch.classList.contains('exq-on')).toBe(true);
      expect(bgSwitch.getAttribute('aria-checked')).toBe('true');
      expect(padSwitch.classList.contains('exq-on')).toBe(false);
      expect(bgSwitch.getAttribute('role')).toBe('switch');
      expect(bgSwitch.getAttribute('aria-label')).toBe('背景の透明化');
      expect(padSwitch.getAttribute('aria-label')).toBe('余白を追加');

      // Open main accordion & switch to Whiteboard preset
      await act(async () => {
        accToggle.click();
        wbBtn.click();
      });
      expect(accRoot.classList.contains('exq-acc-open')).toBe(true);
      expect(accToggle.getAttribute('aria-expanded')).toBe('true');
      expect(runtime.prefs.exportOpts.background).toBe(true);
      expect(runtime.prefs.exportOpts.padding).toBe(true);
      expect(wbBtn.classList.contains('exq-active')).toBe(true);
      expect(ssBtn.classList.contains('exq-active')).toBe(false);
      expect(bgSwitch.classList.contains('exq-on')).toBe(false);
      expect(padSwitch.classList.contains('exq-on')).toBe(true);
      expect(summaryEl.getAttribute('aria-label')).toBe('背景あり・余白あり');
      expect(summaryEl.classList.contains('exq-exp-stage--transparent')).toBe(false);
      expect(summaryEl.classList.contains('exq-exp-stage--tight')).toBe(false);

      // Open advanced settings and customize padding -> transitions to custom
      await act(async () => {
        advToggle.click();
        padSwitch.click();
      });
      expect(advRoot.classList.contains('exq-open')).toBe(true);
      expect(advToggle.getAttribute('aria-expanded')).toBe('true');
      expect(runtime.prefs.exportOpts.padding).toBe(false);
      expect(ssBtn.classList.contains('exq-active')).toBe(false);
      expect(wbBtn.classList.contains('exq-active')).toBe(false);
      expect(summaryEl.getAttribute('aria-label')).toBe('カスタム設定');
      expect(summaryEl.classList.contains('exq-exp-stage--transparent')).toBe(false);
      expect(summaryEl.classList.contains('exq-exp-stage--tight')).toBe(true);
      expect(summaryEl.querySelector('.exq-exp-stage-badge')?.classList.contains('exq-visible')).toBe(true);
      expect(summaryEl.querySelector('.exq-exp-stage-badge')?.textContent).toBe('カスタム設定');

      // Enable dark mode & switch format to SVG
      await act(async () => {
        darkSwitch.click();
        svgBtn.click();
      });
      expect(summaryEl.getAttribute('aria-label')).toBe('カスタム設定・ダーク');
      expect(summaryEl.classList.contains('exq-exp-stage--dark')).toBe(true);
      expect(summaryEl.querySelector('.exq-exp-stage-badge')?.textContent).toBe('カスタム設定・ダーク');
      expect(loadPrefs(localStorage).exportOpts.format).toBe('svg');
      expect(loadPrefs(localStorage).exportOpts.darkMode).toBe(true);

      // Language switch updates localized labels & visual stage summary
      await act(async () => {
        root.render(
          createElement(SakuttoMainMenu, { ...baseProps, lang: 'en', resetBackupMeta: null }),
        );
      });
      expect(host.querySelector('[data-exq-exp-preset="screenshot"]')?.textContent).toBe('Screenshot');
      expect(host.querySelector('[data-exq-exp-preset="whiteboard"]')?.textContent).toBe('Canvas');
      expect(host.querySelector('[data-exq-exp-summary="1"]')?.getAttribute('aria-label')).toBe(
        'Custom settings · Dark',
      );
      expect(host.querySelector('.exq-exp-stage-badge')?.textContent).toBe('Custom settings · Dark');

      // Unmount and remount (simulating menu close & reopen) preserves accordion open states
      await act(async () => {
        root.unmount();
      });
      root = createRoot(host);
      await act(async () => {
        root.render(
          createElement(SakuttoMainMenu, { ...baseProps, lang: 'en', resetBackupMeta: null }),
        );
      });
      expect(host.querySelector('[data-exq-export-settings="1"]')?.classList.contains('exq-acc-open')).toBe(true);
      expect(host.querySelector('[data-exq-exp-adv="1"]')?.classList.contains('exq-open')).toBe(true);
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });

  it('shows redact inline notice in export settings only when SVG format is active', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(SakuttoMainMenu, { ...baseProps, resetBackupMeta: null }));
      });

      // Default: PNG -> notice is not rendered
      expect(host.querySelector('[data-exq-exp-redact-note="svg"]')).toBeNull();

      // Switch to SVG -> SVG notice appears
      const svgBtn = host.querySelector('[data-exq-format="svg"]') as HTMLButtonElement;
      const pngBtn = host.querySelector('[data-exq-format="png"]') as HTMLButtonElement;

      await act(async () => {
        svgBtn.click();
      });
      expect(host.querySelector('[data-exq-exp-redact-note="svg"]')).not.toBeNull();

      // Switch back to PNG -> notice disappears
      await act(async () => {
        pngBtn.click();
      });
      expect(host.querySelector('[data-exq-exp-redact-note="svg"]')).toBeNull();
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });
});

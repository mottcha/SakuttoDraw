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
import { SakuttoMainMenu } from '../components/SakuttoMainMenu';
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
    onStylesPanelModeChange: vi.fn(),
    onQuickSaveModeChange: vi.fn(),
  };

  it('hides restore item when resetBackupMeta is null and renders two-line metadata when present', async () => {
    const restoreSpy = vi.spyOn(actions, 'runRestorePreviousCanvas').mockResolvedValue({
      ok: true,
      swapped: false,
      backupMetaAfter: null,
    });

    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(SakuttoMainMenu, { ...baseProps, resetBackupMeta: null }));
      });
      expect(host.querySelector('[data-exq-main-action="restore-previous-canvas"]')).toBeNull();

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
      expect(restoreBtn).toBeTruthy();
      expect(restoreBtn?.querySelector('.exq-main-restore-label')?.textContent).toBe(
        '以前のキャンバスに戻す',
      );
      expect(restoreBtn?.querySelector('.exq-main-restore-meta')?.textContent).toBe(
        '15:42 · 8要素',
      );

      // Clicking triggers runRestorePreviousCanvas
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
        `${expectedMd} · 3要素`,
      );
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  });
});

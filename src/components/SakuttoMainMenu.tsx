import { MainMenu } from '@excalidraw/excalidraw';
import type {
  AppLang,
  CanvasBackupMetadata,
  QuickSaveModePref,
  StylesPanelPref,
  ThemeMode,
} from '../types/annotator';
import {
  runDeletePreviousCanvasBackup,
  runDirectDiskSave,
  runInstantExport,
  runRestorePreviousCanvas,
} from '../annotator/quickAnnotator/actions';
import { formatBackupTimestamp, formatBuildTimestamp, getMessages } from '../i18n/messages';
import { CustomSettingsVisualPanel } from './CustomSettingsPanel';
import { FontSettingsPanel } from './FontSettingsPanel';
import { Icon } from './Icon';
import { MainMenuExportSettings } from './MainMenuExportSettings';
import {
  type PreferencesLiveState,
  PreferencesVisualPanel,
} from './PreferencesPanel';
import { closeExcalidrawMainMenu } from './useOutsideDismiss';

const APP_COMMIT_HASH =
  typeof __APP_COMMIT_HASH__ === 'string' && __APP_COMMIT_HASH__ ? __APP_COMMIT_HASH__ : 'dev';
const APP_COMMIT_DATE_ISO =
  typeof __APP_COMMIT_DATE__ === 'string' && __APP_COMMIT_DATE__ ? __APP_COMMIT_DATE__ : '';

export interface SakuttoMainMenuProps {
  lang: AppLang;
  themeMode: ThemeMode;
  prefState: PreferencesLiveState;
  resetBackupMeta: CanvasBackupMetadata | null;
  onThemeChange: (mode: ThemeMode) => void;
  onStylesPanelModeChange: (mode: StylesPanelPref) => void;
  onQuickSaveModeChange: (mode: QuickSaveModePref) => void;
  onOpenLicenseModal?: () => void;
}

export function SakuttoMainMenu({
  lang,
  themeMode,
  prefState,
  resetBackupMeta,
  onThemeChange,
  onStylesPanelModeChange,
  onQuickSaveModeChange,
  onOpenLicenseModal,
}: SakuttoMainMenuProps) {
  const t = getMessages(lang);
  const restoreMetaText = resetBackupMeta
    ? t.formatBackupMetaLabel(
        formatBackupTimestamp(resetBackupMeta.savedAt, lang),
        resetBackupMeta.elementCount,
      )
    : '';
  const buildDateText = APP_COMMIT_DATE_ISO ? formatBuildTimestamp(APP_COMMIT_DATE_ISO) : '';

  return (
    <MainMenu>
      <MainMenu.DefaultItems.LoadScene />
      {resetBackupMeta && (
        <MainMenu.ItemCustom className="exq-main-restore-item">
          <div className="exq-main-restore-row">
            <button
              type="button"
              className="dropdown-menu-item-base dropdown-menu-item exq-main-restore-btn"
              data-exq-main-action="restore-previous-canvas"
              title={`${t.restorePreviousCanvas} (${restoreMetaText})`}
              onClick={() => {
                closeExcalidrawMainMenu();
                void runRestorePreviousCanvas();
              }}
            >
              <div className="dropdown-menu-item__icon" aria-hidden="true">
                <Icon name="restoreCanvas" size={16} strokeWidth={1.5} />
              </div>
              <div className="dropdown-menu-item__text">
                <span>
                  <span className="exq-main-restore-label">{t.restorePreviousCanvas}</span>
                  <span className="exq-main-restore-meta">{restoreMetaText}</span>
                </span>
              </div>
            </button>
            <button
              type="button"
              className="exq-main-restore-delete-btn"
              data-exq-main-action="delete-previous-canvas-backup"
              title={t.deletePreviousCanvasBackup}
              aria-label={t.deletePreviousCanvasBackup}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void runDeletePreviousCanvasBackup(e.currentTarget);
              }}
            >
              <Icon name="reset" size={14} strokeWidth={1.7} />
            </button>
          </div>
        </MainMenu.ItemCustom>
      )}
      <MainMenu.DefaultItems.SaveToActiveFile />
      <MainMenu.Item
        icon={<Icon name="download" size={16} strokeWidth={1.5} />}
        data-exq-main-action="save-project"
        onSelect={() => {
          void runDirectDiskSave();
        }}
      >
        {t.saveProjectAs}
      </MainMenu.Item>
      <MainMenu.Separator />
      <MainMenu.Item
        icon={<Icon name="imgSave" size={16} strokeWidth={1.5} />}
        className="exq-main-export-action"
        data-exq-main-action="png"
        onSelect={() => {
          void runInstantExport('save', null, { showSaveDialog: true });
        }}
      >
        {t.saveImageAs}
      </MainMenu.Item>
      <MainMenu.Item
        icon={<Icon name="copy" size={16} strokeWidth={1.5} />}
        className="exq-main-export-action"
        data-exq-main-action="copy"
        onSelect={() => {
          void runInstantExport('copy');
        }}
      >
        {t.copyToClipboard}
      </MainMenu.Item>
      <MainMenu.ItemCustom className="exq-main-export-item">
        <MainMenuExportSettings lang={lang} />
      </MainMenu.ItemCustom>
      <MainMenu.Separator />
      <MainMenu.DefaultItems.Preferences>
        <PreferencesVisualPanel
          lang={lang}
          themeMode={themeMode}
          prefState={prefState}
          onThemeChange={onThemeChange}
          onStylesPanelModeChange={onStylesPanelModeChange}
          onQuickSaveModeChange={onQuickSaveModeChange}
        />
      </MainMenu.DefaultItems.Preferences>
      <MainMenu.Sub>
        <MainMenu.Sub.Trigger
          icon={<Icon name="sliders" size={16} strokeWidth={1.5} />}
          className="exq-custom-settings-trigger"
        >
          {t.customSettings}
        </MainMenu.Sub.Trigger>
        <MainMenu.Sub.Content className="exq-custom-settings-submenu">
          <CustomSettingsVisualPanel lang={lang} />
        </MainMenu.Sub.Content>
      </MainMenu.Sub>
      <MainMenu.Sub>
        <MainMenu.Sub.Trigger
          icon={<Icon name="fontSettings" size={16} strokeWidth={1.5} />}
          className="exq-font-settings-trigger"
        >
          {t.fontSettings}
        </MainMenu.Sub.Trigger>
        <MainMenu.Sub.Content className="exq-font-settings-submenu">
          <FontSettingsPanel lang={lang} onOpenLicenseModal={onOpenLicenseModal} />
        </MainMenu.Sub.Content>
      </MainMenu.Sub>
      <MainMenu.ItemCustom className="exq-main-version-item">
        <div
          className="exq-main-version-footer"
          data-exq-app-version="1"
          title={buildDateText ? `${APP_COMMIT_HASH} (${buildDateText})` : APP_COMMIT_HASH}
        >
          <span className="exq-main-version-hash">{APP_COMMIT_HASH}</span>
          {buildDateText && <span className="exq-main-version-date">{buildDateText}</span>}
        </div>
      </MainMenu.ItemCustom>
    </MainMenu>
  );
}

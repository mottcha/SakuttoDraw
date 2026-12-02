import { MainMenu } from '@excalidraw/excalidraw';
import type {
  AppLang,
  CanvasBackupMetadata,
  QuickSaveModePref,
  StylesPanelPref,
  ThemeMode,
} from '../types/annotator';
import {
  runDirectDiskSave,
  runInstantExport,
  runRestorePreviousCanvas,
} from '../annotator/quickAnnotator/actions';
import { applyLanguage } from '../annotator/quickAnnotator/runtime';
import { formatBackupTimestamp, getMessages, SUPPORTED_LANGS } from '../i18n/messages';
import { CustomSettingsVisualPanel } from './CustomSettingsPanel';
import { FontSettingsPanel } from './FontSettingsPanel';
import { Icon } from './Icon';
import { MainMenuExportSettings } from './MainMenuExportSettings';
import {
  type PreferencesLiveState,
  PreferencesVisualPanel,
} from './PreferencesPanel';

export interface SakuttoMainMenuProps {
  lang: AppLang;
  themeMode: ThemeMode;
  prefState: PreferencesLiveState;
  resetBackupMeta: CanvasBackupMetadata | null;
  onStylesPanelModeChange: (mode: StylesPanelPref) => void;
  onQuickSaveModeChange: (mode: QuickSaveModePref) => void;
  onOpenLicenseModal?: () => void;
}

export function SakuttoMainMenu({
  lang,
  themeMode,
  prefState,
  resetBackupMeta,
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

  return (
    <MainMenu>
      <MainMenu.DefaultItems.LoadScene />
      {resetBackupMeta && (
        <MainMenu.Item
          icon={<Icon name="restoreCanvas" size={16} strokeWidth={1.5} />}
          data-exq-main-action="restore-previous-canvas"
          title={`${t.restorePreviousCanvas} (${restoreMetaText})`}
          onSelect={() => {
            void runRestorePreviousCanvas();
          }}
        >
          <span className="exq-main-restore-label">{t.restorePreviousCanvas}</span>
          <span className="exq-main-restore-meta">{restoreMetaText}</span>
        </MainMenu.Item>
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
          prefState={prefState}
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
      <MainMenu.DefaultItems.ToggleTheme
        allowSystemTheme={true}
        theme={themeMode}
      />
      <MainMenu.ItemCustom className="exq-main-lang-item">
        <select
          className="dropdown-select dropdown-select__language exq-main-lang-select"
          data-exq-lang-select="1"
          aria-label={t.languageLabel}
          value={lang}
          onChange={(e) => {
            applyLanguage(e.target.value as AppLang);
          }}
        >
          {SUPPORTED_LANGS.map((item) => (
            <option key={item.code} value={item.code}>
              {item.nativeLabel}
            </option>
          ))}
        </select>
      </MainMenu.ItemCustom>
    </MainMenu>
  );
}

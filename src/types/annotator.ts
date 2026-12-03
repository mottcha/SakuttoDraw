import type { BinaryFiles } from '@excalidraw/excalidraw/types';
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types';

export type AppLang = 'en' | 'ja-JP' | 'ko-KR' | 'zh-CN' | 'zh-TW';
export type FontProfile = 'default' | 'ja' | 'ko' | 'zh-CN' | 'zh-TW';
export type ThemeMode = 'light' | 'dark' | 'system';

export type ExportFormat = 'png' | 'svg';
export type ExportImageFormat = ExportFormat | 'webp';
export type ExportPreset = 'screenshot' | 'whiteboard' | 'custom';

export interface ExportOpts {
  onlySelected: boolean;
  background: boolean;
  darkMode: boolean;
  embedScene: boolean;
  padding: boolean;
  format: ExportFormat;
}

export type BoxSelectionPref = 'overlap' | 'contain';
export type InputDevicePref = 'trackpad' | 'mouse';
export type StylesPanelPref = 'auto' | 'compact' | 'full';
export type QuickSaveModePref = 'direct' | 'dialog';

export interface RedactOpts {
  color: string;
}

export interface QuickOpts {
  autoResetOnOpen: boolean;
  saveResetBackup: boolean;
  defaultPenColor: string;
  textAutoResize: boolean;
  fastLoadSave: boolean;
  modernContextMenu: boolean;
}

export interface CanvasBackupMetadata {
  savedAt: number;
  elementCount: number;
}

export interface CanvasBackupViewport {
  scrollX: number;
  scrollY: number;
  zoomValue: number;
}

export interface CanvasBackupAppState {
  viewBackgroundColor: string;
  gridSize: number | null;
  gridStep: number;
  gridModeEnabled: boolean;
  name: string | null;
  viewport?: CanvasBackupViewport;
}

export interface CanvasBackupSnapshot {
  version: 1;
  savedAt: number;
  elementCount: number;
  elements: ExcalidrawElement[];
  appState: CanvasBackupAppState;
  files: BinaryFiles;
}

export interface Prefs {
  lang: AppLang;
  themeMode: ThemeMode;
  boxSelectionMode: BoxSelectionPref;
  inputDevice: InputDevicePref;
  stylesPanelMode: StylesPanelPref;
  quickSaveMode: QuickSaveModePref;
  preferredFontProfile: FontProfile | null;
  preferJpFont: boolean | null;
  codeLigatures: boolean;
  exportOpts: ExportOpts;
  quickOpts: QuickOpts;
  redactOpts: RedactOpts;
}

export type CjkLang =
  | 'ja'
  | 'jaStandard'
  | 'jaPop'
  | 'jaCode'
  | 'koHand'
  | 'koStandard'
  | 'koPop'
  | 'koCode'
  | 'zhCnStandard'
  | 'zhCnPop'
  | 'zhCnCode'
  | 'zhTwHand'
  | 'zhTwStandard'
  | 'zhTwPop'
  | 'zhTwCode'
  | 'ko'
  | 'zh';
export type CjkSetStatus = 'uninstalled' | 'downloading' | 'deleting' | 'installed';

export interface CjkFontSetMeta {
  files: string[];
  totalBytes: number;
}

export interface CjkFontManifest {
  sets: Record<CjkLang, CjkFontSetMeta>;
}

export interface JpFontChunkRef {
  file: string;
  rangeIndex?: number;
  unicodeRange?: string;
}

export interface FontPackManifest {
  chunks: JpFontChunkRef[];
}

export interface LangFontProfileManifest {
  hand?: FontPackManifest;
  standard?: FontPackManifest;
  pop?: FontPackManifest;
  code?: FontPackManifest;
  codeLgLatin?: JpFontChunkRef;
}

export interface JpFontManifest {
  ranges?: string[];
  chunks: JpFontChunkRef[];
  bizUdpGothic?: FontPackManifest;
  mochiyPop?: FontPackManifest;
  sakuttoCode?: FontPackManifest;
  sakuttoCodeLgLatin?: JpFontChunkRef;
  comicShannsMono500?: FontPackManifest;
  cascadiaMono?: JpFontChunkRef;
  cascadiaCodeRangeIndex?: number;
  cascadiaCodeRange?: string;
  profiles?: Partial<Record<'ko' | 'zh-CN' | 'zh-TW', LangFontProfileManifest>>;
}

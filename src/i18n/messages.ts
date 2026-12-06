import type { AppLang, CjkLang, FontProfile } from '../types/annotator';

export const SUPPORTED_LANGS: ReadonlyArray<{ code: AppLang; nativeLabel: string }> = [
  { code: 'en', nativeLabel: 'English' },
  { code: 'ja-JP', nativeLabel: '日本語 (Japanese)' },
  { code: 'zh-CN', nativeLabel: '简体中文 (Simplified Chinese)' },
  { code: 'zh-TW', nativeLabel: '繁體中文 (Traditional Chinese)' },
  { code: 'ko-KR', nativeLabel: '한국어 (Korean)' },
] as const;

export interface MessageCatalog {
  shapeGroupTitle: string;
  mobileShapeGroupTitle: string;
  toolRectangle: string;
  toolEllipse: string;
  toolText: string;
  toolImage: string;
  toolFrame: string;
  toolArrow: string;
  toolLine: string;
  toolDiamond: string;
  toolRedact: string;
  toolEraser: string;
  toolSticky: string;
  toolLasso: string;
  toolLock: string;
  toolMermaid: string;
  resetCanvasTitle: string;
  copyToClipboard: string;
  saveAsImage: string;
  saveProjectAs: string;
  saveImageAs: string;
  restorePreviousCanvas: string;
  deletePreviousCanvasBackup: string;
  formatBackupMetaLabel: (timeStr: string, count?: number) => string;
  exportSettings: string;
  exportOnlySelected: string;
  exportBackground: string;
  exportPadding: string;
  exportDarkMode: string;
  exportEmbedScene: string;
  exportFormat: string;
  exportPresetLabel: string;
  exportPresetScreenshot: string;
  exportPresetWhiteboard: string;
  exportPresetSummaryScreenshot: string;
  exportPresetSummaryWhiteboard: string;
  exportPresetSummaryCustom: string;
  exportSummaryDarkTag: string;
  exportAdvancedSettings: string;
  drawAssist: string;
  assistSnapToObjects: string;
  assistShowGrid: string;
  assistArrowBinding: string;
  assistMidpointSnap: string;
  customSettings: string;
  customBehaviorTitle: string;
  mermaidLayoutSplitH: string;
  mermaidLayoutSplitV: string;
  mermaidLayoutCode: string;
  mermaidLayoutPreview: string;
  mermaidFullscreenToggle: string;
  mermaidInfoTitle: string;
  mermaidInfoEditableHeading: string;
  mermaidInfoEditableTypes: readonly string[];
  mermaidInfoOtherHint: string;
  mermaidSplitterTitle: string;
  mermaidZoomIn: string;
  mermaidZoomOut: string;
  mermaidZoomReset: string;
  optAutoResetOnOpen: string;
  optSaveResetBackup: string;
  optTextAutoResize: string;
  optFastLoadSave: string;
  optModernContextMenu: string;
  penColor: string;
  canvasBackground: string;
  bgColorLabel: string;
  prefBoxSelectionTitle: string;
  prefBoxOverlap: string;
  prefBoxContain: string;
  prefScrollActionTitle: string;
  prefScrollPan: string;
  prefScrollZoom: string;
  prefScreenModeTitle: string;
  prefZenMode: string;
  prefViewMode: string;
  prefStylesPanelTitle: string;
  prefStylesPanelAuto: string;
  prefStylesPanelCompact: string;
  prefStylesPanelFull: string;
  prefQuickSaveTitle: string;
  prefQuickSaveDirect: string;
  prefQuickSaveDialog: string;
  prefThemeTitle: string;
  prefThemeLight: string;
  prefThemeDark: string;
  prefThemeSystem: string;
  languageLabel: string;
  fontSettings: string;
  prefPreferJpFont: string;
  fontProfileOption: Record<FontProfile, string>;
  prefCodeLigatures: string;
  prefCodeLigaturesOn: string;
  prefCodeLigaturesOff: string;
  fontLabelHandDrawn: string;
  fontLabelNormal: string;
  fontLabelPop: string;
  fontLabelCode: string;
  fontLabelCodeHandDrawn: string;
  fontSlotsTitle: string;
  fontBuiltinBadge: string;
  fontPackSharedHint: string;
  fontOtherLanguagesTitle: string;
  fontLicensesButton: string;
  fontLicenseAuthorPrefix: string;
  fontLicenseCjkFallback: string;
  redactColorTitle: string;
  swapStrokeFillTitle: string;
  swapStrokeFillLabel: string;
  toastColorSwapped: string;
  cjkLangName: Record<CjkLang, string>;
  fontDownload: string;
  fontDelete: string;
  fontDeleting: string;
  closeLabel: string;
  stateOn: string;
  stateOff: string;
  ctxCut: string;
  ctxCopy: string;
  ctxPaste: string;
  ctxDuplicate: string;
  ctxDelete: string;
  ctxMore: string;
  ctxLayer: string;
  ctxBringToFront: string;
  ctxBringForward: string;
  ctxSendBackward: string;
  ctxSendToBack: string;
  toastEmptyCanvas: string;
  toastCopiedSelected: string;
  toastCopiedAll: string;
  toastCopyFailed: string;
  toastSavedSelected: string;
  toastSavedAll: string;
  toastExportFailed: string;
  toastResetDone: string;
  toastResetDoneWithBackup: string;
  toastResetBackupFailed: string;
  toastCanvasRestored: string;
  toastCanvasRestoredWithSwap: string;
  toastNoPreviousCanvas: string;
  toastBackupDeleted: string;
  toastPenColorChanged: string;
  toastBgChanged: string;
  toastSceneSaved: string;
  toastFileLoaded: string;
  toastFileLoadFailed: string;
  toastFontDownloaded: (langName: string) => string;
  toastFontDownloadFailed: (langName: string) => string;
  toastFontDeleted: (langName: string) => string;
  toastFontDeleteFailed: (langName: string) => string;
  toastRedactEmbedSkippedCopiedSelected: string;
  toastRedactEmbedSkippedCopiedAll: string;
  toastRedactEmbedSkippedSavedSelected: string;
  toastRedactEmbedSkippedSavedAll: string;
  toastRedactSvgWarning: string;
  exportRedactSvgNotice: string;
}

const MESSAGES: Record<AppLang, MessageCatalog> = {
  en: {
    shapeGroupTitle: 'Arrow, Line, Diamond, Blackout',
    mobileShapeGroupTitle: 'Ellipse, Arrow, Line, Diamond, Blackout',
    toolRectangle: 'Rectangle',
    toolEllipse: 'Ellipse',
    toolText: 'Text',
    toolImage: 'Image',
    toolFrame: 'Frame',
    toolArrow: 'Arrow',
    toolLine: 'Line',
    toolDiamond: 'Diamond',
    toolRedact: 'Blackout',
    toolEraser: 'Eraser',
    toolSticky: 'Sticky note',
    toolLasso: 'Lasso selection',
    toolLock: 'Keep tool active after drawing',
    toolMermaid: 'Insert Mermaid diagram',
    resetCanvasTitle: 'Clear canvas',
    copyToClipboard: 'Copy to clipboard',
    saveAsImage: 'Save as image',
    saveProjectAs: 'Save editable scene...',
    saveImageAs: 'Save image as...',
    restorePreviousCanvas: 'Restore previous canvas',
    deletePreviousCanvasBackup: 'Delete previous canvas backup',
    formatBackupMetaLabel: (timeStr, count = 0) =>
      `${timeStr} · ${count} ${count === 1 ? 'item' : 'items'}`,
    exportSettings: 'Export settings',
    exportOnlySelected: 'Only selected',
    exportBackground: 'Transparent background',
    exportPadding: 'Padding',
    exportDarkMode: 'Dark mode',
    exportEmbedScene: 'Embed editable scene',
    exportFormat: 'Format',
    exportPresetLabel: 'Export mode',
    exportPresetScreenshot: 'Screenshot',
    exportPresetWhiteboard: 'Canvas',
    exportPresetSummaryScreenshot: 'Transparent · No padding',
    exportPresetSummaryWhiteboard: 'With background · Padded',
    exportPresetSummaryCustom: 'Custom settings',
    exportSummaryDarkTag: 'Dark',
    exportAdvancedSettings: 'Advanced settings',
    drawAssist: 'Drawing assist',
    assistSnapToObjects: 'Snap to objects',
    assistShowGrid: 'Show grid',
    assistArrowBinding: 'Bind arrows to shapes',
    assistMidpointSnap: 'Snap arrows to midpoint',
    customSettings: 'Custom settings',
    customBehaviorTitle: 'Behavior',
    mermaidLayoutSplitH: 'Side by side',
    mermaidLayoutSplitV: 'Stacked',
    mermaidLayoutCode: 'Code',
    mermaidLayoutPreview: 'Preview',
    mermaidFullscreenToggle: 'Toggle fullscreen',
    mermaidInfoTitle: 'Supported diagram types',
    mermaidInfoEditableHeading: 'Converted to editable shapes',
    mermaidInfoEditableTypes: [
      'Flowchart',
      'Sequence',
      'Class',
      'State',
      'ER Diagram',
      'Gantt',
      'Quadrant',
      'Timeline',
    ],
    mermaidInfoOtherHint: 'Other diagram types are inserted as hand-drawn SVG images.',
    mermaidSplitterTitle: 'Drag to resize / Double-click to reset',
    mermaidZoomIn: 'Zoom in',
    mermaidZoomOut: 'Zoom out',
    mermaidZoomReset: 'Reset position & zoom',
    optAutoResetOnOpen: 'Reset canvas on open',
    optSaveResetBackup: 'Save previous canvas before reset',
    optTextAutoResize: 'Auto-resize new text width',
    optFastLoadSave: 'Skip prompt when opening files',
    optModernContextMenu: 'Modern context menu',
    penColor: 'Default pen color',
    canvasBackground: 'Canvas background',
    bgColorLabel: 'Background color',
    prefBoxSelectionTitle: 'Drag selection rule',
    prefBoxOverlap: 'Partial',
    prefBoxContain: 'Full',
    prefScrollActionTitle: 'Scroll wheel action',
    prefScrollPan: 'Pan',
    prefScrollZoom: 'Zoom',
    prefScreenModeTitle: 'Screen mode',
    prefZenMode: 'Zen',
    prefViewMode: 'View',
    prefStylesPanelTitle: 'Left style panel',
    prefStylesPanelAuto: 'Auto',
    prefStylesPanelCompact: 'Slim',
    prefStylesPanelFull: 'Expanded',
    prefQuickSaveTitle: 'Top-right save button',
    prefQuickSaveDirect: 'Save now',
    prefQuickSaveDialog: 'Choose location',
    prefThemeTitle: 'Theme',
    prefThemeLight: 'Light',
    prefThemeDark: 'Dark',
    prefThemeSystem: 'Auto',
    languageLabel: 'Language',
    fontSettings: 'Font settings',
    prefPreferJpFont: 'Preferred fonts',
    fontProfileOption: {
      default: 'EN',
      ja: '日本語',
      ko: '한국어',
      'zh-CN': '简体',
      'zh-TW': '繁體',
    },
    prefCodeLigatures: 'Code ligatures (=> !==)',
    prefCodeLigaturesOn: 'ON',
    prefCodeLigaturesOff: 'OFF',
    fontLabelHandDrawn: 'Hand-drawn',
    fontLabelNormal: 'Normal',
    fontLabelPop: 'Pop',
    fontLabelCode: 'Code',
    fontLabelCodeHandDrawn: 'Code (Hand-drawn)',
    fontSlotsTitle: 'Active fonts & offline cache',
    fontBuiltinBadge: 'Built-in',
    fontPackSharedHint: 'Shared w/ Hand-drawn',
    fontOtherLanguagesTitle: 'Other languages (Xiaolai fallback)',
    fontLicensesButton: 'Font licenses & authors',
    fontLicenseAuthorPrefix: 'Author',
    fontLicenseCjkFallback: 'CJK fallback',
    redactColorTitle: 'Fill color',
    swapStrokeFillTitle: 'Toggle fill / swap stroke & fill (Shift+X)',
    swapStrokeFillLabel: 'Swap stroke & fill',
    toastColorSwapped: 'Swapped stroke & fill',
    cjkLangName: {
      ja: 'JP Hand-drawn',
      jaStandard: 'JP Normal',
      jaPop: 'JP Pop',
      jaCode: 'JP Code',
      koHand: 'KR Hand-drawn',
      koStandard: 'KR Normal',
      koPop: 'KR Pop',
      koCode: 'KR Code',
      zhCnStandard: 'SC Normal',
      zhCnPop: 'SC Pop',
      zhCnCode: 'SC Code',
      zhTwHand: 'TC Hand-drawn',
      zhTwStandard: 'TC Normal',
      zhTwPop: 'TC Pop',
      zhTwCode: 'TC Code',
      ko: 'Korean (Xiaolai)',
      zh: 'Chinese (Xiaolai)',
    },
    fontDownload: 'Download',
    fontDelete: 'Delete',
    fontDeleting: 'Deleting...',
    closeLabel: 'Close',
    stateOn: 'ON',
    stateOff: 'OFF',
    ctxCut: 'Cut',
    ctxCopy: 'Copy',
    ctxPaste: 'Paste',
    ctxDuplicate: 'Duplicate',
    ctxDelete: 'Delete',
    ctxMore: 'More',
    ctxLayer: 'Layer',
    ctxBringToFront: 'Bring to front',
    ctxBringForward: 'Bring forward',
    ctxSendBackward: 'Send backward',
    ctxSendToBack: 'Send to back',
    toastEmptyCanvas: 'Nothing to export',
    toastCopiedSelected: 'Copied selected elements',
    toastCopiedAll: 'Copied entire canvas',
    toastCopyFailed: 'Failed to copy image',
    toastSavedSelected: 'Saved selected elements',
    toastSavedAll: 'Saved entire canvas',
    toastExportFailed: 'Failed to export image',
    toastResetDone: 'Canvas cleared',
    toastResetDoneWithBackup: 'Canvas cleared (restore from menu)',
    toastResetBackupFailed: 'Could not save previous canvas backup',
    toastCanvasRestored: 'Previous canvas restored',
    toastCanvasRestoredWithSwap: 'Previous canvas restored (current canvas saved)',
    toastNoPreviousCanvas: 'No previous canvas to restore',
    toastBackupDeleted: 'Previous canvas backup deleted',
    toastPenColorChanged: 'Pen color updated',
    toastBgChanged: 'Canvas background updated',
    toastSceneSaved: 'Editable scene saved',
    toastFileLoaded: 'File loaded',
    toastFileLoadFailed: 'Failed to load file',
    toastFontDownloaded: (n) => `${n} font cached for offline use`,
    toastFontDownloadFailed: (n) => `Failed to download ${n} font`,
    toastFontDeleted: (n) => `${n} font cache deleted`,
    toastFontDeleteFailed: (n) => `Failed to delete ${n} font cache`,
    toastRedactEmbedSkippedCopiedSelected: 'Copied selection (editable scene omitted due to blackout)',
    toastRedactEmbedSkippedCopiedAll: 'Copied canvas (editable scene omitted due to blackout)',
    toastRedactEmbedSkippedSavedSelected: 'Saved selection (editable scene omitted due to blackout)',
    toastRedactEmbedSkippedSavedAll: 'Saved canvas (editable scene omitted due to blackout)',
    toastRedactSvgWarning: 'Blacked-out content can be recovered in SVG files. Use caution when sharing.',
    exportRedactSvgNotice: 'Not safe for blackouts. Hidden content remains recoverable.',
  },
  'ja-JP': {
    shapeGroupTitle: '矢印・直線・ひし形・黒塗り',
    mobileShapeGroupTitle: '丸・矢印・直線・ひし形・黒塗り',
    toolRectangle: '四角形',
    toolEllipse: '丸',
    toolText: 'テキスト',
    toolImage: '画像',
    toolFrame: 'フレーム',
    toolArrow: '矢印',
    toolLine: '直線',
    toolDiamond: 'ひし形',
    toolRedact: '黒塗り',
    toolEraser: '消しゴム',
    toolSticky: '付箋',
    toolLasso: 'なげなわ選択',
    toolLock: '作成後もツールを連続使用',
    toolMermaid: 'Mermaid図を挿入',
    resetCanvasTitle: 'キャンバスをクリア',
    copyToClipboard: 'クリップボードにコピー',
    saveAsImage: '画像として保存',
    saveProjectAs: '編集データを保存...',
    saveImageAs: '名前を付けて画像を保存...',
    restorePreviousCanvas: '直前のキャンバスに戻す',
    deletePreviousCanvasBackup: '直前のキャンバスの記録を削除',
    formatBackupMetaLabel: (timeStr, count = 0) => `${timeStr}・${count}要素`,
    exportSettings: 'エクスポート設定',
    exportOnlySelected: '選択した図形のみ',
    exportBackground: '背景の透明化',
    exportPadding: '余白を追加',
    exportDarkMode: 'ダークモード',
    exportEmbedScene: '編集データを画像に含める',
    exportFormat: '保存形式',
    exportPresetLabel: '出力モード',
    exportPresetScreenshot: 'スクショ',
    exportPresetWhiteboard: '図解',
    exportPresetSummaryScreenshot: '背景透過・余白なし',
    exportPresetSummaryWhiteboard: '背景あり・余白あり',
    exportPresetSummaryCustom: 'カスタム設定',
    exportSummaryDarkTag: 'ダーク',
    exportAdvancedSettings: '高度な設定',
    drawAssist: '描画アシスト',
    assistSnapToObjects: 'オブジェクトにスナップ',
    assistShowGrid: 'グリッドを表示',
    assistArrowBinding: '矢印を図形に結合',
    assistMidpointSnap: '矢印を中点にスナップ',
    customSettings: 'カスタム設定',
    customBehaviorTitle: '動作設定',
    mermaidLayoutSplitH: '左右',
    mermaidLayoutSplitV: '上下',
    mermaidLayoutCode: 'コード',
    mermaidLayoutPreview: 'プレビュー',
    mermaidFullscreenToggle: '全画面表示を切り替え',
    mermaidInfoTitle: '対応している図の種類',
    mermaidInfoEditableHeading: '編集可能な図形に変換される図種',
    mermaidInfoEditableTypes: [
      'フローチャート',
      'シーケンス図',
      'クラス図',
      '状態遷移図',
      'ER図',
      'ガントチャート',
      '4象限チャート',
      'タイムライン',
    ],
    mermaidInfoOtherHint: 'その他の図種（マインドマップ・円グラフなど）は手書き風フォントの SVG 画像として挿入されます。',
    mermaidSplitterTitle: 'ドラッグでサイズ変更 / ダブルクリックでリセット',
    mermaidZoomIn: '拡大',
    mermaidZoomOut: '縮小',
    mermaidZoomReset: '位置と拡大率をリセット',
    optAutoResetOnOpen: '起動時にキャンバスをリセット',
    optSaveResetBackup: 'リセット前に直前の状態を記録',
    optTextAutoResize: 'テキスト挿入時に固定幅にしない',
    optFastLoadSave: 'ファイルを開く時の確認をスキップ',
    optModernContextMenu: 'モダンなコンテキストメニュー',
    penColor: 'デフォルトのペンの色',
    canvasBackground: 'キャンバスの背景',
    bgColorLabel: '背景色',
    prefBoxSelectionTitle: 'ドラッグ選択の囲み判定',
    prefBoxOverlap: '一部',
    prefBoxContain: '全体',
    prefScrollActionTitle: 'スクロール時の動作',
    prefScrollPan: '画面移動',
    prefScrollZoom: '拡大・縮小',
    prefScreenModeTitle: '画面モード',
    prefZenMode: '集中',
    prefViewMode: '閲覧',
    prefStylesPanelTitle: '左の書式パネル表示',
    prefStylesPanelAuto: '自動',
    prefStylesPanelCompact: 'スリム固定',
    prefStylesPanelFull: '常に展開',
    prefQuickSaveTitle: '右上の保存ボタン',
    prefQuickSaveDirect: 'すぐ保存',
    prefQuickSaveDialog: '保存先を選ぶ',
    prefThemeTitle: 'テーマ',
    prefThemeLight: 'ライト',
    prefThemeDark: 'ダーク',
    prefThemeSystem: '自動',
    languageLabel: '言語 / Language',
    fontSettings: 'フォント設定',
    prefPreferJpFont: '優先フォント',
    fontProfileOption: {
      default: '標準',
      ja: '日本語',
      ko: '한국어',
      'zh-CN': '简体',
      'zh-TW': '繁體',
    },
    prefCodeLigatures: 'コード合字 (=> !==)',
    prefCodeLigaturesOn: 'ON',
    prefCodeLigaturesOff: 'OFF',
    fontLabelHandDrawn: '手書き',
    fontLabelNormal: '標準',
    fontLabelPop: 'ポップ',
    fontLabelCode: 'コード',
    fontLabelCodeHandDrawn: 'コード（手書き風）',
    fontSlotsTitle: '使用フォント・オフライン保存',
    fontBuiltinBadge: '同梱済み',
    fontPackSharedHint: '手書きと共通',
    fontOtherLanguagesTitle: 'その他の言語（Xiaolai 補完）',
    fontLicensesButton: 'フォントのライセンス・作者情報',
    fontLicenseAuthorPrefix: '作者',
    fontLicenseCjkFallback: 'CJK 補完',
    redactColorTitle: '塗りつぶし色',
    swapStrokeFillTitle: '塗りつぶし切替・線と背景色を入れ替え (Shift+X)',
    swapStrokeFillLabel: '線と背景を入れ替え',
    toastColorSwapped: '線と背景色を入れ替えました',
    cjkLangName: {
      ja: '日本語 (手書き)',
      jaStandard: '日本語 (標準)',
      jaPop: '日本語 (ポップ)',
      jaCode: '日本語 (コード)',
      koHand: '韓国語 (手書き)',
      koStandard: '韓国語 (標準)',
      koPop: '韓国語 (ポップ)',
      koCode: '韓国語 (コード)',
      zhCnStandard: '簡体字 (標準)',
      zhCnPop: '簡体字 (ポップ)',
      zhCnCode: '簡体字 (コード)',
      zhTwHand: '繁体字 (手書き)',
      zhTwStandard: '繁体字 (標準)',
      zhTwPop: '繁体字 (ポップ)',
      zhTwCode: '繁体字 (コード)',
      ko: '韓国語 (Xiaolai)',
      zh: '中国語 (Xiaolai)',
    },
    fontDownload: 'ダウンロード',
    fontDelete: '削除',
    fontDeleting: '削除中...',
    closeLabel: '閉じる',
    stateOn: 'ON',
    stateOff: 'OFF',
    ctxCut: '切り取り',
    ctxCopy: 'コピー',
    ctxPaste: '貼り付け',
    ctxDuplicate: '複製',
    ctxDelete: '削除',
    ctxMore: 'その他',
    ctxLayer: 'レイヤー',
    ctxBringToFront: '最前面に移動',
    ctxBringForward: '前面へ移動',
    ctxSendBackward: '背面へ移動',
    ctxSendToBack: '最背面に移動',
    toastEmptyCanvas: '書き出す内容がありません',
    toastCopiedSelected: '選択した図形をコピーしました',
    toastCopiedAll: 'キャンバス全体をコピーしました',
    toastCopyFailed: 'コピーに失敗しました',
    toastSavedSelected: '選択した図形を保存しました',
    toastSavedAll: 'キャンバス全体を保存しました',
    toastExportFailed: '保存に失敗しました',
    toastResetDone: 'キャンバスをクリアしました',
    toastResetDoneWithBackup: 'キャンバスをクリアしました（左上メニューから復元可能）',
    toastResetBackupFailed: '直前のキャンバスの記録に失敗しました',
    toastCanvasRestored: '直前のキャンバスを復元しました',
    toastCanvasRestoredWithSwap: '直前のキャンバスを復元しました（元の内容を記録）',
    toastNoPreviousCanvas: '復元できる直前のキャンバスがありません',
    toastBackupDeleted: '直前のキャンバスの記録を削除しました',
    toastPenColorChanged: 'ペンの色を変更しました',
    toastBgChanged: 'キャンバスの背景を変更しました',
    toastSceneSaved: '編集データを保存しました',
    toastFileLoaded: 'ファイルを読み込みました',
    toastFileLoadFailed: 'ファイルの読み込みに失敗しました',
    toastFontDownloaded: (n) => `${n}フォントをダウンロードしました`,
    toastFontDownloadFailed: (n) => `${n}フォントのダウンロードに失敗しました`,
    toastFontDeleted: (n) => `${n}フォントのキャッシュを削除しました`,
    toastFontDeleteFailed: (n) => `${n}フォントの削除に失敗しました`,
    toastRedactEmbedSkippedCopiedSelected: '選択範囲をコピーしました（黒塗りあり・編集データなし）',
    toastRedactEmbedSkippedCopiedAll: 'キャンバス全体をコピーしました（黒塗りあり・編集データなし）',
    toastRedactEmbedSkippedSavedSelected: '選択範囲を保存しました（黒塗りあり・編集データなし）',
    toastRedactEmbedSkippedSavedAll: 'キャンバス全体を保存しました（黒塗りあり・編集データなし）',
    toastRedactSvgWarning: 'SVGは黒塗りした箇所を復元できます。共有にはご注意ください。',
    exportRedactSvgNotice: '黒塗りには使用できません。ご注意ください。',
  },
  'zh-CN': {
    shapeGroupTitle: '箭头、直线、菱形、涂黑',
    mobileShapeGroupTitle: '椭圆、箭头、直线、菱形、涂黑',
    toolRectangle: '矩形',
    toolEllipse: '椭圆',
    toolText: '文本',
    toolImage: '图片',
    toolFrame: '画框',
    toolArrow: '箭头',
    toolLine: '直线',
    toolDiamond: '菱形',
    toolRedact: '涂黑',
    toolEraser: '橡皮擦',
    toolSticky: '便签',
    toolLasso: '套索选择',
    toolLock: '绘制后保持当前工具',
    toolMermaid: '插入 Mermaid 图表',
    resetCanvasTitle: '清空画布',
    copyToClipboard: '复制到剪贴板',
    saveAsImage: '保存为图片',
    saveProjectAs: '保存可编辑数据...',
    saveImageAs: '将图片另存为...',
    restorePreviousCanvas: '恢复上一个画布',
    deletePreviousCanvasBackup: '删除上一个画布备份',
    formatBackupMetaLabel: (timeStr, count = 0) => `${timeStr} · ${count} 个元素`,
    exportSettings: '导出设置',
    exportOnlySelected: '仅导出选中项',
    exportBackground: '透明背景',
    exportPadding: '添加边距',
    exportDarkMode: '深色模式',
    exportEmbedScene: '在图片中嵌入可编辑数据',
    exportFormat: '保存格式',
    exportPresetLabel: '导出模式',
    exportPresetScreenshot: '截图',
    exportPresetWhiteboard: '画布',
    exportPresetSummaryScreenshot: '透明背景 · 无边距',
    exportPresetSummaryWhiteboard: '含背景 · 带边距',
    exportPresetSummaryCustom: '自定义设置',
    exportSummaryDarkTag: '深色',
    exportAdvancedSettings: '高级设置',
    drawAssist: '绘图辅助',
    assistSnapToObjects: '对齐到对象',
    assistShowGrid: '显示网格',
    assistArrowBinding: '箭头绑定到图形',
    assistMidpointSnap: '箭头吸附到中点',
    customSettings: '自定义设置',
    customBehaviorTitle: '行为设置',
    mermaidLayoutSplitH: '左右',
    mermaidLayoutSplitV: '上下',
    mermaidLayoutCode: '代码',
    mermaidLayoutPreview: '预览',
    mermaidFullscreenToggle: '切换全屏',
    mermaidInfoTitle: '支持的图表类型',
    mermaidInfoEditableHeading: '转换为可编辑图形的类型',
    mermaidInfoEditableTypes: [
      '流程图',
      '时序图',
      '类图',
      '状态图',
      'ER 图',
      '甘特图',
      '象限图',
      '时间轴',
    ],
    mermaidInfoOtherHint: '其他类型将作为手写风格 SVG 图片插入。',
    mermaidSplitterTitle: '拖动调整大小 / 双击重置',
    mermaidZoomIn: '放大',
    mermaidZoomOut: '缩小',
    mermaidZoomReset: '重置位置与缩放',
    optAutoResetOnOpen: '打开时重置画布',
    optSaveResetBackup: '重置前备份当前画布',
    optTextAutoResize: '插入文本时不固定宽度',
    optFastLoadSave: '打开文件时跳过确认',
    optModernContextMenu: '现代右键菜单',
    penColor: '默认画笔颜色',
    canvasBackground: '画布背景',
    bgColorLabel: '背景颜色',
    prefBoxSelectionTitle: '框选判定方式',
    prefBoxOverlap: '部分接触',
    prefBoxContain: '完全包含',
    prefScrollActionTitle: '滚轮操作',
    prefScrollPan: '移动画布',
    prefScrollZoom: '缩放画布',
    prefScreenModeTitle: '显示模式',
    prefZenMode: '专注',
    prefViewMode: '浏览',
    prefStylesPanelTitle: '左侧样式面板显示',
    prefStylesPanelAuto: '自动',
    prefStylesPanelCompact: '精简固定',
    prefStylesPanelFull: '始终展开',
    prefQuickSaveTitle: '右上角保存按钮',
    prefQuickSaveDirect: '立即保存',
    prefQuickSaveDialog: '选择保存位置',
    prefThemeTitle: '主题',
    prefThemeLight: '浅色',
    prefThemeDark: '深色',
    prefThemeSystem: '自动',
    languageLabel: '语言 / Language',
    fontSettings: '字体设置',
    prefPreferJpFont: '优先字体',
    fontProfileOption: {
      default: '标准',
      ja: '日本語',
      ko: '한국어',
      'zh-CN': '简体',
      'zh-TW': '繁體',
    },
    prefCodeLigatures: '代码连字 (=> !==)',
    prefCodeLigaturesOn: '开启',
    prefCodeLigaturesOff: '关闭',
    fontLabelHandDrawn: '手写',
    fontLabelNormal: '标准',
    fontLabelPop: 'POP体',
    fontLabelCode: '代码',
    fontLabelCodeHandDrawn: '代码（手写风）',
    fontSlotsTitle: '当前字体与离线缓存',
    fontBuiltinBadge: '已内置',
    fontPackSharedHint: '与手写共用',
    fontOtherLanguagesTitle: '其他语言（Xiaolai 补充）',
    fontLicensesButton: '字体许可证与作者信息',
    fontLicenseAuthorPrefix: '作者',
    fontLicenseCjkFallback: 'CJK 补充',
    redactColorTitle: '填充颜色',
    swapStrokeFillTitle: '切换填充/交换描边与背景色 (Shift+X)',
    swapStrokeFillLabel: '交换描边与背景',
    toastColorSwapped: '已交换描边与背景色',
    cjkLangName: {
      ja: '日语 (手写)',
      jaStandard: '日语 (标准)',
      jaPop: '日语 (POP体)',
      jaCode: '日语 (代码)',
      koHand: '韩语 (手写)',
      koStandard: '韩语 (标准)',
      koPop: '韩语 (POP体)',
      koCode: '韩语 (代码)',
      zhCnStandard: '简体 (标准)',
      zhCnPop: '简体 (POP体)',
      zhCnCode: '简体 (代码)',
      zhTwHand: '繁体 (手写)',
      zhTwStandard: '繁体 (标准)',
      zhTwPop: '繁体 (POP体)',
      zhTwCode: '繁体 (代码)',
      ko: '韩语 (Xiaolai)',
      zh: '中文 (Xiaolai)',
    },
    fontDownload: '下载',
    fontDelete: '删除',
    fontDeleting: '删除中...',
    closeLabel: '关闭',
    stateOn: '开启',
    stateOff: '关闭',
    ctxCut: '剪切',
    ctxCopy: '复制',
    ctxPaste: '粘贴',
    ctxDuplicate: '创建副本',
    ctxDelete: '删除',
    ctxMore: '更多',
    ctxLayer: '图层',
    ctxBringToFront: '置于顶层',
    ctxBringForward: '上移一层',
    ctxSendBackward: '下移一层',
    ctxSendToBack: '置于底层',
    toastEmptyCanvas: '没有可导出的内容',
    toastCopiedSelected: '已复制所选内容',
    toastCopiedAll: '已复制整个画布',
    toastCopyFailed: '复制图片失败',
    toastSavedSelected: '已保存所选内容',
    toastSavedAll: '已保存整个画布',
    toastExportFailed: '保存图片失败',
    toastResetDone: '已清空画布',
    toastResetDoneWithBackup: '已清空画布（可从左上角菜单恢复）',
    toastResetBackupFailed: '无法保存上一个画布的备份',
    toastCanvasRestored: '已恢复上一个画布',
    toastCanvasRestoredWithSwap: '已恢复上一个画布（原内容已备份）',
    toastNoPreviousCanvas: '没有可恢复的上一个画布',
    toastBackupDeleted: '已删除上一个画布备份',
    toastPenColorChanged: '已更改画笔颜色',
    toastBgChanged: '已更改画布背景',
    toastSceneSaved: '已保存可编辑数据',
    toastFileLoaded: '已加载文件',
    toastFileLoadFailed: '加载文件失败',
    toastFontDownloaded: (n) => `已下载${n}字体`,
    toastFontDownloadFailed: (n) => `下载${n}字体失败`,
    toastFontDeleted: (n) => `已删除${n}字体缓存`,
    toastFontDeleteFailed: (n) => `删除${n}字体缓存失败`,
    toastRedactEmbedSkippedCopiedSelected: '已复制所选内容（含涂黑区域，未嵌入可编辑数据）',
    toastRedactEmbedSkippedCopiedAll: '已复制整个画布（含涂黑区域，未嵌入可编辑数据）',
    toastRedactEmbedSkippedSavedSelected: '已保存所选内容（含涂黑区域，未嵌入可编辑数据）',
    toastRedactEmbedSkippedSavedAll: '已保存整个画布（含涂黑区域，未嵌入可编辑数据）',
    toastRedactSvgWarning: 'SVG 中的涂黑内容仍可还原，请谨慎分享。',
    exportRedactSvgNotice: 'SVG 涂黑内容仍可还原，不适用于隐私遮挡。',
  },
  'zh-TW': {
    shapeGroupTitle: '箭頭、直線、菱形、塗黑',
    mobileShapeGroupTitle: '橢圓、箭頭、直線、菱形、塗黑',
    toolRectangle: '矩形',
    toolEllipse: '橢圓',
    toolText: '文字',
    toolImage: '圖片',
    toolFrame: '畫框',
    toolArrow: '箭頭',
    toolLine: '直線',
    toolDiamond: '菱形',
    toolRedact: '塗黑',
    toolEraser: '橡皮擦',
    toolSticky: '便利貼',
    toolLasso: '套索選取',
    toolLock: '繪製後連續使用工具',
    toolMermaid: '插入 Mermaid 圖表',
    resetCanvasTitle: '清除畫布',
    copyToClipboard: '複製到剪貼簿',
    saveAsImage: '儲存為圖片',
    saveProjectAs: '儲存可編輯資料...',
    saveImageAs: '另存圖片...',
    restorePreviousCanvas: '還原上一個畫布',
    deletePreviousCanvasBackup: '刪除上一個畫布備份',
    formatBackupMetaLabel: (timeStr, count = 0) => `${timeStr} · ${count} 個元素`,
    exportSettings: '匯出設定',
    exportOnlySelected: '僅匯出選取項目',
    exportBackground: '透明背景',
    exportPadding: '加入邊距',
    exportDarkMode: '深色模式',
    exportEmbedScene: '在圖片中嵌入可編輯資料',
    exportFormat: '儲存格式',
    exportPresetLabel: '匯出模式',
    exportPresetScreenshot: '截圖',
    exportPresetWhiteboard: '畫布',
    exportPresetSummaryScreenshot: '透明背景 · 無邊距',
    exportPresetSummaryWhiteboard: '含背景 · 加邊距',
    exportPresetSummaryCustom: '自訂設定',
    exportSummaryDarkTag: '深色',
    exportAdvancedSettings: '進階設定',
    drawAssist: '繪圖輔助',
    assistSnapToObjects: '對齊至物件',
    assistShowGrid: '顯示格線',
    assistArrowBinding: '箭頭綁定至圖形',
    assistMidpointSnap: '箭頭吸附至中點',
    customSettings: '自訂設定',
    customBehaviorTitle: '行為設定',
    mermaidLayoutSplitH: '左右',
    mermaidLayoutSplitV: '上下',
    mermaidLayoutCode: '程式碼',
    mermaidLayoutPreview: '預覽',
    mermaidFullscreenToggle: '切換全螢幕',
    mermaidInfoTitle: '支援的圖表類型',
    mermaidInfoEditableHeading: '轉換為可編輯圖形的類型',
    mermaidInfoEditableTypes: [
      '流程圖',
      '循序圖',
      '類別圖',
      '狀態圖',
      'ER 圖',
      '甘特圖',
      '象限圖',
      '時間軸',
    ],
    mermaidInfoOtherHint: '其他類型將以手寫風格 SVG 圖片插入。',
    mermaidSplitterTitle: '拖曳調整大小 / 按兩下重設',
    mermaidZoomIn: '放大',
    mermaidZoomOut: '縮小',
    mermaidZoomReset: '重設位置與縮放',
    optAutoResetOnOpen: '開啟時重設畫布',
    optSaveResetBackup: '重設前備份上一個畫布',
    optTextAutoResize: '插入文字時不固定寬度',
    optFastLoadSave: '開啟檔案時略過確認',
    optModernContextMenu: '現代化右鍵選單',
    penColor: '預設畫筆顏色',
    canvasBackground: '畫布背景',
    bgColorLabel: '背景顏色',
    prefBoxSelectionTitle: '框選判定方式',
    prefBoxOverlap: '部分接觸',
    prefBoxContain: '完全包含',
    prefScrollActionTitle: '滾輪捲動操作',
    prefScrollPan: '移動畫布',
    prefScrollZoom: '縮放畫面',
    prefScreenModeTitle: '顯示模式',
    prefZenMode: '專注',
    prefViewMode: '瀏覽',
    prefStylesPanelTitle: '左側樣式面板顯示',
    prefStylesPanelAuto: '自動',
    prefStylesPanelCompact: '精簡固定',
    prefStylesPanelFull: '一律展開',
    prefQuickSaveTitle: '右上角儲存按鈕',
    prefQuickSaveDirect: '立即儲存',
    prefQuickSaveDialog: '選擇儲存位置',
    prefThemeTitle: '主題',
    prefThemeLight: '淺色',
    prefThemeDark: '深色',
    prefThemeSystem: '自動',
    languageLabel: '語言 / Language',
    fontSettings: '字型設定',
    prefPreferJpFont: '優先字型',
    fontProfileOption: {
      default: '標準',
      ja: '日本語',
      ko: '한국어',
      'zh-CN': '简体',
      'zh-TW': '繁體',
    },
    prefCodeLigatures: '程式碼連字 (=> !==)',
    prefCodeLigaturesOn: '開啟',
    prefCodeLigaturesOff: '關閉',
    fontLabelHandDrawn: '手寫',
    fontLabelNormal: '標準',
    fontLabelPop: 'POP 體',
    fontLabelCode: '程式碼',
    fontLabelCodeHandDrawn: '程式碼（手寫風）',
    fontSlotsTitle: '目前字型與離線快取',
    fontBuiltinBadge: '已內建',
    fontPackSharedHint: '與手寫共用',
    fontOtherLanguagesTitle: '其他語言（Xiaolai 補字）',
    fontLicensesButton: '字型授權與作者資訊',
    fontLicenseAuthorPrefix: '作者',
    fontLicenseCjkFallback: 'CJK 補字',
    redactColorTitle: '填滿顏色',
    swapStrokeFillTitle: '切換填滿/交換筆畫與背景色 (Shift+X)',
    swapStrokeFillLabel: '交換筆畫與背景',
    toastColorSwapped: '已交換筆畫與背景色',
    cjkLangName: {
      ja: '日文 (手寫)',
      jaStandard: '日文 (標準)',
      jaPop: '日文 (POP 體)',
      jaCode: '日文 (程式碼)',
      koHand: '韓文 (手寫)',
      koStandard: '韓文 (標準)',
      koPop: '韓文 (POP 體)',
      koCode: '韓文 (程式碼)',
      zhCnStandard: '簡體 (標準)',
      zhCnPop: '簡體 (POP 體)',
      zhCnCode: '簡體 (程式碼)',
      zhTwHand: '繁體 (手寫)',
      zhTwStandard: '繁體 (標準)',
      zhTwPop: '繁體 (POP 體)',
      zhTwCode: '繁體 (程式碼)',
      ko: '韓文 (Xiaolai)',
      zh: '中文 (Xiaolai)',
    },
    fontDownload: '下載',
    fontDelete: '刪除',
    fontDeleting: '刪除中...',
    closeLabel: '關閉',
    stateOn: '開啟',
    stateOff: '關閉',
    ctxCut: '剪下',
    ctxCopy: '複製',
    ctxPaste: '貼上',
    ctxDuplicate: '建立副本',
    ctxDelete: '刪除',
    ctxMore: '更多',
    ctxLayer: '圖層',
    ctxBringToFront: '移至最上層',
    ctxBringForward: '上移一層',
    ctxSendBackward: '下移一層',
    ctxSendToBack: '移至最下層',
    toastEmptyCanvas: '沒有可匯出的內容',
    toastCopiedSelected: '已複製選取項目',
    toastCopiedAll: '已複製整個畫布',
    toastCopyFailed: '複製圖片失敗',
    toastSavedSelected: '已儲存選取項目',
    toastSavedAll: '已儲存整個畫布',
    toastExportFailed: '儲存圖片失敗',
    toastResetDone: '已清除畫布',
    toastResetDoneWithBackup: '已清除畫布（可從左上角選單還原）',
    toastResetBackupFailed: '無法儲存上一個畫布備份',
    toastCanvasRestored: '已還原上一個畫布',
    toastCanvasRestoredWithSwap: '已還原上一個畫布（原內容已備份）',
    toastNoPreviousCanvas: '沒有可還原的上一個畫布',
    toastBackupDeleted: '已刪除上一個畫布備份',
    toastPenColorChanged: '已變更畫筆顏色',
    toastBgChanged: '已變更畫布背景',
    toastSceneSaved: '已儲存可編輯資料',
    toastFileLoaded: '已載入檔案',
    toastFileLoadFailed: '載入檔案失敗',
    toastFontDownloaded: (n) => `已下載${n}字型`,
    toastFontDownloadFailed: (n) => `下載${n}字型失敗`,
    toastFontDeleted: (n) => `已刪除${n}字型快取`,
    toastFontDeleteFailed: (n) => `刪除${n}字型快取失敗`,
    toastRedactEmbedSkippedCopiedSelected: '已複製選取項目（含塗黑，未嵌入可編輯資料）',
    toastRedactEmbedSkippedCopiedAll: '已複製整個畫布（含塗黑，未嵌入可編輯資料）',
    toastRedactEmbedSkippedSavedSelected: '已儲存選取項目（含塗黑，未嵌入可編輯資料）',
    toastRedactEmbedSkippedSavedAll: '已儲存整個畫布（含塗黑，未嵌入可編輯資料）',
    toastRedactSvgWarning: 'SVG 中的塗黑內容仍可還原，分享前請留意。',
    exportRedactSvgNotice: 'SVG 的塗黑內容仍可還原，不適用於遮蔽。',
  },
  'ko-KR': {
    shapeGroupTitle: '화살표·직선·마름모·가리기',
    mobileShapeGroupTitle: '원·화살표·직선·마름모·가리기',
    toolRectangle: '사각형',
    toolEllipse: '원',
    toolText: '텍스트',
    toolImage: '이미지',
    toolFrame: '프레임',
    toolArrow: '화살표',
    toolLine: '직선',
    toolDiamond: '마름모',
    toolRedact: '가리기',
    toolEraser: '지우개',
    toolSticky: '스티커 메모',
    toolLasso: '올가미 선택',
    toolLock: '그린 후에도 도구 계속 사용',
    toolMermaid: 'Mermaid 다이어그램 삽입',
    resetCanvasTitle: '캔버스 지우기',
    copyToClipboard: '클립보드에 복사',
    saveAsImage: '이미지로 저장',
    saveProjectAs: '편집 데이터 저장...',
    saveImageAs: '다른 이름으로 이미지 저장...',
    restorePreviousCanvas: '이전 캔버스로 복원',
    deletePreviousCanvasBackup: '이전 캔버스 백업 삭제',
    formatBackupMetaLabel: (timeStr, count = 0) => `${timeStr} · ${count}개 요소`,
    exportSettings: '내보내기 설정',
    exportOnlySelected: '선택한 도형만',
    exportBackground: '투명 배경',
    exportPadding: '여백 추가',
    exportDarkMode: '다크 모드',
    exportEmbedScene: '이미지에 편집 데이터 포함',
    exportFormat: '저장 형식',
    exportPresetLabel: '내보내기 모드',
    exportPresetScreenshot: '스크린샷',
    exportPresetWhiteboard: '캔버스',
    exportPresetSummaryScreenshot: '투명 배경 · 여백 없음',
    exportPresetSummaryWhiteboard: '배경 포함 · 여백 추가',
    exportPresetSummaryCustom: '사용자 지정',
    exportSummaryDarkTag: '다크',
    exportAdvancedSettings: '고급 설정',
    drawAssist: '그리기 보조',
    assistSnapToObjects: '개체에 스냅',
    assistShowGrid: '그리드 표시',
    assistArrowBinding: '화살표를 도형에 연결',
    assistMidpointSnap: '화살표를 중점에 스냅',
    customSettings: '사용자 설정',
    customBehaviorTitle: '동작 설정',
    mermaidLayoutSplitH: '좌우',
    mermaidLayoutSplitV: '상하',
    mermaidLayoutCode: '코드',
    mermaidLayoutPreview: '미리보기',
    mermaidFullscreenToggle: '전체 화면 전환',
    mermaidInfoTitle: '지원되는 다이어그램 유형',
    mermaidInfoEditableHeading: '편집 가능한 도형으로 변환되는 유형',
    mermaidInfoEditableTypes: [
      '플로차트',
      '시퀀스',
      '클래스',
      '상태',
      'ER 다이어그램',
      '간트',
      '사분면',
      '타임라인',
    ],
    mermaidInfoOtherHint: '기타 유형은 손글씨 스타일 SVG 이미지로 삽입됩니다.',
    mermaidSplitterTitle: '드래그하여 크기 조절 / 더블클릭으로 초기화',
    mermaidZoomIn: '확대',
    mermaidZoomOut: '축소',
    mermaidZoomReset: '위치 및 확대/축소 초기화',
    optAutoResetOnOpen: '시작 시 캔버스 초기화',
    optSaveResetBackup: '초기화 전에 현재 캔버스 백업',
    optTextAutoResize: '텍스트 삽입 시 너비 고정 안 함',
    optFastLoadSave: '파일 열기 확인 건너뛰기',
    optModernContextMenu: '모던 컨텍스트 메뉴',
    penColor: '기본 펜 색상',
    canvasBackground: '캔버스 배경',
    bgColorLabel: '배경색',
    prefBoxSelectionTitle: '드래그 선택 기준',
    prefBoxOverlap: '일부',
    prefBoxContain: '전체',
    prefScrollActionTitle: '스크롤 동작',
    prefScrollPan: '화면 이동',
    prefScrollZoom: '확대/축소',
    prefScreenModeTitle: '화면 모드',
    prefZenMode: '집중',
    prefViewMode: '보기',
    prefStylesPanelTitle: '왼쪽 스타일 패널 표시',
    prefStylesPanelAuto: '자동',
    prefStylesPanelCompact: '슬림 고정',
    prefStylesPanelFull: '항상 펼침',
    prefQuickSaveTitle: '오른쪽 상단 저장 버튼',
    prefQuickSaveDirect: '바로 저장',
    prefQuickSaveDialog: '저장 위치 선택',
    prefThemeTitle: '테마',
    prefThemeLight: '라이트',
    prefThemeDark: '다크',
    prefThemeSystem: '자동',
    languageLabel: '언어 / Language',
    fontSettings: '글꼴 설정',
    prefPreferJpFont: '우선 글꼴',
    fontProfileOption: {
      default: '표준',
      ja: '日本語',
      ko: '한국어',
      'zh-CN': '简体',
      'zh-TW': '繁體',
    },
    prefCodeLigatures: '코드 합자 (=> !==)',
    prefCodeLigaturesOn: '켜기',
    prefCodeLigaturesOff: '끄기',
    fontLabelHandDrawn: '손글씨',
    fontLabelNormal: '표준',
    fontLabelPop: '팝',
    fontLabelCode: '코드',
    fontLabelCodeHandDrawn: '코드 (손글씨)',
    fontSlotsTitle: '사용 글꼴 및 오프라인 저장',
    fontBuiltinBadge: '내장됨',
    fontPackSharedHint: '손글씨와 공용',
    fontOtherLanguagesTitle: '기타 언어 (Xiaolai 대체)',
    fontLicensesButton: '글꼴 라이선스 및 제작자 정보',
    fontLicenseAuthorPrefix: '제작자',
    fontLicenseCjkFallback: 'CJK 대체',
    redactColorTitle: '채우기 색상',
    swapStrokeFillTitle: '채우기 전환 / 선과 배경색 바꾸기 (Shift+X)',
    swapStrokeFillLabel: '선과 배경 교체',
    toastColorSwapped: '선 색상과 배경색을 바꿨습니다',
    cjkLangName: {
      ja: '일본어 (손글씨)',
      jaStandard: '일본어 (표준)',
      jaPop: '일본어 (팝)',
      jaCode: '일본어 (코드)',
      koHand: '한국어 (손글씨)',
      koStandard: '한국어 (표준)',
      koPop: '한국어 (팝)',
      koCode: '한국어 (코드)',
      zhCnStandard: '간체 (표준)',
      zhCnPop: '간체 (팝)',
      zhCnCode: '간체 (코드)',
      zhTwHand: '번체 (손글씨)',
      zhTwStandard: '번체 (표준)',
      zhTwPop: '번체 (팝)',
      zhTwCode: '번체 (코드)',
      ko: '한국어 (Xiaolai)',
      zh: '중국어 (Xiaolai)',
    },
    fontDownload: '다운로드',
    fontDelete: '삭제',
    fontDeleting: '삭제 중...',
    closeLabel: '닫기',
    stateOn: '켜짐',
    stateOff: '꺼짐',
    ctxCut: '잘라내기',
    ctxCopy: '복사',
    ctxPaste: '붙여넣기',
    ctxDuplicate: '복제',
    ctxDelete: '삭제',
    ctxMore: '더보기',
    ctxLayer: '레이어',
    ctxBringToFront: '맨 앞으로 가져오기',
    ctxBringForward: '앞으로 가져오기',
    ctxSendBackward: '뒤로 보내기',
    ctxSendToBack: '맨 뒤로 보내기',
    toastEmptyCanvas: '내보낼 내용이 없습니다',
    toastCopiedSelected: '선택한 도형을 복사했습니다',
    toastCopiedAll: '전체 캔버스를 복사했습니다',
    toastCopyFailed: '이미지 복사에 실패했습니다',
    toastSavedSelected: '선택한 도형을 저장했습니다',
    toastSavedAll: '전체 캔버스를 저장했습니다',
    toastExportFailed: '이미지 저장에 실패했습니다',
    toastResetDone: '캔버스를 지웠습니다',
    toastResetDoneWithBackup: '캔버스를 지웠습니다 (왼쪽 위 메뉴에서 복원 가능)',
    toastResetBackupFailed: '이전 캔버스 백업을 저장하지 못했습니다',
    toastCanvasRestored: '이전 캔버스를 복원했습니다',
    toastCanvasRestoredWithSwap: '이전 캔버스를 복원했습니다 (현재 캔버스 백업됨)',
    toastNoPreviousCanvas: '복원할 이전 캔버스가 없습니다',
    toastBackupDeleted: '이전 캔버스 백업을 삭제했습니다',
    toastPenColorChanged: '펜 색상을 변경했습니다',
    toastBgChanged: '캔버스 배경을 변경했습니다',
    toastSceneSaved: '편집 데이터를 저장했습니다',
    toastFileLoaded: '파일을 불러왔습니다',
    toastFileLoadFailed: '파일 불러오기에 실패했습니다',
    toastFontDownloaded: (n) => `${n} 글꼴을 다운로드했습니다`,
    toastFontDownloadFailed: (n) => `${n} 글꼴 다운로드에 실패했습니다`,
    toastFontDeleted: (n) => `${n} 글꼴 캐시를 삭제했습니다`,
    toastFontDeleteFailed: (n) => `${n} 글꼴 캐시 삭제에 실패했습니다`,
    toastRedactEmbedSkippedCopiedSelected: '선택한 도형을 복사했습니다 (가리기 포함 · 편집 데이터 제외)',
    toastRedactEmbedSkippedCopiedAll: '전체 캔버스를 복사했습니다 (가리기 포함 · 편집 데이터 제외)',
    toastRedactEmbedSkippedSavedSelected: '선택한 도형을 저장했습니다 (가리기 포함 · 편집 데이터 제외)',
    toastRedactEmbedSkippedSavedAll: '전체 캔버스를 저장했습니다 (가리기 포함 · 편집 데이터 제외)',
    toastRedactSvgWarning: 'SVG에서는 가린 내용이 노출될 수 있습니다. 공유 시 주의가 필요합니다.',
    exportRedactSvgNotice: '가린 내용이 그대로 노출될 수 있습니다.',
  },
};

export function normalizeAppLang(value: unknown): AppLang | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase().replace(/_/g, '-');
  if (!v) return null;
  if (v === 'ja' || v.startsWith('ja-')) return 'ja-JP';
  if (v === 'ko' || v.startsWith('ko-')) return 'ko-KR';
  if (v === 'zh-tw' || v === 'zh-hk' || v === 'zh-mo' || v.includes('hant')) return 'zh-TW';
  if (v === 'zh' || v.startsWith('zh-')) return 'zh-CN';
  if (v === 'en' || v.startsWith('en-')) return 'en';
  return null;
}

export function detectBrowserLang(
  nav: Pick<Navigator, 'language' | 'languages'> | null = typeof navigator !== 'undefined' ? navigator : null,
): AppLang {
  if (!nav) return 'en';
  const candidates = [
    ...(Array.isArray(nav.languages) ? nav.languages : []),
    nav.language,
  ];
  for (const cand of candidates) {
    const matched = normalizeAppLang(cand);
    if (matched) return matched;
  }
  return 'en';
}

export function formatBackupTimestamp(
  savedAt: number,
  _lang?: AppLang,
  now: number = Date.now(),
): string {
  const d = new Date(savedAt);
  const n = new Date(now);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const hhmm = `${hh}:${mm}`;
  const sameYear = d.getFullYear() === n.getFullYear();
  const sameMonth = d.getMonth() === n.getMonth();
  const sameDay = d.getDate() === n.getDate();
  if (sameYear && sameMonth && sameDay) {
    return hhmm;
  }
  const md = `${d.getMonth() + 1}/${d.getDate()} ${hhmm}`;
  return sameYear ? md : `${d.getFullYear()}/${md}`;
}

export function formatBuildTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
}

export function getMessages(lang: AppLang): MessageCatalog {
  return MESSAGES[lang] ?? MESSAGES.en;
}

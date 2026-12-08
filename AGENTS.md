# AGENTS.md

SakuttoDraw を保守・改修する際の設計方針と不変条件（Invariants）です。

## 1. 構成と責務（一方向依存・直接インポート規約）

**互換バレルによる再エクスポートは禁止し、各モジュールは必要なシンボルを所有元から直接 import する。**
**`public/fonts/` と `src/generated/` は git 管理外の自動生成物（`npm run sync-assets` で `assets/fonts/` と上流パッケージから生成）であり、直接編集しないこと。**

- `src/utils/`: 純粋ユーティリティ層。`common.ts`（共通純粋ヘルパー）、`unicodeRange.ts`（CSS `unicode-range` 解析・一致判定・差集合・シリアライズの単一ソース）。
- `src/ui/iconDefs.ts`: 命令的 DOM 注入（`dom.ts`）と React（`components/Icon.tsx`）が共有する SVG アイコン定義の単一ソース。
- `src/excalidraw/`: `@excalidraw/excalidraw` 上流依存の隔離アダプタ層。
  - `domContract.ts`: 上流 DOM セレクタ・`data-testid`・ツール種別マップ・`PINNED_SELECTION_TOOL`・コンテキストメニュー非表示対象（`CTX_HIDDEN_TESTIDS`）。
  - `fontsAdapter.ts`: `Fonts.registered` / `Fonts.loadedFontsCache` アクセス・`Xiaolai` 解決の隔離。
- `src/services/`:
  - `filesDb.ts`: `IndexedDB`（`files-db` / `files-store`）のトランザクション統一ラッパー（`onabort`/`onerror`/`oncomplete` すべてで確実に `db.close()`）。
  - `canvasBackupDb.ts`: リセット前キャンバスの保存・復元・削除を担う `IndexedDB`（`sakutto-canvas-backup-db` / `backup-store`）ラッパーと直列化キュー。
  - `storageBridge.ts`: `localStorage`（`excalidraw`, `excalidraw-state`, `exq-annotator-prefs`）の永続化、`patchSavedAppState`、フォームファクタ／UI モード判定、デバウンス保存管理。
- `src/annotator/`:
  - `elementOps.ts`: 固定点選択展開（`expandSelectedElementIds`）・エクスポート対象抽出・API 経由の削除/複製。
  - `exportScale.ts`: 画像ヘッダ解析と上限制約（最大辺 `12288` / 総画素 `16_777_216`）に基づく動的エクスポートスケール計算。
  - `svgFontInliner.ts`: WASM 不使用の SVG 事前分割フォント埋め込み（`inlinePreSplitFontsIntoSvg` / `inlineFontFacesForCharMap`）。
  - `peleSvgFontInliner.ts`: Mermaid 非ネイティブ図種（`pele`）が生成する `data:image/svg+xml` に対するローカル WOFF2 手書きフォント自動埋め込み・`FontProfile` 切替および CJK パック DL 後の即時再適用（`CaptureUpdateAction.NEVER` で Undo 履歴非汚染）。
  - `apiActions.ts`: クリア（バックアップ連携含む）・背景色/ペン色変更・コピー/画像保存（`exportOpts.padding` に応じて `padding: 0 | 10`、デフォルト `0`）・ファイル開閉の `ExcalidrawImperativeAPI` 直結層。
  - `cjkFontManager.ts`: `Cache Storage`（`sakuttodraw-cjk-fonts`）に対する全 CJK パック（`CJK_LANG_ORDER`）の手動ダウンロード・全件一括照合・古い URL の自動整理・共有チャンク保護付き削除。
  - `jpGlyphOverride.ts`: 5 プロファイル（`default` / `ja` / `ko` / `zh-CN` / `zh-TW`、`preferredFontProfile` 未設定時は UI 言語に応じて自動選択）に対する `unicode-range` 厳密差集合ベースの多言語 CJK フォント差し替え・復元（手書き・標準・ポップ・コード各スロット）。
  - `redactProcessor.ts`: 黒塗り矩形の作成・色更新・スタイル隔離。
  - `quickAnnotator/`: ツールバー・その他メニュー・右上 2 ボタン・右クリックメニューへの最小限の DOM 注入とイベントガード。**標準 `.App-toolbar` を自前 React ツールバーへ全面置換しないこと**（Excalidraw 内部の `data-viewport-ui` 余白計測・`preferredSelectionTool` の挙動を維持するため）。
    - `constants.ts` / `dom.ts` / `runtime.ts` / `actions.ts`: 静的定義、DOM/共通 UI ビルダー、共有状態 `runtime` と `scheduleSync()`、`withBusyLock` 付き共通ユーザーアクション。
    - `toolbar.ts` / `extraToolsMenu.ts` / `contextMenu.ts` / `topRightBar.ts` / `fillSwap.ts` / `fontPicker.ts` / `mermaidDialog.ts` / `redactDrag.ts` / `guards.ts`: 機能モジュール。**依存は「機能モジュール → `actions` / `runtime` / `dom` / `constants`」の一方向 DAG を厳守し、機能モジュールから `index.ts` や兄弟機能モジュールを import しないこと**（再同期は `runtime.ts` の `scheduleSync()` を使用）。
    - `index.ts`: `syncUI` / `bootQuickAnnotator` のみを公開する起動・同期エントリ（re-export 禁止）。
- `src/components/`: `Icon.tsx`・`PanelPrimitives.tsx`・`cjkFontStore.ts`・`useOutsideDismiss.ts` を基盤に、`PreferencesPanel.tsx`（テーマ・言語切替を含む環境設定）、`CustomSettingsPanel.tsx`、`FontSettingsPanel.tsx`（プロファイル・パック管理および `FontLicenseModal`）、`MainMenuExportSettings.tsx`、`SakuttoMainMenu.tsx`（バックアップ復元・削除 UI とビルド情報フッター）、`SakuttoRedactPanel.tsx` で React UI を構成。
- `src/App.tsx`: `<Excalidraw />` マウント、初回 1 回のみの `bootstrapCleanCanvas()`、`langCode` / `themeMode` / バックアップ状態管理、`FontLicenseModal` のルート描画、`onChange` のデバウンス保存委譲。
- `src/styles/`: `sakutto.css` を `@import` エントリとし、8 パーシャル（`base.css`・`excalidraw-overrides.css`・`toolbar.css`・`menus.css`・`context-menu.css`・`mobile.css`・`redact-and-fill.css`・`mermaid-dialog.css`）に分割。
- `src/i18n/messages.ts`: 5 ロケール（`en`, `ja-JP`, `zh-CN`, `zh-TW`, `ko-KR`）の UI 文言辞書とブラウザ言語自動判定。

## 2. 依存固定

- `@excalidraw/excalidraw` は `0.18.0-dabd83c` に厳密固定する（`^`/`~` なし）。別バージョンへ移行する際は `src/excalidraw/`（`domContract.ts`, `fontsAdapter.ts`）、`src/styles/excalidraw-overrides.css`、`scripts/sync-excalidraw-assets.mjs` を起点に再検証する。
- `package.json` の `overrides` はピンポイント指定を維持し、グローバル指定にしないこと（各メジャーツリーの互換性を壊す恐れがあるため）。

## 3. CSP と外部通信ゼロ

- `index.html` の CSP は `script-src 'self'`（`'unsafe-eval'` / `'wasm-unsafe-eval'` 不可）、`connect-src 'self' blob: data:`、`font-src 'self' data:`、`frame-src 'none'` / `child-src 'none'` / `object-src 'none'` を維持し、インライン `<script>` を置かない。
- `src/main.tsx` は `import './initAssetPath'` の後に `await import('./App')` を動的インポートする順序を維持する（静的 `import` にすると `EXCALIDRAW_ASSET_PATH` 設定前に `@excalidraw/excalidraw` が評価される）。
- `vite.config.ts` の `stripExcalidrawCdn`（`https://esm.sh/...` フォールバック URL 除去）は本番 Rolldown `transform` と開発 `optimizeDeps.rolldownOptions.plugins` の両方で適用し続ける。

## 4. WASM 不使用の SVG フォント埋め込み

- 内蔵 WOFF2 WASM サブセッターは `new Function()` を呼ぶため厳格 CSP 下で `EvalError` になる。
- `runInstantExportWithApi` の SVG 書き出しでは必ず `skipInliningFonts: true` を指定し、`inlinePreSplitFontsIntoSvg` で `Fonts.registered` から使用文字の `unicode-range` に一致する事前分割済み `.woff2` チャンクのみを Base64 化して `<defs><style class="style-fonts">` へ挿入する。

## 5. 再発防止ルール

1. **`installTextAutoResizeGuard()`（`src/annotator/quickAnnotator/guards.ts`）**: `pointerdown` 直後にツールロック OFF 時は `activeTool.type` が `'selection'` へ戻るため、`onPointerMove` / `onPointerUp` で `isTextToolActive()` を再チェックしないこと（`downPos` と `pointerId` のみで判定する）。
2. **デバウンス保存の競合防止（`src/services/storageBridge.ts`）**: キャンバスを破壊的に書き換える処理（`runInstantResetWithApi`, `runDirectFileLoadWithApi` 等）の先頭で必ず `cancelPendingScenePersist()` を呼ぶ。
3. **`bootstrapCleanCanvas()` の単一実行（`src/App.tsx`）**: `App.tsx` の初回初期化で 1 回のみ実行し、`bootQuickAnnotator()` 内で再実行しない。
4. **`scripts/sync-excalidraw-assets.mjs`**: 縮小済み変数名に依存しない解析を維持し、`ja` / `ko` / `zh` のいずれかが 0 件なら例外で停止する。
5. **CJK フォント差し替えの重複防止（`src/annotator/jpGlyphOverride.ts`）**: `Fonts.registered` の既存エントリ（`Xiaolai` 等）に各プロファイルのチャンクを追加する際は、必ず既存チャンクの `unicode-range` から差し替え担当コードポイントを差集合で除外し、二重フェッチおよび SVG 重複埋め込みを防ぐこと。
6. **契約テスト（`src/__tests__/upstreamContract.test.ts`）**: `CTX_HIDDEN_TESTIDS` と `excalidraw-overrides.css` の 1 対 1 一致、`quickAnnotator/` 内の一方向 DAG、バレル re-export ゼロ、CSS stacking-context 隔離（`src/styles/` で生 `z-index` 禁止、`var(--exq-z-*)` または `isolation: isolate` 内許可リストのみ）、および全 CJK パック／ランタイムキャッシュディレクトリの整合を維持すること。
7. **`FontLicenseModal` のメインメニュー分離（`src/App.tsx` / `src/components/FontSettingsPanel.tsx`）**: `MainMenu` サブメニュー内に閉じ込めると Excalidraw の document-level outside-click で誤閉鎖されるため、`App.tsx` ルートに独立描画し `data-prevent-outside-click="true"` と backdrop の `pointerdown`+`click` 一致判定を維持すること。
8. **選択ツールピン留めとモバイルレイヤー操作（`domContract.ts` / `toolbar.ts` / `contextMenu.ts`）**: `preferredSelectionTool` は `PINNED_SELECTION_TOOL`（`selection`）固定としフルモードでのラッソ切替をブロックする。モバイルコンテキストメニューのレイヤーショートカットは Excalidraw ルートコンテナへディスパッチすること。

## 6. PWA・フォントキャッシュ・多言語

- `vite.config.ts` の `base: './'` およびマニフェストの `start_url: './'`, `scope: './'`、`lang: 'en'`、PNG アイコンを維持し、サブパス（`/SakuttoDraw/`）でも同一ビルドで動作させる。
- `vite.config.ts` の `CJK_RUNTIME_FONT_DIRS` に含まれる CJK フォントパックはプリキャッシュせず、`runtimeCaching`（`CacheFirst`, `sakuttodraw-cjk-fonts`）＋環境設定内の手動 DL / 削除とする。Mermaid / Pele / CodeMirror はオフライン対応のため SW プリキャッシュ対象に含め、`manifestTransforms` で未使用チャンク（`subset-shared*`, `subset-worker*`, `minimap-*`, 5 ロケール以外の翻訳）を除外する。
- `deleteLanguageFontSet` では `computeExclusiveFilesForDeletion` で他言語セットとの共有チャンクを保護し、`isLanguageSetCached` は `cache.keys()` で全チャンクを照合する。
- UI 文言の追加・変更時は 5 ロケール（`en`, `ja-JP`, `zh-CN`, `zh-TW`, `ko-KR`）すべてを更新する。

## 7. 変更後の必須検証

クリーンチェックアウト直後など `src/generated/` が未生成の場合は先に `npm run sync-assets` を実行する（`predev` / `prebuild` / `pretest` は自動実行）。

1. `npm run lint`（Biome）および `npm run typecheck`（`tsc --noEmit` + `tsconfig.node.json`）がエラー 0 件でパスすること。
2. `npm run test` が全件パスすること。
3. `npm run build`（`tsc --noEmit` + Vite + `dist/sw.js` 生成）がエラー 0 件で完了すること。
4. `npm run verify-dist` で `dist/` に `esm.sh`・`.map`・ローカル絶対パス・重複フォント・除外対象チャンクが含まれないこと、および strict CSP を満たすことを確認すること。
5. `python -m unittest scripts/test_build_jp_font_chunks.py` がパスすること。
6. UI・CSP・エクスポート変更時は `/SakuttoDraw/` サブパス配信で実測し、外部リクエスト 0 件・CSP 違反 0 件・コンソールエラー 0 件・404 エラー 0 件を確認すること。

## 8. ドキュメント用スクリーンショット

README 用スクリーンショット（`docs/images/*.webp`）を撮影・更新する場合は [docs/SCREENSHOT_GUIDE.md](docs/SCREENSHOT_GUIDE.md) に従うこと。

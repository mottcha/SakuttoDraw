# ドキュメント用スクリーンショット撮影規約

全 5 言語で 1 ピクセル単位の位置・解像度一致を保つため、UI メニューからのファイル読込（`scrollToContent` で中央寄せされ `scrollX/scrollY` がズレる）や `Shift+1`（ズームフィット）は使わず、**`localStorage` / `IndexedDB` への直接注入＋`scrollX: 0, scrollY: 0, zoom: { value: 1 }` 固定**で撮影する（`chrome-devtools` MCP の `emulate` + `evaluate_script` + `take_screenshot`）。

## 1. ヒーロー画面（`docs/images/screenshot-<lang>.webp`）

- **ソース**: `docs/images/sources/hero-<lang>.excalidraw`
- **ビューポート**: `width: 970, height: 590, deviceScaleFactor: 2`（元解像度 `1940 × 1180`）。
- **状態注入**:
  - `IndexedDB`（`files-db` v2 / `files-store`）へ `doc.files` を投入。
  - `localStorage['exq-annotator-prefs']` に `lang`・`preferredFontProfile`・`stylesPanelMode: 'compact'`・`quickOpts.autoResetOnOpen: false` を設定。
  - `localStorage['excalidraw']` に `doc.elements`、`localStorage['excalidraw-state']` に `{ viewBackgroundColor: '#f8f9fa', scrollX: 0, scrollY: 0, zoom: { value: 1 }, currentItemStrokeColor: '#c2255c', currentItemFontFamily: 5, selectedElementIds: {} }` を設定。
- **撮影・加工**: アプリ起動後 `document.fonts.ready` を待機し、`[data-testid="toolbar-text"]` を選択（メニュー／トースト非表示）して撮影。`1940 × 1180` → **`1720 × 1046`**（LANCZOS）へリサイズし、WebP（`quality=90`）で保存する。

## 2. フォント作例（`docs/images/font-example-<lang>.webp`）

- **ソース**: `docs/images/sources/font-example-<lang>.excalidraw`
- **ビューポート**: `width: 1280, height: 760, deviceScaleFactor: 2`（元解像度 `2560 × 1520`）。
- **状態注入**: 同様に `lang`・`preferredFontProfile`・`quickOpts.autoResetOnOpen: false`、`scrollX: 0, scrollY: 0, zoom: { value: 1 }`、`viewBackgroundColor: '#f1f3f5'` で開く。
- **撮影・加工**: `document.fonts.ready` 待機後に撮影し、`(32, 216, 2528, 1144)`（CSS 座標 `(16, 108, 1264, 572)` × 2）でクロップ → **`1720 × 639`**（LANCZOS）へリサイズし、WebP（`quality=92`）で保存する。

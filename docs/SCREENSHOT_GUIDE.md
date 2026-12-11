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

## 3. Social Preview / OGP 画像（`public/social-preview.png`）

- **ソース**: `docs/images/sources/social-preview.html`
- **事前準備**: `npm run sync-assets` を実行し、`public/fonts/`・`src/generated/cjkFontManifest.json` を揃える（外部 CDN 不使用で `Excalifont`・`Nunito`・`SetoJP`・`KoHand`・`Xiaolai`・`TwHand`・各言語 Sans をローカル配信から読み込む）。
- **ビューポート・仕様**: `width: 1280, height: 640, deviceScaleFactor: 1`、不透明 RGB PNG、容量 **1 MB 未満**。
- **セーフエリア確認**: `?guide=1` を付けて開くと上下左右 `76 px` のセーフエリア枠（GitHub 公式テンプレートの 40pt 余白比率と同等）が表示される。重要要素が枠内に収まること、および横幅 `360 px` 縮小時の可読性を確認する。
- **撮影・配置**: リポジトリルートをローカル HTTP サーバーで配信し、`data-ready="true"`（`document.fonts.ready` 完了）後に `1280 × 640` を撮影・RGB PNG 最適化して **`public/social-preview.png`** に保存する。
  - GitHub Pages の `og:image`（`index.html`）はこのファイルを直接参照し、`vite.config.ts` により Service Worker のプリキャッシュ対象からは除外される。
  - GitHub リポジトリ本体の Social preview へ反映する場合は、Settings → General → Social preview から `public/social-preview.png` をアップロードする。

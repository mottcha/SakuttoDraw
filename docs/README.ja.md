<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">English</a> ·
  <strong>日本語</strong> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  Excalidraw ベースのスクショ注釈＆ホワイトボード PWA。<br />
  ローカル完結 · 外部通信なし · オフライン対応 · 日本語 / 韓国語 / 中国語フォント対応
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="images/screenshot-ja.webp" alt="SakuttoDraw スクリーンショット注釈の例" width="860" />
</p>

---

## 特徴

- **貼って、描いて、くっきりコピー。**  
  ペンでの書き込み、機密部分の黒塗り、PNG / SVG のコピーや保存までワンクリックで行えます。貼り付けた画像や文字サイズに合わせて、書き出し解像度も自動で最適化します。

- **毎回リセット。でも、すぐ戻せる。**  
  開くたびにまっさらなキャンバスになり、すぐ描き始められます。前の作業は自動で保存されるので、いつでも再開できます。

- **日本語も、韓国語も、中国語も、きれいに書ける。**  
  手書き・標準・ポップ・コード・コード（手書き風）の 5 書体すべてで、それぞれの言語に合ったフォントを使えます。

- **外部通信は、一切なし。**  
  クラウド同期や外部 CDN は使わず、フォントを含むすべてのアセットをセルフホストしており、厳格な CSP で外部への通信を遮断しています。

- **オフラインでも、そのまま動く。**  
  PWA としてインストールでき、オフライン環境でも動作します。フォントパックは必要なものだけ個別にダウンロード・削除できます。

## 日本語フォント

<p align="center">
  <img src="images/font-example-ja.webp" alt="SakuttoDraw 日本語フォント作例" width="860" />
</p>

- **手書き**: Excalifont + KosefontP-JP ベース（SetoJP）
  - 日本語字形を正しく表示できる、瀬戸フォント系の親しみやすい手書き書体
- **標準**: BIZ UDPGothic Bold
  - 仕様書や資料でも読みやすいモダンな UD ゴシック
- **ポップ**: Lilita One + GenSenRounded2 PJP ベース（SakuttoJpPop）
  - 見出しや強調に映える、太さと丸みの揃った極太丸ゴシック（源泉丸ゴシック Heavy）
- **コード**: UDEV Gothic / LG ベース（SakuttoCode）
  - 半角・全角 1:2 揃え、罫線文字、合字（リガチャ）の ON/OFF に対応
- **コード（手書き風）**: Comic Shanns (1:2) + KosefontP-JP ベース（SetoJP）
  - 横幅を 1:2 に揃えた、メモ書き風の日本語対応等幅コード書体

※ Web 向けの最適化（サブセット化など）に伴い、一部フォントは OFL 1.1 の RFN 条項に従って改称しています。

> **他言語のフォント**: 設定で優先フォントを変更すると、[英語](../README.md)・[韓国語](README.ko.md)・[簡体字中国語](README.zh-CN.md)・[繁体字中国語](README.zh-TW.md) の書体に切り替えられます（各リンク先に書体一覧と作例があります）。

---

## 開発・ビルド

```bash
npm install
npm run dev      # 開発サーバー起動
npm run test     # テスト実行
npm run build    # 本番ビルド (dist/)
```

---

## ライセンス・クレジット

- **ソースコード**: [MIT License](../LICENSE)
- **描画エンジン**: [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License）
- **OSS・同梱フォント**: [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt) に著作権表示・ライセンス全文を記載

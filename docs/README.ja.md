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
  Excalidraw ベースのスクショ注釈＆ホワイトボード。<br />
  ローカル完結 · 外部通信なし · オフライン PWA · 日本語 / 韓国語 / 中国語フォント対応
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

## Excalidraw からの変更点

- **貼って、描いて、すぐコピー。**  
  ペンでの書き込み、機密部分の黒塗り、PNG / SVG のコピーや保存をすべてワンクリックで行えます。

- **日本語も、韓国語も、中国語も、きれいに書ける。**  
  手書き・標準・ポップ・コード・コード（手書き風）の 5 書体すべてで、それぞれの言語に合ったフォントを使えます。

- **外部通信は、一切なし。**  
  クラウド同期や外部 CDN は使わず、フォントを含むすべてのアセットをセルフホスト。厳格な CSP で外部への通信を遮断しています。

- **オフラインでも、そのまま動く。**  
  PWA としてインストールでき、オフライン環境でも動作します。フォントパックは必要なものだけ個別にダウンロード・削除できます。

- **すぐ開いて、すぐ終われる工夫。**  
  起動時の自動リセット・直前の復元・確認ダイアログの省略で、すぐ作業に入れます。  
  枠線と塗りつぶしの色をワンクリックで切り替えられるほか、出力モード別の自動調整にも対応しています。

## 日本語フォント

<p align="center">
  <img src="images/font-example-ja.webp" alt="SakuttoDraw 日本語フォント作例" width="860" />
</p>

- **手書き**: Excalifont + SetoJP（瀬戸フォント系）
  - Excalidraw 採用の Xiaolai Font では一部漢字が中国語字形になるため、元となった瀬戸フォントから誤字修正された KosefontP-JP を採用
- **標準**: BIZ UDPGothic Bold
  - フォーマルな場面や資料でも読みやすいモダンな UD フォントを採用
- **ポップ**: Lilita One + GenSenRounded2 PJP（源泉丸ゴシック Heavy）
  - 日本語フォールバックがない Lilita One に、太さ・丸みのバランスが揃う極太丸ゴシックを追加
- **コード**: SakuttoCode / SakuttoCode LG（UDEV Gothic ベース）
  - 半角 1:2 揃え・罫線文字・合字（リガチャ）ON/OFF に対応
  - UDEV Gothic / LG をベースにサブセット化（OFL 1.1 の RFN 条項に従い改称）
- **コード（手書き風）**: Comic Shanns (1:2) + SetoJP
  - 標準の手書き風コードの横幅を調整し、SetoJP（瀬戸フォント系）を追加して日本語に完全対応

> **他言語のフォント**: 設定で優先フォントを変更すると、[英語](../README.md)・[韓国語](README.ko.md)・[簡体字中国語](README.zh-CN.md)・[繁体字中国語](README.zh-TW.md) の書体に切り替えられます（各リンク先に書体一覧と作例があります）。

---

## 開発・ビルド

```bash
npm install
npm run dev      # 開発サーバー起動
npm run test     # テスト実行
npm run build    # 本番ビルド (dist/)
```

`main` ブランチへのプッシュで `.github/workflows/deploy.yml` により GitHub Pages へデプロイされます。

---

## ライセンス・クレジット

- 本リポジトリのソースコードは [MIT License](../LICENSE) のもとで公開されています。
- 描画エンジンとして [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License）を使用しており、その他のバンドル済み OSS ライブラリおよび同梱フォントの著作権表示・ライセンス全文は [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt) に記載しています。

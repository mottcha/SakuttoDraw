<p align="center">
  <img src="public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <strong>日本語</strong> ·
  <a href="docs/README.en.md">English</a> ·
  <a href="docs/README.ko.md">한국어</a> ·
  <a href="docs/README.zh-CN.md">简体中文</a> ·
  <a href="docs/README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  Excalidraw をベースに、スクリーンショットへの素早い注釈付けと画像書き出しに用途を絞ったローカル完結の Web アプリ（PWA）です。<br />
  リアルタイム共同編集やクラウド共有機能はなく、描画・画像書き出しをすべてブラウザ内で完結させます。
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="docs/images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="docs/images/screenshot-ja.webp" alt="SakuttoDraw スクリーンショット注釈の例" width="860" />
</p>

---

## Excalidraw からの変更点

- **貼って、描いて、すぐコピー。**  
  スクリーンショットへの注釈に最適化されたUI。  
  ペンでの書き込みも、シークレットの黒塗りも、PNG/SVGでのクリップボードコピーや画像保存も、すべてボタンひとつで完結します。

- **日中韓4言語それぞれに最適化された5つの書体。**  
  手書き・標準・ポップ・コード・コード（手書き風）の5種類すべてを、日本語・韓国語・簡体字中国語・繁体字中国語それぞれの自然な字形で美しく表示。  
  優先フォントはいつでも切り替えられ、日本語の手書きフォントで一部の漢字が中国語の字形になってしまう違和感も解消しました。

- **外部への通信は、一切なし。**  
  クラウド同期も、外部CDNへのアクセスもありません。  
  フォントを含むすべてのアセットをセルフホストし、厳格な CSP で外部通信を完全に遮断。

- **完全オフラインで動くPWA対応。必要なフォントだけを手元に。**  
  PWAに対応し、ローカルアプリのような軽快な操作感を実現しました。  
  書体ごとのフォントパックは必要な分だけ個別にダウンロード・削除できるため、オフライン環境でも無駄なく快適に使えます。

- **日々のワークフローを加速する、細部へのこだわり。**
  - 起動時リセット
  - リセット前の自動バックアップ（直前のキャンバスへの復元）
  - デフォルトのペン色・背景色、確認ダイアログのスキップ、洗練された右クリックメニュー
  - 線と背景の入れ替え（`Shift+X`）
  - 出力モード（スクリーンショット / 図解）の切り替えに応じたエクスポートの自動最適化
  - エクスポート時の自動スケール調整 などなど...

## 日本語フォント

<p align="center">
  <img src="docs/images/font-example-ja.webp" alt="SakuttoDraw 日本語フォント作例" width="860" />
</p>

- **手書き**: Excalifont + SetoJP（瀬戸フォント系）
  - Excalidraw 採用の Xiaolai Font では一部漢字が中国語字形になるため、元となった瀬戸フォントから誤字修正された KosefontP-JP を採用
- **標準**: BIZ UDPGothic Bold
  - フォーマルな場面や資料でも読みやすいモダンな UD フォントを採用
- **ポップ**: Lilita One + Mochiy Pop P One
  - 日本語フォールバックがない Lilita One に、見出しや強調に映えるポップ書体を追加
- **コード**: SakuttoCode / SakuttoCode LG（UDEV Gothic ベース）
  - 半角 1:2 揃え・罫線文字・合字（リガチャ）ON/OFF に対応
  - UDEV Gothic / LG をベースにサブセット化（OFL 1.1 の RFN 条項に従い改称）
- **コード（手書き風）**: Comic Shanns (1:2) + SetoJP
  - 標準の手書き風コードの横幅を調整し、SetoJP（瀬戸フォント系）を追加して日本語に完全対応

> **優先フォントの設定**: 「フォント設定」から **韓国語**（Gamja Flower / Pretendard / Jua / D2Coding）・**簡体字中国語**（Xiaolai / Noto Sans SC / LXGW 975 Yuan / Sarasa SC）・**繁体字中国語**（AllSeto / Noto Sans TC / GenSenRounded2 TW / Sarasa TC）・**標準（英語）** へ切り替えられます。詳細は各言語版 README（[English](docs/README.en.md) / [한국어](docs/README.ko.md) / [简体中文](docs/README.zh-CN.md) / [繁體中文](docs/README.zh-TW.md)）をご覧ください。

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

- 本リポジトリのソースコードは [MIT License](LICENSE) のもとで公開されています。
- 描画エンジンとして [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License）を使用しており、その他のバンドル済み OSS ライブラリおよび同梱フォントの著作権表示・ライセンス全文は [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt) に記載しています。

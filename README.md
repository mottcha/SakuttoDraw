<p align="center">
  <img src="public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  Excalidraw をベースに、スクリーンショットへの素早い注釈付けと画像書き出しに用途を絞ったローカル完結のWeb アプリ（PWA）です。<br />
  リアルタイム共同編集やクラウド共有機能はなく、描画・画像書き出しをすべてブラウザ内で完結させます。
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="docs/images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="docs/images/screenshot.png" alt="SakuttoDraw" width="860" />
</p>

---

## Excalidraw からの変更点

- **貼って、描いて、すぐコピー**  
  スクショ注釈に特化したUIに最適化。
  ペンや黒塗り、PNG / SVG でのクリップボードへのコピーや画像保存もボタン一つで！
- **日本語向けに最適化した5種類のフォント**  
  手書き・標準・ポップ・コード・コード（手書き風）すべてで自然な日本語表示に対応。  
  手書きフォントで一部の漢字が中国語字形になってしまう問題も解消しています。

- **外部通信ゼロ**  
  クラウド同期や外部 CDN へのアクセスは一切ありません。  
  フォントを含む全アセットをセルフホストし、厳格な CSP で外部通信を遮断しています。

- **オフライン完結（PWA）& 必要なフォントだけ事前キャッシュ**  
  PWA としてローカルアプリのように使えます。  
  オフラインでも使えるよう、日本語・韓国語・中国語のフォントを必要な分だけ明示的にダウンロードできます。

- **日々の注釈作業を速くする独自設定**  
  起動時リセット、リセット前の自動バックアップ（以前のキャンバスに戻す）、デフォルトのペン色・背景色、確認スキップ、モダンな右クリックメニュー、線と背景の入れ替え（Shift+X）、PC ミニウィンドウ向けの自動コンパクト表示や Safari Adaptive Dark Mode 対応など

  出力モード（スクショ / 図解）の切り替えによるエクスポートの自動最適化や自動スケール調整、すぐ保存 / 保存先を選ぶ の切り替えにも対応しています。

## 日本語フォント

<p align="center">
  <img src="docs/images/font-example.webp" alt="SakuttoDraw" width="860" />
</p>

- 手書き: Excalifont + SetoJP（瀬戸フォント系）
  - Excalidraw採用のXiaolai Fontでは一部漢字が中国語字形になるため、元となった瀬戸フォントから誤字修正されたKosefontP-JPを採用
- 標準: BIZ UDPGothic Bold
  - フォーマルな場面でも使いやすいモダンなUDフォントを採用
- ポップ: Lilita One + Mochiy Pop P One
  - 日本語フォールバックがないLilita Oneに、見出しや強調に映えるポップ書体を追加
- コード: SakuttoCode（UDEV Gothicベース）
  - 半角 1:2 揃え・罫線文字・合字 ON/OFF に対応。
  - UDEV Gothic / LG をベースにサブセット化（OFL 1.1 のRFN条項に従い改称）
- コード（手書き風）: Comic Shanns (1:2) + SetoJP
  - 標準の手書き風コードの横幅を調整し、さらにSetoJP（瀬戸フォント系）を追加し、日本語に完全対応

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

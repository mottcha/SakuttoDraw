<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <strong>繁體中文</strong>
</p>

<p align="center">
  基於 Excalidraw 的截圖標註與白板工具。<br />
  純本機運作 · 零外部連線 · 離線可用 PWA · 支援中日韓字型
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="images/screenshot-zh-TW.webp" alt="SakuttoDraw 截圖標註範例" width="860" />
</p>

---

## 相較於 Excalidraw 的改進

- **貼上、標註，立刻複製。**  
  用畫筆標記、把機密資訊塗黑，以及複製或儲存 PNG / SVG，全都能一鍵完成。

- **中文、日文、韓文，都能寫得好看。**  
  手寫、標準、POP 體、程式碼、程式碼（手寫風）這 5 種樣式，都能使用符合各語言習慣的字型。

- **完全沒有外部連線。**  
  不使用雲端同步或外部 CDN，包含字型在內的所有資源皆自行託管，並以嚴格的 CSP 封鎖外部連線。

- **離線也能照常使用。**  
  可安裝為 PWA，離線環境也能正常運作。字型包可依需求個別下載或刪除。

- **一開就畫，快速收尾。**  
  開啟時自動重設、還原上一個畫布與略過確認對話框，打開即可直接開始。  
  除了能一鍵互換框線與填滿顏色，也支援依匯出模式自動調整設定。

## 繁體中文字型

<p align="center">
  <img src="images/font-example-zh-TW.webp" alt="SakuttoDraw 繁體中文字型範例" width="860" />
</p>

- **手寫**: Excalifont + SakuttoTwHand（基於 cjkFonts AllSeto v1.11）
  - 採用專為繁體中文補字與字形校正的 AllSeto，保留溫潤手寫筆觸並符合繁體閱讀習慣
- **標準**: Noto Sans TC SemiBold（思源黑體）
  - 適合規格書、簡報與螢幕說明的現代無襯線黑體
- **POP 體**: Lilita One + GenSenRounded2 TW（源泉圓體 Heavy）
  - 補齊 Lilita One 缺少中文替代字型的空缺，圓潤醒目，適合標題與重點強調
- **程式碼**: Sarasa Mono TC / Sarasa Fixed TC（更紗黑體）
  - 支援中英文 1:2 等寬對齊、框線字元與程式連字（Ligatures）開關
- **程式碼（手寫風）**: Comic Shanns (1:2) + SakuttoTwHand
  - 調整手寫等寬字型的橫向比例並搭配 AllSeto 繁體手寫字形，適合終端機指令與筆記標註

> **其他語言字型**：在設定中變更偏好字型，即可切換為[英文](../README.md)、[日文](README.ja.md)、[韓文](README.ko.md)或[簡體中文](README.zh-CN.md)字型（各連結內附有字型列表與範例）。

---

## 開發與建置

```bash
npm install
npm run dev      # 啟動開發伺服器
npm run test     # 執行測試
npm run build    # 正式建置 (dist/)
```

推送至 `main` 分支後，會由 `.github/workflows/deploy.yml` 自動部署至 GitHub Pages。

---

## 授權與致謝

- 本專案原始碼採用 [MIT License](../LICENSE) 釋出。
- 繪圖引擎採用 [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License），其他內建開源函式庫與隨附字型的版權聲明與完整授權條款請參閱 [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt)。

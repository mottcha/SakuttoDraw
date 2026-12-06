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

## 主要特色

- **貼上、標註，清晰複製。**  
  畫筆標記、機密資訊塗黑，到 PNG / SVG 複製與儲存皆可一鍵完成，並依貼上的圖片與文字大小自動最佳化匯出解析度。

- **每次重設，也能隨時還原。**  
  每次開啟都會自動重設畫布，立刻就能開始繪圖；上一次的畫布會自動備份，隨時都能還原繼續編輯。

- **中文、日文、韓文，都能寫得好看。**  
  手寫、標準、POP 體、程式碼、程式碼（手寫風）這 5 種樣式，皆搭配符合各語言習慣的字型。

- **完全沒有外部連線。**  
  不使用雲端同步或外部 CDN，包含字型在內的所有資源皆自行託管，並以嚴格的 CSP 封鎖外部連線。

- **離線也能照常使用。**  
  可安裝為 PWA，離線環境也能正常運作。字型包可依需求個別下載或刪除。

## 繁體中文字型

<p align="center">
  <img src="images/font-example-zh-TW.webp" alt="SakuttoDraw 繁體中文字型範例" width="860" />
</p>

- **手寫**: Excalifont + cjkFonts AllSeto v1.11 基底（SakuttoTwHand）
  - 保留溫潤手寫筆觸並符合繁體閱讀習慣的手寫字型
- **標準**: Noto Sans TC SemiBold 基底（SakuttoTwSans）
  - 適合規格書、簡報與螢幕說明的現代無襯線黑體（思源黑體）
- **POP 體**: Lilita One + GenSenRounded2 TW Heavy 基底（SakuttoTwPop）
  - 補足 Lilita One 的中文字形，圓潤醒目，適合標題與重點強調（源泉圓體）
- **程式碼**: Sarasa Mono TC / Sarasa Fixed TC 基底（SakuttoTwCode）
  - 支援中英文 1:2 等寬對齊、框線字元與程式連字（Ligatures）開關（更紗黑體）
- **程式碼（手寫風）**: Comic Shanns (1:2) + cjkFonts AllSeto v1.11 基底（SakuttoTwHand）
  - 橫寬對齊 1:2 的手寫風等寬程式碼字型，搭配繁體手寫字形，適合終端機指令與筆記標註

※ 因應 Web 最佳化（如子集化等處理），部分字型已依照 OFL 1.1 的 RFN 條款更名。

> **其他語言字型**：在設定中變更「優先字型」，即可切換為[英文](../README.md)、[日文](README.ja.md)、[韓文](README.ko.md)或[簡體中文](README.zh-CN.md)字型（各連結內皆附有字型清單與範例）。

---

## 開發與建置

```bash
npm install
npm run dev      # 啟動開發伺服器
npm run test     # 執行測試
npm run build    # 正式建置 (dist/)
```

---

## 授權與致謝

- **原始碼**: [MIT License](../LICENSE)
- **繪圖引擎**: [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License）
- **開源函式庫與內建字型**: 版權聲明與完整授權條款請見 [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt)

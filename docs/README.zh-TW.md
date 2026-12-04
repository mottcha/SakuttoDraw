<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">日本語</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <strong>繁體中文</strong>
</p>

<p align="center">
  以 Excalidraw 為基礎，專注於截圖快速標註與圖片匯出的本機獨立 Web 應用（PWA）。<br />
  不含即時協作或雲端分享功能，所有繪圖與圖片匯出皆完全在瀏覽器內執行。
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
  專為截圖標註量身打造的介面。  
  無論是用畫筆標記、把機密資訊塗黑，還是以 PNG/SVG 複製到剪貼簿或儲存圖片，全都能一鍵完成。

- **為中日韓 4 種語言量身打造的 5 款字型。**  
  手寫、標準、POP 體、程式碼、程式碼（手寫風）5 種樣式皆採用符合日文、韓文、簡體中文與繁體中文習慣的自然字形。  
  可隨時切換偏好的字型設定，徹底解決預設手寫字型中部分漢字字形偏向其他地區寫法的違和感。

- **絕無任何外部連線。**  
  沒有雲端同步，也不會向外部 CDN 發出任何請求。  
  包含字型在內的所有資源皆自行託管，並以嚴格的 CSP 全面封鎖外部連線。

- **完整離線 PWA 支援，只留下需要的字型。**  
  支援安裝為 PWA，帶來宛如本機應用程式般的輕快操作感。  
  各風格的字型包皆可依需求個別下載或刪除，離線環境也能無負擔、流暢使用。

- **加速日常工作流程的細節講究。**
  - 開啟時自動重設
  - 重設前自動備份（**還原上一個畫布**）
  - 預設畫筆與背景顏色、略過確認對話框、俐落的右鍵選單
  - 線條與填色互換（`Shift+X`）
  - 依匯出模式（**截圖 / 畫布**）切換自動最佳化設定
  - 匯出時自動調整縮放比例，還有更多貼心設計……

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

> **偏好字型設定**：可於**字型設定**中切換至**日文**（SetoJP / BIZ UDPGothic / Mochiy Pop / SakuttoCode）、**韓文**（Gamja Flower / Pretendard / Jua / D2Coding）、**簡體中文**（Xiaolai / Noto Sans SC / LXGW 975 Yuan / Sarasa SC）或**標準（英文）**設定檔。詳情請參閱各語言版本 README（[日本語](../README.md) / [English](README.en.md) / [한국어](README.ko.md) / [简体中文](README.zh-CN.md)）。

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

<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">日本語</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.ko.md">한국어</a> ·
  <strong>简体中文</strong> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  基于 Excalidraw 构建，专注于截图快速批注与图片导出的本地运行 Web 应用（PWA）。<br />
  移除实时协作与云端分享功能，所有绘图与图片导出均在浏览器本地完成。
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="images/screenshot-zh-CN.webp" alt="SakuttoDraw 截图批注示例" width="860" />
</p>

---

## 相比 Excalidraw 的改进

- **粘贴、标注，即刻复制。**  
  专为截图批注打造的精简界面。  
  无论是画笔标注、敏感信息涂黑，还是以 PNG/SVG 格式复制到剪贴板或保存图片，全都一键直达。

- **专为中日韩 4 种语言优化的 5 款字体。**  
  手写、标准、POP体、代码、代码（手写风）5 种风格均提供日语、韩语、简体中文与繁体中文各自地道美观的字形。  
  可随时切换优先字体，彻底消除默认手写字体中跨语种异形字的违和感。

- **零外部网络通信。**  
  没有云端同步，也不访问任何外部 CDN。  
  包括字体在内的全部资源均自托管，并通过严格的 CSP 策略彻底阻断外部连接。

- **纯离线 PWA 支持，按需缓存所需字体。**  
  支持作为 PWA 安装，带来如本地应用般的轻快操作体验。  
  各风格字体包可按需单独下载或删除，离线环境下也能轻量、流畅地使用。

- **加速日常工作流的细节打磨。**
  - 启动时自动重置
  - 重置前自动备份（**恢复上一个画布**）
  - 默认画笔与背景色、跳过确认弹窗、精炼的右键菜单
  - 描边与填充互换（`Shift+X`）
  - 随导出模式（**截图 / 画布**）切换自动优化导出参数
  - 导出时自动调整缩放倍率，以及更多贴心细节……

## 简体中文字体

<p align="center">
  <img src="images/font-example-zh-CN.webp" alt="SakuttoDraw 简体中文字体示例" width="860" />
</p>

- **手写**: Excalifont + Xiaolai（小赖字体）
  - 兼具手写亲和力与清晰字形，与 Excalifont 风格自然融合
- **标准**: Noto Sans SC SemiBold（思源黑体）
  - 适用于技术文档、说明图解与屏幕演示的现代无衬线黑体
- **POP体**: Lilita One + SakuttoScPop（基于霞鹜 975 圆体 Bold）
  - 弥补 Lilita One 缺少中文回退的不足，圆润饱满，适合醒目标题与重点强调
- **代码**: Sarasa Mono SC / Sarasa Fixed SC（更纱黑体）
  - 支持中西文 1:2 严格等宽对齐、制表符与编程连字（Ligatures）开关
- **代码（手写风）**: Comic Shanns (1:2) + Xiaolai（小赖字体）
  - 调整手写等宽代码字宽比例并搭配小赖字体，适合轻松的终端命令与批注说明

> **优先字体设置**：可在**字体设置**中切换至**日语**（SetoJP / BIZ UDPGothic / Mochiy Pop / SakuttoCode）、**韩语**（Gamja Flower / Pretendard / Jua / D2Coding）、**繁体中文**（AllSeto / Noto Sans TC / GenSenRounded2 TW / Sarasa TC）或**标准（英文）**配置。详情请参阅各语言版本 README（[日本語](../README.md) / [English](README.en.md) / [한국어](README.ko.md) / [繁體中文](README.zh-TW.md)）。

---

## 开发与构建

```bash
npm install
npm run dev      # 启动开发服务器
npm run test     # 运行测试
npm run build    # 生产构建 (dist/)
```

推送至 `main` 分支后，将通过 `.github/workflows/deploy.yml` 自动部署到 GitHub Pages。

---

## 许可证与致谢

- 本仓库源代码基于 [MIT License](../LICENSE) 开源。
- 绘图引擎基于 [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License），其他内置开源库与随附字体的版权声明及完整许可协议详见 [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt)。

<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">English</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <strong>简体中文</strong> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  基于 Excalidraw 的截图批注与白板工具。<br />
  纯本地运行 · 零外部请求 · 离线可用 PWA · 支持中日韩字体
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

## 主要特性

- **粘贴、标注，高清复制。**  
  画笔批注、敏感信息涂黑，以及 PNG / SVG 复制与保存均可一键完成；导出分辨率还会根据原图尺寸与文字大小自动优化。

- **每次自动重置，也能随时恢复。**  
  打开即进入空白画布，立刻开始绘制。上一次的画布会自动保存，随时可以恢复并继续编辑。

- **中日韩文字，都能美观呈现。**  
  手写、标准、POP体、代码、代码（手写风）5 种风格，均配有适配各语言的字体。

- **零外部网络请求。**  
  不依赖云端同步与外部 CDN，包括字体在内的全部资源均自托管，并通过严格的 CSP 策略阻断外部请求。

- **离线也能照常使用。**  
  支持作为 PWA 安装，离线环境下也能正常运行；字体包可按需单独下载或删除。

## 简体中文字体

<p align="center">
  <img src="images/font-example-zh-CN.webp" alt="SakuttoDraw 简体中文字体示例" width="860" />
</p>

- **手写**：Excalifont + Xiaolai（小赖字体）
  - 兼具手写亲和力与清晰字形，与 Excalifont 风格自然融合
- **标准**：基于 Noto Sans SC SemiBold（SakuttoScSans）
  - 现代无衬线黑体（思源黑体），清晰易读，适合技术文档、说明图解与屏幕演示
- **POP体**：Lilita One + 基于 Resource Han Rounded CN Heavy（SakuttoScPop）
  - 粗圆体（资源圆体），字重与圆润风格与 Lilita One 协调一致，适合醒目标题与重点强调
- **代码**：基于 Sarasa Mono SC / Sarasa Fixed SC（SakuttoScCode）
  - 等宽编程字体（更纱黑体），支持中西文 1:2 严格对齐、框线字符与编程连字（Ligatures）开关
- **代码（手写风）**：Comic Shanns (1:2) + Xiaolai（小赖字体）
  - 按 1:2 字宽比例调整的手写等宽字体，搭配小赖字体，适合轻松风格的终端命令与批注说明

注：因进行了面向 Web 的优化（如子集化等），部分字体已依照 OFL 1.1 的 RFN 条款更名。

> **其他语言字体**：在设置中更改优先字体，即可切换为[英文](../README.md)、[日语](README.ja.md)、[韩语](README.ko.md)或[繁体中文](README.zh-TW.md)字体（各链接内附字体列表与示例）。

---

## 开发与构建

```bash
npm install
npm run dev      # 启动开发服务器
npm run test     # 运行测试
npm run build    # 生产构建 (dist/)
```

---

## 许可证与致谢

- **源代码**：[MIT License](../LICENSE)
- **绘图引擎**：[@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw)（MIT License）
- **开源库与内置字体**：版权声明及完整许可协议见 [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt)

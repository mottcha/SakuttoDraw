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

## 相比 Excalidraw 的改进

- **粘贴、标注，即刻复制。**  
  画笔批注、敏感信息涂黑，以及 PNG / SVG 复制与保存，全都一键完成。

- **中日韩文字，都能写得好看。**  
  手写、标准、POP体、代码、代码（手写风）5 种风格，均配备贴合对应语言的字体。

- **零外部网络通信。**  
  不使用云端同步与外部 CDN，包括字体在内的全部资源均自托管，并通过严格的 CSP 阻断外部通信。

- **离线也能照常使用。**  
  支持作为 PWA 安装，离线环境下也能正常运行。字体包可按需单独下载或删除。

- **即开即用，快速收尾。**  
  支持启动时自动重置、恢复上一个画布及跳过确认弹窗，打开即可投入标注。  
  可一键互换边框与填充颜色，并支持按导出模式自动调整。

## 简体中文字体

<p align="center">
  <img src="images/font-example-zh-CN.webp" alt="SakuttoDraw 简体中文字体示例" width="860" />
</p>

- **手写**: Excalifont + Xiaolai（小赖字体）
  - 兼具手写亲和力与清晰字形，与 Excalifont 风格自然融合
- **标准**: Noto Sans SC SemiBold（思源黑体）
  - 适用于技术文档、说明图解与屏幕演示的现代无衬线黑体
- **POP体**: Lilita One + Resource Han Rounded CN（资源圆体 Heavy）
  - 弥补 Lilita One 缺少中文回退的不足，字重与圆润风格匹配，适合醒目标题与重点强调
- **代码**: Sarasa Mono SC / Sarasa Fixed SC（更纱黑体）
  - 支持中西文 1:2 严格等宽对齐、制表符与编程连字（Ligatures）开关
- **代码（手写风）**: Comic Shanns (1:2) + Xiaolai（小赖字体）
  - 调整手写等宽代码字宽比例并搭配小赖字体，适合轻松的终端命令与批注说明

> **其他语言字体**：在设置中更改优先字体，即可切换为[英文](../README.md)、[日语](README.ja.md)、[韩语](README.ko.md)或[繁体中文](README.zh-TW.md)字体（各链接内附有字体列表与示例）。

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

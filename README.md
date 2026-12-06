<p align="center">
  <img src="public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <strong>English</strong> ·
  <a href="docs/README.ja.md">日本語</a> ·
  <a href="docs/README.ko.md">한국어</a> ·
  <a href="docs/README.zh-CN.md">简体中文</a> ·
  <a href="docs/README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  Local-first screenshot annotation &amp; whiteboard PWA built on Excalidraw.<br />
  Zero external requests · Offline-ready · Japanese, Korean &amp; Chinese fonts
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="docs/images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="docs/images/screenshot-en.webp" alt="SakuttoDraw screenshot annotation example" width="860" />
</p>

---

## Features

- **Paste, annotate, copy razor-sharp.**  
  Draw with the pen, redact sensitive info with Blackout, and copy or save as PNG / SVG in one click. Export resolution scales automatically to match your pasted images and text.

- **Fresh canvas every time. Restore anytime.**  
  Opens to a blank canvas so you can start drawing right away. Your previous work is saved automatically, so you can pick up right where you left off.

- **Clean typography for Japanese, Korean, and Chinese.**  
  All five font styles — Hand-drawn, Normal, Pop, Code, and Code (Hand-drawn) — include dedicated fonts for each language.

- **Zero external requests.**  
  No cloud sync, no external CDNs. Every asset — including fonts — is self-hosted, and a strict CSP blocks all outbound traffic.

- **Works completely offline.**  
  Install as a PWA for full offline use, and download or remove language font packs on demand.

## Fonts

<p align="center">
  <img src="docs/images/font-example-en.webp" alt="SakuttoDraw English font showcase" width="860" />
</p>

- **Hand-drawn**: Excalifont
  - Excalidraw's signature hand-drawn typeface
- **Normal**: Nunito
  - Clean, readable sans-serif ideal for specs, docs, and callouts
- **Pop**: Lilita One
  - Bold display font for standout headings and emphasis
- **Code**: Cascadia Code / Cascadia Mono
  - Crisp monospace coding font with toggleable programming ligatures
- **Code (Hand-drawn)**: Comic Shanns
  - Friendly hand-drawn monospace for quick terminal notes and command snippets

> **Other language fonts**: Change **Preferred fonts** in settings to switch to [Japanese](docs/README.ja.md), [Korean](docs/README.ko.md), [Simplified Chinese](docs/README.zh-CN.md), or [Traditional Chinese](docs/README.zh-TW.md) (each page includes the full font list and showcase).

---

## Development & Build

```bash
npm install
npm run dev      # Start development server
npm run test     # Run tests
npm run build    # Production build (dist/)
```

---

## License & Credits

- **Source code**: [MIT License](LICENSE)
- **Drawing engine**: [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) (MIT License)
- **OSS & bundled fonts**: See [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt) for copyright notices and full license texts.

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
  Local-first screenshot annotation &amp; whiteboard PWA based on Excalidraw.<br />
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

## What's Changed from Excalidraw

- **Paste, annotate, copy.**  
  Draw with the pen, hide secrets with Blackout, and copy or save as PNG / SVG — all in one click.

- **Write cleanly in Japanese, Korean, and Chinese.**  
  All five styles — Hand-drawn, Normal, Pop, Code, and Code (Hand-drawn) — come with matching fonts for each language.

- **Zero external requests.**  
  No cloud sync or external CDNs — every asset, including fonts, is self-hosted, with a strict CSP blocking outbound requests.

- **Works completely offline.**  
  Install as a PWA to use offline, and download or delete only the font packs you need.

- **Open fast, wrap up fast.**  
  Start right away with auto-reset on open, previous canvas restore, and skipped confirmation dialogs.  
  Swap stroke and fill colors in one click, and auto-adjust export settings by mode.

## Fonts

<p align="center">
  <img src="docs/images/font-example-en.webp" alt="SakuttoDraw English font showcase" width="860" />
</p>

- **Hand-drawn**: Excalifont
  - Excalidraw's signature sketchy hand-drawn typeface
- **Normal**: Nunito
  - Clean, readable sans-serif ideal for specs, docs, and callouts
- **Pop**: Lilita One
  - Bold display font for standout headings and emphasis
- **Code**: Cascadia Code / Cascadia Mono
  - Clean monospace coding font with toggleable programming ligatures
- **Code (Hand-drawn)**: Comic Shanns
  - Friendly sketchy monospace for quick terminal notes and command snippets

> **Other language fonts**: Change the preferred font in settings to switch to [Japanese](docs/README.ja.md), [Korean](docs/README.ko.md), [Simplified Chinese](docs/README.zh-CN.md), or [Traditional Chinese](docs/README.zh-TW.md) fonts (each link includes the full font list and showcase).

---

## Development & Build

```bash
npm install
npm run dev      # Start development server
npm run test     # Run tests
npm run build    # Production build (dist/)
```

Pushes to `main` automatically deploy to GitHub Pages via `.github/workflows/deploy.yml`.

---

## License & Credits

- The source code of this repository is released under the [MIT License](LICENSE).
- Powered by [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) (MIT License). Copyright notices and full license texts for bundled OSS libraries and fonts are listed in [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt).

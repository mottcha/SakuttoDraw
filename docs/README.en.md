<p align="center">
  <img src="../public/pwa-192x192.png" alt="SakuttoDraw" width="84" height="84" />
</p>

<h1 align="center">SakuttoDraw</h1>

<p align="center">
  <a href="../README.md">日本語</a> ·
  <strong>English</strong> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a>
</p>

<p align="center">
  A local-first Web App (PWA) built on Excalidraw, focused on fast screenshot annotation and instant image export.<br />
  No real-time collaboration or cloud sharing—all drawing and exporting happen completely inside your browser.
</p>

<p align="center">
  <a href="https://mottcha.github.io/SakuttoDraw/">
    <img src="images/launch-button.svg" alt="Open SakuttoDraw" width="216" height="42" />
  </a>
</p>

---

<p align="center">
  <img src="images/screenshot-en.webp" alt="SakuttoDraw screenshot annotation example" width="860" />
</p>

---

## What's Changed from Excalidraw

- **Paste, annotate, copy — done.**  
  A UI tailored specifically for screenshot annotation.  
  Sketch with the pen, redact secrets with Blackout, copy to clipboard as PNG/SVG, or save images — all in a single click.

- **Five tailored fonts for four East Asian languages.**  
  Hand-drawn, Normal, Pop, Code, and Code (Hand-drawn) are each rendered with crisp, native glyphs for Japanese, Korean, Simplified Chinese, and Traditional Chinese — alongside the English default.  
  Switch your preferred font profile anytime, eliminating awkward cross-CJK glyph mismatches in hand-drawn text.

- **Zero external network requests.**  
  No cloud sync, no external CDN calls.  
  Every asset — including all fonts — is self-hosted and locked down with a strict Content Security Policy (CSP).

- **Fully offline PWA. Keep only the fonts you need.**  
  Install as a PWA for a snappy, native-like local experience.  
  Download or remove individual font packs on demand, so offline use stays lightweight and fast.

- **Thoughtful details that speed up your daily workflow.**
  - Auto-reset on open
  - Automatic pre-reset backup (**Restore previous canvas**)
  - Default pen & canvas colors, confirmation skip, and a streamlined context menu
  - Stroke / fill color swap (`Shift+X`)
  - Automatic export optimization based on output mode (**Screenshot / Canvas**)
  - Automatic scale adjustment on export, and more...

## Fonts

<p align="center">
  <img src="images/font-example-en.webp" alt="SakuttoDraw English font showcase" width="860" />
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

> **Preferred font settings**: Open **Font settings** to switch between **Japanese** (SetoJP / BIZ UDPGothic / Mochiy Pop / SakuttoCode), **Korean** (Gamja Flower / Pretendard / Jua / D2Coding), **Simplified Chinese** (Xiaolai / Noto Sans SC / LXGW 975 Yuan / Sarasa SC), and **Traditional Chinese** (AllSeto / Noto Sans TC / GenSenRounded2 TW / Sarasa TC). See each localized README ([日本語](../README.md) / [한국어](README.ko.md) / [简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md)) for details.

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

- The source code of this repository is released under the [MIT License](../LICENSE).
- Powered by [@excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) (MIT License). Copyright notices and full license texts for bundled OSS libraries and fonts are listed in [THIRD-PARTY-NOTICES.txt](../public/THIRD-PARTY-NOTICES.txt).

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CJK_LANG_ORDER, cjkFontManifest } from '../annotator/cjkFontManager';
import { jpFontManifest } from '../annotator/jpGlyphOverride';
import {
  CTX_HIDDEN_TESTIDS,
  EXCALIDRAW_CLASSES,
  EXCALIDRAW_CTX_TESTIDS,
  EXCALIDRAW_FONT_PICKER_TESTIDS,
  EXCALIDRAW_TESTIDS,
  TESTID_TO_TOOL_TYPE,
} from '../excalidraw/domContract';
import { ICON_DEFS } from '../ui/iconDefs';

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const SRC_ROOT = path.resolve(__dirname, '..');

function walkFiles(dir: string, exts: RegExp, excludeDirs = new Set<string>()): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (excludeDirs.has(entry.name)) continue;
      out.push(...walkFiles(path.join(dir, entry.name), exts, excludeDirs));
    } else if (entry.isFile() && exts.test(entry.name)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

describe('upstream contracts & architecture invariants', () => {
  it('keeps CTX_HIDDEN_TESTIDS in 1-to-1 sync with excalidraw-overrides.css', () => {
    const css = fs.readFileSync(path.join(SRC_ROOT, 'styles', 'excalidraw-overrides.css'), 'utf8');
    const cssHidden = new Set<string>();
    for (const match of css.matchAll(/\.context-menu\s*>\s*li\[data-testid="([^"]+)"\]/g)) {
      cssHidden.add(match[1]);
    }
    expect(cssHidden).toEqual(CTX_HIDDEN_TESTIDS);
  });

  it('enforces one-way DAG inside quickAnnotator/ across all feature modules dynamically', () => {
    const qaDir = path.join(SRC_ROOT, 'annotator', 'quickAnnotator');
    const foundationFiles = new Set(['constants.ts', 'dom.ts', 'runtime.ts', 'actions.ts', 'index.ts']);
    const featureFiles = fs
      .readdirSync(qaDir)
      .filter((f) => f.endsWith('.ts') && !foundationFiles.has(f));
    expect(featureFiles.length).toBeGreaterThanOrEqual(8);

    const forbiddenTargets = new Set([
      './index',
      ...featureFiles.map((f) => `./${f.replace(/\.ts$/, '')}`),
    ]);

    for (const file of featureFiles) {
      const code = fs.readFileSync(path.join(qaDir, file), 'utf8');
      for (const m of code.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
        const spec = m[1];
        expect(forbiddenTargets.has(spec), `${file} must not import ${spec}`).toBe(false);
      }
    }
  });

  it('contains zero compatibility re-export barrels across non-test src/', () => {
    const srcFiles = walkFiles(SRC_ROOT, /\.(ts|tsx)$/, new Set(['__tests__', 'generated']));
    for (const filePath of srcFiles) {
      const code = fs.readFileSync(filePath, 'utf8');
      expect(
        /^\s*export\s+(?:\*|\{[^}]*\})\s+from\s+['"]/m.test(code),
        `${path.relative(SRC_ROOT, filePath)} must not re-export from another module`,
      ).toBe(false);
    }
  });

  it('verifies EXCALIDRAW_TESTIDS, CTX_HIDDEN_TESTIDS, and font/ctx testids exist in installed Excalidraw prod bundle', () => {
    const prodDir = path.join(ROOT_DIR, 'node_modules', '@excalidraw', 'excalidraw', 'dist', 'prod');
    const bundleFiles = walkFiles(prodDir, /\.js$/);
    expect(bundleFiles.length).toBeGreaterThan(0);
    const bundleText = bundleFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

    for (const id of Object.values(EXCALIDRAW_TESTIDS)) {
      if (id.startsWith('toolbar-')) {
        const toolName = id.slice('toolbar-'.length);
        const found = bundleText.includes(id) || bundleText.includes(`"${toolName}"`) || bundleText.includes(`'${toolName}'`);
        expect(found, `Missing upstream toolbar testId candidate: ${id}`).toBe(true);
      } else {
        expect(bundleText.includes(id), `Missing upstream testId: ${id}`).toBe(true);
      }
    }

    for (const id of CTX_HIDDEN_TESTIDS) {
      expect(bundleText.includes(id), `Missing upstream hidden context-menu testId: ${id}`).toBe(true);
    }
    for (const id of Object.values(EXCALIDRAW_CTX_TESTIDS)) {
      expect(bundleText.includes(id), `Missing upstream ctx testId: ${id}`).toBe(true);
    }
    for (const id of [
      EXCALIDRAW_FONT_PICKER_TESTIDS.handDrawn,
      EXCALIDRAW_FONT_PICKER_TESTIDS.normal,
      EXCALIDRAW_FONT_PICKER_TESTIDS.code,
    ]) {
      expect(bundleText.includes(id), `Missing upstream font picker testId: ${id}`).toBe(true);
    }
    for (const cls of [
      EXCALIDRAW_CLASSES.ttdDialog,
      EXCALIDRAW_CLASSES.ttdDialogTabsRoot,
      EXCALIDRAW_CLASSES.ttdDialogContent,
      EXCALIDRAW_CLASSES.dialogMermaidTitle,
      EXCALIDRAW_CLASSES.dialogClose,
      EXCALIDRAW_CLASSES.ttdDialogPanels,
      EXCALIDRAW_CLASSES.ttdDialogPanel,
      EXCALIDRAW_CLASSES.ttdDialogDesc,
      EXCALIDRAW_CLASSES.ttdDialogOutputWrapper,
      EXCALIDRAW_CLASSES.ttdDialogOutputCanvasContent,
      EXCALIDRAW_CLASSES.ttdDialogOutputError,
    ]) {
      expect(bundleText.includes(cls), `Missing upstream TTD dialog class: ${cls}`).toBe(true);
    }

    // Verify Mermaid preview canvas resolution formula patched in vite.config.ts
    const previewResRe =
      /maxWidthOrHeight\s*:\s*Math\.max\(\s*([A-Za-z_$][\w$]*)\.offsetWidth\s*,\s*\1\.offsetHeight\s*\)\s*\*\s*\(\s*\1\.ownerDocument\.defaultView\?\.devicePixelRatio\s*\?\?\s*1\s*\)/;
    expect(previewResRe.test(bundleText), 'Missing Mermaid preview maxWidthOrHeight pattern in prod bundle').toBe(
      true,
    );
    const devBundlePath = path.join(ROOT_DIR, 'node_modules', '@excalidraw', 'excalidraw', 'dist', 'dev', 'index.js');
    const devBundleText = fs.readFileSync(devBundlePath, 'utf8');
    expect(previewResRe.test(devBundleText), 'Missing Mermaid preview maxWidthOrHeight pattern in dev bundle').toBe(
      true,
    );
  });

  it('maintains strict index.html CSP without unsafe-eval, wasm-unsafe-eval, or inline scripts', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    expect(/http-equiv=["']Content-Security-Policy["']/i.test(html)).toBe(true);
    expect(/<meta\b[^>]*name=["']color-scheme["'][^>]*content=["']light\s+dark["']/i.test(html)).toBe(true);
    expect(/unsafe-eval|wasm-unsafe-eval/i.test(html)).toBe(false);
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
      const attrs = m[1] ?? '';
      const body = (m[2] ?? '').trim();
      expect(/\bsrc\s*=/.test(attrs) || body.length === 0, 'Inline <script> is forbidden').toBe(true);
    }

    const baseCss = fs.readFileSync(path.join(SRC_ROOT, 'styles', 'base.css'), 'utf8');
    expect(baseCss).toContain('color-scheme: light dark;');
    expect(baseCss).toContain(':root[data-exq-theme="light"]');
    expect(baseCss).toContain(':root[data-exq-theme="dark"]');
    expect(baseCss).toContain('--exq-ui-font:');
    expect(baseCss).toContain(':root:lang(ja)');
    expect(baseCss).toContain(':root:lang(zh-CN)');
    expect(baseCss).toContain(':root:lang(zh-TW)');
    expect(baseCss).toContain(':root:lang(ko)');
    expect(baseCss).toContain('.excalidraw-tooltip');
    expect(baseCss).toContain('--ui-font: var(--exq-ui-font);');
  });

  it('keeps generated manifests, domContract tool map, vite config, and ICON_DEFS consistent', () => {
    for (const lang of CJK_LANG_ORDER) {
      expect(
        cjkFontManifest.sets[lang].files.length,
        `cjkFontManifest missing files for pack: ${lang}`,
      ).toBeGreaterThan(0);
    }
    expect(jpFontManifest.chunks.length).toBeGreaterThan(0);

    const knownTestIds = new Set<string>(Object.values(EXCALIDRAW_TESTIDS));
    for (const testId of Object.keys(TESTID_TO_TOOL_TYPE)) {
      expect(knownTestIds.has(testId), `Unknown testId in TESTID_TO_TOOL_TYPE: ${testId}`).toBe(true);
    }

    const nonIconDefsCode = walkFiles(SRC_ROOT, /\.(ts|tsx)$/, new Set(['__tests__', 'generated']))
      .filter((f) => path.normalize(f) !== path.normalize(path.join(SRC_ROOT, 'ui', 'iconDefs.ts')))
      .map((f) => fs.readFileSync(f, 'utf8'))
      .join('\n');
    for (const iconKey of Object.keys(ICON_DEFS)) {
      expect(nonIconDefsCode.includes(iconKey), `Unused icon key in ICON_DEFS: ${iconKey}`).toBe(true);
    }

    const viteCfg = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain("base: './'");
    expect(viteCfg).toContain('sakuttodraw-cjk-fonts');
    for (const dir of [
      'Xiaolai',
      'SetoJP',
      'BizUdpGothic',
      'JpPop',
      'SakuttoCode',
      'ComicShannsMono500',
      'KoHand',
      'KoSans',
      'KoPop',
      'KoCode',
      'ScSans',
      'ScPop',
      'ScCode',
      'TwHand',
      'TwSans',
      'TwPop',
      'TwCode',
    ]) {
      expect(viteCfg.includes(dir), `vite.config.ts missing font runtime cache dir: ${dir}`).toBe(true);
    }
  });

  it('prevents CSS stacking-context leaks from raw z-index declarations across src/styles/', () => {
    const stylesDir = path.join(SRC_ROOT, 'styles');
    const cssFiles = walkFiles(stylesDir, /\.css$/);
    expect(cssFiles.length).toBeGreaterThan(0);

    // Local z-index values are only allowed inside explicitly isolated containers (`isolation: isolate`).
    const ALLOWED_ISOLATED_LOCAL_Z_RULES = new Set([
      '.exq-exp-preset-btn',
      '.exq-exp-diagram',
      '.exq-exp-stage-badge',
    ]);

    for (const filePath of cssFiles) {
      const css = fs.readFileSync(filePath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const rel = path.relative(SRC_ROOT, filePath);
      for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = match[1].trim();
        const body = match[2];
        for (const zMatch of body.matchAll(/\bz-index\s*:\s*([^;]+);/g)) {
          const val = zMatch[1].trim();
          if (/^var\(--exq-z-[a-z0-9-]+\)$/.test(val)) continue;
          expect(
            ALLOWED_ISOLATED_LOCAL_Z_RULES.has(selector),
            `${rel}: raw z-index (${val}) on "${selector}" must use var(--exq-z-*) or be enclosed in an isolation: isolate container and allowlisted`,
          ).toBe(true);
        }
      }
    }

    const menusCss = fs
      .readFileSync(path.join(stylesDir, 'menus.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    for (const requiredIsolated of [
      '.excalidraw .dropdown-menu .dropdown-menu-item-custom',
      '.exq-exp-preset-seg',
      '.exq-exp-stage',
    ]) {
      const escaped = requiredIsolated.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const ruleRe = new RegExp(`${escaped}\\s*\\{[^}]*\\bisolation\\s*:\\s*isolate\\s*;`, 'm');
      expect(
        ruleRe.test(menusCss),
        `menus.css must declare "isolation: isolate;" on "${requiredIsolated}"`,
      ).toBe(true);
    }
  });
});

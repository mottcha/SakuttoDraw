import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function readGitMetadata(): { commitHash: string; commitDate: string } {
  let commitHash = 'dev';
  let commitDate = new Date().toISOString();
  try {
    const hash = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (hash) commitHash = hash;
  } catch {
    // Fallback when git metadata is unavailable
  }
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cI'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (date) commitDate = date;
  } catch {
    // Fallback to build timestamp
  }
  return { commitHash, commitDate };
}

const gitMeta = readGitMetadata();

const LOCAL_ASSET_BASE_EXPR =
  '(typeof window!=="undefined"&&window.location?new URL("./",window.location.href).toString():"http://localhost/")';

const CJK_RUNTIME_FONT_DIRS = [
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
] as const;
const CJK_RUNTIME_DIR_PATTERN = CJK_RUNTIME_FONT_DIRS.join('|');
const CJK_FONT_CACHE_NAME = 'sakuttodraw-cjk-fonts';
const CJK_FONT_URL_RE = new RegExp(`/fonts/(${CJK_RUNTIME_DIR_PATTERN})/.*\\.woff2$`, 'i');

const MERMAID_PREVIEW_MIN_RESOLUTION = 2048;
const MERMAID_PREVIEW_MAX_CANVAS_DIM = 4096;
const MERMAID_PREVIEW_MAX_DIM_RE =
  /maxWidthOrHeight\s*:\s*(Math\.max\(\s*([A-Za-z_$][\w$]*)\.offsetWidth\s*,\s*\2\.offsetHeight\s*\)\s*\*\s*\(\s*\2\.ownerDocument\.defaultView\?\.devicePixelRatio\s*\?\?\s*1\s*\))/g;

function stripExcalidrawCdn(code: string): string | null {
  const previewScaleExpr = `(w,h)=>Math.min(Math.max(2,(typeof window!=="undefined"&&window.devicePixelRatio)||1),${MERMAID_PREVIEW_MAX_CANVAS_DIM}/Math.max(1,w,h))`;
  const cleaned = code
    .replace(/`https:\/\/esm\.sh\/[\s\S]*?\/dist\/prod\/`/g, LOCAL_ASSET_BASE_EXPR)
    .replace(/`https:\/\/esm\.sh\/[\s\S]*?\/dist\/dev\/`/g, LOCAL_ASSET_BASE_EXPR)
    .replace(
      MERMAID_PREVIEW_MAX_DIM_RE,
      `maxWidthOrHeight:Math.max(${MERMAID_PREVIEW_MIN_RESOLUTION},$1),scale:${previewScaleExpr}`,
    );
  if (/esm\.sh\//i.test(cleaned)) {
    throw new Error('[sakuttodraw] Failed to strip all esm.sh CDN references from @excalidraw/excalidraw bundle');
  }
  return cleaned === code ? null : cleaned;
}

// Keep only the supported non-English UI locale bundles (en is built-in) in SW precache
const SUPPORTED_LOCALE_PREFIXES = [
  'assets/ja-JP-',
  'assets/ko-KR-',
  'assets/zh-CN-',
  'assets/zh-TW-',
];

const UNUSED_PRECACHE_CHUNK_PREFIXES = [
  'assets/subset-shared',
  'assets/subset-worker',
  'assets/minimap-',
];

const EXCLUDED_PRECACHE_EXACT_URLS = new Set(['social-preview.png']);

interface BundleChunkLike {
  type: 'chunk';
  fileName: string;
  isEntry: boolean;
  imports: string[];
  dynamicImports: string[];
}

const excludedPrecacheChunks = new Set<string>();

function createExcludedPrecacheCollectorPlugin() {
  return {
    name: 'sakuttodraw-collect-excluded-precache-chunks',
    generateBundle(_options: unknown, bundle: Record<string, { type: string }>) {
      excludedPrecacheChunks.clear();
      const chunks = Object.values(bundle).filter(
        (item): item is BundleChunkLike => item.type === 'chunk',
      );
      for (const chunk of chunks) {
        if (UNUSED_PRECACHE_CHUNK_PREFIXES.some((prefix) => chunk.fileName.startsWith(prefix))) {
          excludedPrecacheChunks.add(chunk.fileName);
        }
      }
      // Exclude non-entry shared chunks imported exclusively by already-excluded chunks
      // (e.g. Rolldown-split HarfBuzz WASM subsetter and minimap shared helpers).
      let changed = true;
      while (changed) {
        changed = false;
        const usedByIncluded = new Set<string>();
        for (const chunk of chunks) {
          if (excludedPrecacheChunks.has(chunk.fileName)) continue;
          for (const imp of chunk.imports) usedByIncluded.add(imp);
          for (const imp of chunk.dynamicImports) usedByIncluded.add(imp);
        }
        for (const chunk of chunks) {
          if (chunk.isEntry || excludedPrecacheChunks.has(chunk.fileName)) continue;
          if (usedByIncluded.has(chunk.fileName)) continue;
          const importedByExcluded = chunks.some(
            (c) =>
              excludedPrecacheChunks.has(c.fileName) &&
              (c.imports.includes(chunk.fileName) || c.dynamicImports.includes(chunk.fileName)),
          );
          if (importedByExcluded) {
            excludedPrecacheChunks.add(chunk.fileName);
            changed = true;
          }
        }
      }
    },
  };
}

const EXCALIDRAW_BUNDLE_ID_RE = /@excalidraw[\\/]excalidraw/;

function createLocalFontsOnlyPlugin(name: string) {
  return {
    name,
    transform: {
      filter: { id: EXCALIDRAW_BUNDLE_ID_RE },
      handler(code: string) {
        const stripped = stripExcalidrawCdn(code);
        if (stripped !== null) {
          return {
            code: stripped,
            map: null,
          };
        }
        return null;
      },
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    'process.env.IS_PREACT': JSON.stringify('false'),
    __APP_COMMIT_HASH__: JSON.stringify(gitMeta.commitHash),
    __APP_COMMIT_DATE__: JSON.stringify(gitMeta.commitDate),
  },
  optimizeDeps: {
    rolldownOptions: {
      plugins: [createLocalFontsOnlyPlugin('sakuttodraw-dev-local-fonts-only')],
    },
  },
  plugins: [
    createLocalFontsOnlyPlugin('sakuttodraw-local-fonts-only'),
    createExcludedPrecacheCollectorPlugin(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['THIRD-PARTY-NOTICES.txt'],
      manifest: {
        name: 'SakuttoDraw',
        short_name: 'SakuttoDraw',
        description: 'Quick screenshot annotation tool powered by Excalidraw',
        lang: 'en',
        theme_color: '#c2255c',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // Precache app shell, PNG/SVG icons, UI Assistant fonts, and lightweight Latin/Mono fonts, excluding CJK chunk packs
        globPatterns: ['**/*.{js,css,html,svg,png}', 'assets/*.woff2', `fonts/!(${CJK_RUNTIME_DIR_PATTERN})/**/*.woff2`],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        manifestTransforms: [
          (entries) => {
            const manifest = entries.filter((entry) => {
              // Exclude OGP social preview image from offline PWA precache
              if (EXCLUDED_PRECACHE_EXACT_URLS.has(entry.url)) {
                return false;
              }
              // Exclude unused WASM font subsetter and minimap chunks (keep Mermaid, Pele, and CodeMirror precached)
              if (
                UNUSED_PRECACHE_CHUNK_PREFIXES.some((prefix) => entry.url.startsWith(prefix)) ||
                excludedPrecacheChunks.has(entry.url)
              ) {
                return false;
              }
              // Exclude unsupported locale bundles while keeping ja-JP, ko-KR, zh-CN, zh-TW (en is built-in)
              if (/^assets\/([a-z]{2,3}-[A-Z]{2,3}|kaa)-[A-Z0-9]{8}-/.test(entry.url)) {
                return SUPPORTED_LOCALE_PREFIXES.some((prefix) => entry.url.startsWith(prefix));
              }
              return true;
            });
            return { manifest };
          },
        ],
        runtimeCaching: [
          {
            urlPattern: CJK_FONT_URL_RE,
            handler: 'CacheFirst',
            options: {
              cacheName: CJK_FONT_CACHE_NAME,
              expiration: {
                maxEntries: 2000,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 20,
            },
            {
              name: 'font-manifests',
              test: /[\\/]src[\\/]generated[\\/].*\.json$/,
              priority: 15,
            },
            {
              name: 'vendor-excalidraw',
              test: /[\\/]node_modules[\\/]@excalidraw[\\/]excalidraw[\\/]dist[\\/]prod[\\/]index\.js$/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      'roughjs/bin/rough': 'roughjs/bin/rough.js',
      'roughjs/bin/canvas': 'roughjs/bin/canvas.js',
      'roughjs/bin/generator': 'roughjs/bin/generator.js',
      'roughjs/bin/math': 'roughjs/bin/math.js',
    },
  },
  test: {
    environment: 'happy-dom',
    globals: true,
    server: {
      deps: {
        inline: ['@excalidraw/excalidraw'],
      },
    },
  },
});

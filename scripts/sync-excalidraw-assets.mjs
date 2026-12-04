import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function parseUnicodeRange(rangeStr) {
  const cps = [];
  for (const part of rangeStr.split(',')) {
    const p = part.trim().replace(/^U\+/i, '');
    if (!p) continue;
    if (p.includes('-')) {
      const [start, end] = p.split('-').map((hex) => parseInt(hex, 16));
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        for (let cp = start; cp <= end; cp++) cps.push(cp);
      }
    } else {
      const cp = parseInt(p, 16);
      if (!Number.isNaN(cp)) cps.push(cp);
    }
  }
  return cps;
}

function syncFontPackDir(projectRoot, destFontsDir, folderName, registerRange) {
  const srcDir = path.join(projectRoot, 'assets', 'fonts', folderName);
  const destDir = path.join(destFontsDir, folderName);
  const manifestSrc = path.join(srcDir, 'manifest.json');

  if (!fs.existsSync(srcDir) || !fs.existsSync(manifestSrc)) {
    throw new Error(`${folderName} font assets or manifest not found: ${manifestSrc}`);
  }

  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });

  const rawManifest = JSON.parse(fs.readFileSync(manifestSrc, 'utf8'));
  const rawChunks = Array.isArray(rawManifest.chunks) ? rawManifest.chunks : [];
  if (rawChunks.length === 0) {
    throw new Error(`Unexpected empty ${folderName} font manifest: ${manifestSrc}`);
  }

  const normalizedChunks = [];
  let totalBytes = 0;
  for (const chunk of rawChunks) {
    const relPath = String(chunk.file || '').replace(/^\.?\/+/, '');
    const fileName = path.basename(relPath);
    const srcFile = path.join(srcDir, fileName);
    if (!fs.existsSync(srcFile)) {
      throw new Error(`Missing ${folderName} font chunk file: ${srcFile}`);
    }
    fs.copyFileSync(srcFile, path.join(destDir, fileName));
    const size = fs.statSync(srcFile).size;
    totalBytes += size;
    normalizedChunks.push({
      file: `fonts/${folderName}/${fileName}`,
      rangeIndex: registerRange(String(chunk.unicodeRange || '')),
      bytes: size,
    });
  }

  return {
    totalBytes,
    chunks: normalizedChunks,
  };
}

function syncCascadiaMono(projectRoot, prodDir, destFontsDir, registerRange) {
  const srcDir = path.join(projectRoot, 'assets', 'fonts', 'CascadiaMono');
  const destDir = path.join(destFontsDir, 'CascadiaMono');
  const manifestPath = path.join(srcDir, 'manifest.json');
  const codeRangePath = path.join(srcDir, 'cascadia-code-range.json');

  if (!fs.existsSync(manifestPath) || !fs.existsSync(codeRangePath)) {
    throw new Error(`CascadiaMono manifest files not found in: ${srcDir}`);
  }

  const monoMeta = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const codeMeta = JSON.parse(fs.readFileSync(codeRangePath, 'utf8'));
  const fileName = path.basename(String(monoMeta.file || 'CascadiaMono-Regular.woff2'));
  const srcWoff2 = path.join(srcDir, fileName);
  if (!fs.existsSync(srcWoff2)) {
    throw new Error(`Missing CascadiaMono font file: ${srcWoff2}`);
  }

  // Drift check: fail fast if upstream CascadiaCode-Regular changed size without updating cascadia-code-range.json
  const upstreamCascadiaPath = path.join(prodDir, 'fonts', 'Cascadia', 'CascadiaCode-Regular.woff2');
  if (
    typeof codeMeta.bytes === 'number' &&
    fs.existsSync(upstreamCascadiaPath) &&
    fs.statSync(upstreamCascadiaPath).size !== codeMeta.bytes
  ) {
    throw new Error(
      `Upstream CascadiaCode-Regular.woff2 size (${fs.statSync(upstreamCascadiaPath).size}) differs from cascadia-code-range.json (${codeMeta.bytes}). Regenerate cascadia-code-range.json.`,
    );
  }

  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(srcWoff2, path.join(destDir, fileName));

  return {
    cascadiaMono: {
      file: `fonts/CascadiaMono/${fileName}`,
      rangeIndex: registerRange(String(monoMeta.unicodeRange || '')),
    },
    cascadiaCodeRangeIndex: registerRange(String(codeMeta.unicodeRange || '')),
  };
}

function syncCodeLigatureLatin(projectRoot, destFontsDir, folderName, registerRange) {
  const lgMetaPath = path.join(projectRoot, 'assets', 'fonts', folderName, 'latin-lg-manifest.json');
  if (!fs.existsSync(lgMetaPath)) {
    throw new Error(`${folderName} LG manifest not found: ${lgMetaPath}`);
  }
  const lgRaw = JSON.parse(fs.readFileSync(lgMetaPath, 'utf8'));
  const lgFileName = path.basename(String(lgRaw.file || ''));
  const lgSrcFile = path.join(projectRoot, 'assets', 'fonts', folderName, lgFileName);
  if (!fs.existsSync(lgSrcFile)) {
    throw new Error(`Missing ${folderName} LG font file: ${lgSrcFile}`);
  }
  fs.copyFileSync(lgSrcFile, path.join(destFontsDir, folderName, lgFileName));
  return {
    file: `fonts/${folderName}/${lgFileName}`,
    rangeIndex: registerRange(String(lgRaw.unicodeRange || '')),
    bytes: fs.statSync(lgSrcFile).size,
  };
}

export function syncExcalidrawAssets(projectRoot = rootDir) {
  const prodDir = path.join(
    projectRoot,
    'node_modules',
    '@excalidraw',
    'excalidraw',
    'dist',
    'prod',
  );
  const srcFontsDir = path.join(prodDir, 'fonts');
  const destFontsDir = path.join(projectRoot, 'public', 'fonts');
  const generatedDir = path.join(projectRoot, 'src', 'generated');

  if (!fs.existsSync(srcFontsDir)) {
    throw new Error(`Excalidraw fonts directory not found: ${srcFontsDir}`);
  }

  // Clean public/fonts before copying so stale upstream font hashes never linger across upgrades.
  // Exclude Assistant because Vite already bundles assets/Assistant-*.woff2 from upstream CSS.
  fs.rmSync(destFontsDir, { recursive: true, force: true });
  fs.mkdirSync(destFontsDir, { recursive: true });
  fs.cpSync(srcFontsDir, destFontsDir, {
    recursive: true,
    force: true,
    filter: (src) => !/[\\/]Assistant([\\/]|$)/.test(src),
  });

  const ranges = [];
  const rangeToIndex = new Map();
  const registerRange = (rangeStr) => {
    const existing = rangeToIndex.get(rangeStr);
    if (existing !== undefined) return existing;
    const idx = ranges.length;
    ranges.push(rangeStr);
    rangeToIndex.set(rangeStr, idx);
    return idx;
  };

  const setoJp = syncFontPackDir(projectRoot, destFontsDir, 'SetoJP', registerRange);
  const bizUdpGothic = syncFontPackDir(projectRoot, destFontsDir, 'BizUdpGothic', registerRange);
  const mochiyPop = syncFontPackDir(projectRoot, destFontsDir, 'MochiyPop', registerRange);
  const sakuttoCode = syncFontPackDir(projectRoot, destFontsDir, 'SakuttoCode', registerRange);
  const sakuttoCodeLgLatin = syncCodeLigatureLatin(projectRoot, destFontsDir, 'SakuttoCode', registerRange);

  const koHand = syncFontPackDir(projectRoot, destFontsDir, 'KoHand', registerRange);
  const koSans = syncFontPackDir(projectRoot, destFontsDir, 'KoSans', registerRange);
  const koPop = syncFontPackDir(projectRoot, destFontsDir, 'KoPop', registerRange);
  const koCode = syncFontPackDir(projectRoot, destFontsDir, 'KoCode', registerRange);
  const koCodeLgLatin = syncCodeLigatureLatin(projectRoot, destFontsDir, 'KoCode', registerRange);

  const scSans = syncFontPackDir(projectRoot, destFontsDir, 'ScSans', registerRange);
  const scPop = syncFontPackDir(projectRoot, destFontsDir, 'ScPop', registerRange);
  const scCode = syncFontPackDir(projectRoot, destFontsDir, 'ScCode', registerRange);
  const scCodeLgLatin = syncCodeLigatureLatin(projectRoot, destFontsDir, 'ScCode', registerRange);

  const twHand = syncFontPackDir(projectRoot, destFontsDir, 'TwHand', registerRange);
  const twSans = syncFontPackDir(projectRoot, destFontsDir, 'TwSans', registerRange);
  const twPop = syncFontPackDir(projectRoot, destFontsDir, 'TwPop', registerRange);
  const twCode = syncFontPackDir(projectRoot, destFontsDir, 'TwCode', registerRange);
  const twCodeLgLatin = syncCodeLigatureLatin(projectRoot, destFontsDir, 'TwCode', registerRange);

  const comicShannsMono500 = syncFontPackDir(
    projectRoot,
    destFontsDir,
    'ComicShannsMono500',
    registerRange,
  );
  const { cascadiaMono, cascadiaCodeRangeIndex } = syncCascadiaMono(
    projectRoot,
    prodDir,
    destFontsDir,
    registerRange,
  );

  // Scan chunk-*.js without relying on minified array variable names (e.g. "Vo")
  const jsFiles = fs
    .readdirSync(prodDir)
    .filter((f) => f.startsWith('chunk-') && f.endsWith('.js'));

  const varMap = new Map();
  let matchedChunkContent = '';

  for (const file of jsFiles) {
    const content = fs.readFileSync(path.join(prodDir, file), 'utf8');
    if (!content.includes('./fonts/Xiaolai/')) continue;
    for (const m of content.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*"(\.\/fonts\/Xiaolai\/[^"]+)"/g)) {
      varMap.set(m[1], m[2].replace(/^\.\//, ''));
    }
    if (varMap.size > 0) {
      matchedChunkContent = content;
      break;
    }
  }

  if (varMap.size === 0 || !matchedChunkContent) {
    throw new Error('Failed to locate Xiaolai font chunk definitions in @excalidraw/excalidraw');
  }

  const allSetKeys = [
    'ja', 'jaStandard', 'jaPop', 'jaCode',
    'koHand', 'koStandard', 'koPop', 'koCode',
    'zhCnStandard', 'zhCnPop', 'zhCnCode',
    'zhTwHand', 'zhTwStandard', 'zhTwPop', 'zhTwCode',
    'ko', 'zh',
  ];
  const sets = Object.fromEntries(allSetKeys.map((k) => [k, { files: [], totalBytes: 0 }]));
  const seenFiles = Object.fromEntries(allSetKeys.map((k) => [k, new Set()]));

  for (const [setKey, chunks] of [
    ['ja', setoJp.chunks],
    ['jaStandard', bizUdpGothic.chunks],
    ['jaPop', mochiyPop.chunks],
    ['jaCode', [sakuttoCodeLgLatin, ...sakuttoCode.chunks]],
    ['koHand', koHand.chunks],
    ['koStandard', koSans.chunks],
    ['koPop', koPop.chunks],
    ['koCode', [koCodeLgLatin, ...koCode.chunks]],
    ['zhCnStandard', scSans.chunks],
    ['zhCnPop', scPop.chunks],
    ['zhCnCode', [scCodeLgLatin, ...scCode.chunks]],
    ['zhTwHand', twHand.chunks],
    ['zhTwStandard', twSans.chunks],
    ['zhTwPop', twPop.chunks],
    ['zhTwCode', [twCodeLgLatin, ...twCode.chunks]],
  ]) {
    for (const chunk of chunks) {
      if (!seenFiles[setKey].has(chunk.file)) {
        seenFiles[setKey].add(chunk.file);
        sets[setKey].files.push(chunk.file);
        sets[setKey].totalBytes += chunk.bytes;
      }
    }
  }

  const unclassifiedXiaolai = [];
  const descriptorRe =
    /\{\s*uri\s*:\s*([A-Za-z_$][\w$]*)\s*,\s*descriptors\s*:\s*\{[^}]*unicodeRange\s*:\s*"([^"]+)"[^}]*\}\s*\}/g;
  for (const m of matchedChunkContent.matchAll(descriptorRe)) {
    const relPath = varMap.get(m[1]);
    if (!relPath) continue;
    const fullPath = path.join(prodDir, relPath);
    if (!fs.existsSync(fullPath)) continue;
    const size = fs.statSync(fullPath).size;
    const cps = parseUnicodeRange(m[2]);

    const hasKo = cps.some(
      (cp) =>
        (cp >= 0xac00 && cp <= 0xd7af) ||
        (cp >= 0xd7b0 && cp <= 0xd7ff) ||
        (cp >= 0x3130 && cp <= 0x318f) ||
        (cp >= 0x1100 && cp <= 0x11ff) ||
        (cp >= 0x3000 && cp <= 0x303f) ||
        (cp >= 0x3200 && cp <= 0x321e) ||
        (cp >= 0x3260 && cp <= 0x327f) ||
        (cp >= 0xffa0 && cp <= 0xffdc),
    );
    const hasZh = cps.some(
      (cp) =>
        (cp >= 0x4e00 && cp <= 0x9fff) ||
        (cp >= 0x3400 && cp <= 0x4dbf) ||
        (cp >= 0xf900 && cp <= 0xfaff) ||
        cp >= 0x20000 ||
        (cp >= 0x3000 && cp <= 0x303f) ||
        (cp >= 0x3190 && cp <= 0x32ff) ||
        (cp >= 0xfe30 && cp <= 0xfe4f) ||
        (cp >= 0xff00 && cp <= 0xffef),
    );

    if (hasKo && !seenFiles.ko.has(relPath)) {
      seenFiles.ko.add(relPath);
      sets.ko.files.push(relPath);
      sets.ko.totalBytes += size;
    }
    if (hasZh && !seenFiles.zh.has(relPath)) {
      seenFiles.zh.add(relPath);
      sets.zh.files.push(relPath);
      sets.zh.totalBytes += size;
    }
    if (!hasKo && !hasZh) {
      unclassifiedXiaolai.push(relPath);
    }
  }

  // Fail-fast guards against upstream chunk classification gaps or format changes
  if (unclassifiedXiaolai.length > 0) {
    throw new Error(
      `Unclassified Xiaolai font chunks (${unclassifiedXiaolai.length}): ${unclassifiedXiaolai.slice(0, 5).join(', ')}`,
    );
  }
  const emptySets = allSetKeys.filter((k) => sets[k].files.length === 0);
  if (emptySets.length > 0) {
    throw new Error(`Unexpected empty CJK font set(s) detected: ${emptySets.join(', ')}`);
  }

  const stripChunkBytes = (chunks) => chunks.map(({ file, rangeIndex }) => ({ file, rangeIndex }));
  const compactPack = (pack) => ({ chunks: stripChunkBytes(pack.chunks) });
  const compactRef = (ref) => ({ file: ref.file, rangeIndex: ref.rangeIndex });

  fs.mkdirSync(generatedDir, { recursive: true });
  const manifestPath = path.join(generatedDir, 'cjkFontManifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify({ sets }, null, 2), 'utf8');

  const jpManifestPath = path.join(generatedDir, 'jpFontManifest.json');
  const jpChunksCompact = stripChunkBytes(setoJp.chunks);
  const bizCompact = compactPack(bizUdpGothic);
  const mochiyCompact = compactPack(mochiyPop);
  const sakuttoCompact = compactPack(sakuttoCode);
  const comicCompact = compactPack(comicShannsMono500);
  const lgCompact = compactRef(sakuttoCodeLgLatin);

  const profiles = {
    ko: {
      hand: compactPack(koHand),
      standard: compactPack(koSans),
      pop: compactPack(koPop),
      code: compactPack(koCode),
      codeLgLatin: compactRef(koCodeLgLatin),
    },
    'zh-CN': {
      standard: compactPack(scSans),
      pop: compactPack(scPop),
      code: compactPack(scCode),
      codeLgLatin: compactRef(scCodeLgLatin),
    },
    'zh-TW': {
      hand: compactPack(twHand),
      standard: compactPack(twSans),
      pop: compactPack(twPop),
      code: compactPack(twCode),
      codeLgLatin: compactRef(twCodeLgLatin),
    },
  };

  fs.writeFileSync(
    jpManifestPath,
    JSON.stringify(
      {
        ranges,
        chunks: jpChunksCompact,
        bizUdpGothic: bizCompact,
        mochiyPop: mochiyCompact,
        sakuttoCode: sakuttoCompact,
        sakuttoCodeLgLatin: lgCompact,
        comicShannsMono500: comicCompact,
        cascadiaMono,
        cascadiaCodeRangeIndex,
        profiles,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(
    `[sync-excalidraw-assets] Synced multilingual fonts (${allSetKeys.length} sets, uniqueRanges=${ranges.length})`,
  );
  return {
    sets,
    ranges,
    jpChunks: jpChunksCompact,
    bizUdpGothic: bizCompact,
    mochiyPop: mochiyCompact,
    sakuttoCode: sakuttoCompact,
    sakuttoCodeLgLatin: lgCompact,
    comicShannsMono500: comicCompact,
    cascadiaMono,
    profiles,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  syncExcalidrawAssets();
}

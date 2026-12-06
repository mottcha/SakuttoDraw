import { CaptureUpdateAction, FONT_FAMILY } from '@excalidraw/excalidraw';
import type { ExcalidrawElement, FileId } from '@excalidraw/excalidraw/element/types';
import type { BinaryFileData, BinaryFiles, DataURL, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { FontProfile } from '../types/annotator';
import { XIAOLAI_FAMILY_NAME } from '../excalidraw/fontsAdapter';
import { nextElementNonce } from '../utils/common';
import { inlineFontFacesForCharMap, type InlineFontFacesOptions } from './svgFontInliner';

const SVG_BASE64_PREFIX = 'data:image/svg+xml;base64,';
const PELE_SUFFIX_RE = /__sf_(?:normal|hand)_[A-Za-z-]+(?:_p\d+)?$/;
const DATA_ATTR_NAME = 'data-sakutto-fonts';

const HAND_FONT_STACK = `"Excalifont", "${XIAOLAI_FAMILY_NAME}", sans-serif`;

interface InspectedFileInfo {
  isPele: boolean;
  appliedAttr: string | null;
}

let inspectedFileCache = new WeakMap<BinaryFileData, InspectedFileInfo>();
let inFlightKeys = new Set<string>();
let latestTargetByBaseId = new Map<string, string>();
let partialAttemptSeq = 0;

export function resetPeleSvgFontInlinerStateForTests(): void {
  inspectedFileCache = new WeakMap();
  inFlightKeys = new Set();
  latestTargetByBaseId = new Map();
  partialAttemptSeq = 0;
}

export function buildPeleTargetKey(fontProfile: FontProfile): string {
  return `hand:${fontProfile}`;
}

export function stripPeleFontSuffix(fileId: string): string {
  return fileId.replace(PELE_SUFFIX_RE, '');
}

export function buildPeleTargetFileId(
  baseId: string,
  fontProfile: FontProfile,
  partialAttempt?: number,
): string {
  const base = `${baseId}__sf_hand_${fontProfile}`;
  return typeof partialAttempt === 'number' ? `${base}_p${partialAttempt}` : base;
}

export function decodeSvgDataUrl(dataUrl: string): string | null {
  if (!dataUrl?.startsWith(SVG_BASE64_PREFIX)) return null;
  try {
    const base64 = dataUrl.slice(SVG_BASE64_PREFIX.length).replace(/\s+/g, '');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return null;
  }
}

export function encodeSvgDataUrl(svgText: string): DataURL {
  const bytes = new TextEncoder().encode(svgText);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `${SVG_BASE64_PREFIX}${btoa(binary)}` as DataURL;
}

function parseSvgRoot(svgText: string): SVGSVGElement | null {
  if (typeof DOMParser === 'undefined') return null;
  try {
    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;
    const root = doc.documentElement;
    if (root?.tagName.toLowerCase() !== 'svg') return null;
    return root as unknown as SVGSVGElement;
  } catch {
    return null;
  }
}

function hasPeleClass(svg: SVGSVGElement): boolean {
  const cls = svg.getAttribute('class') || '';
  return cls.split(/\s+/).includes('pele');
}

function inspectBinarySvgFile(file: BinaryFileData): InspectedFileInfo {
  const cached = inspectedFileCache.get(file);
  if (cached) return cached;

  let info: InspectedFileInfo = { isPele: false, appliedAttr: null };
  if (file.mimeType === 'image/svg+xml' && typeof file.dataURL === 'string') {
    const svgText = decodeSvgDataUrl(file.dataURL);
    if (svgText?.includes('pele')) {
      const root = parseSvgRoot(svgText);
      if (root && hasPeleClass(root)) {
        info = {
          isPele: true,
          appliedAttr: root.getAttribute(DATA_ATTR_NAME),
        };
      }
    }
  }

  inspectedFileCache.set(file, info);
  return info;
}

export function isPeleSvgNeedsInlining(
  file: BinaryFileData | undefined | null,
  fontProfile: FontProfile,
  { retryPartial = false }: { retryPartial?: boolean } = {},
): boolean {
  if (file?.mimeType !== 'image/svg+xml') return false;
  const info = inspectBinarySvgFile(file);
  if (!info.isPele) return false;
  const targetKey = buildPeleTargetKey(fontProfile);
  if (info.appliedAttr === targetKey) return false;
  if (!retryPartial && info.appliedAttr === `${targetKey}:partial`) return false;
  return true;
}

function upsertSvgStyleDeclarations(
  svg: SVGSVGElement,
  updates: Record<string, string>,
): void {
  const raw = svg.getAttribute('style') || '';
  const entries: Array<[string, string]> = [];
  const indexByProp = new Map<string, number>();

  for (const part of raw.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;
    const prop = trimmed.slice(0, colonIdx).trim();
    const val = trimmed.slice(colonIdx + 1).trim();
    const key = prop.toLowerCase();
    const existingIdx = indexByProp.get(key);
    if (existingIdx !== undefined) {
      entries[existingIdx] = [prop, val];
    } else {
      indexByProp.set(key, entries.length);
      entries.push([prop, val]);
    }
  }

  for (const [prop, val] of Object.entries(updates)) {
    const key = prop.toLowerCase();
    const existingIdx = indexByProp.get(key);
    if (existingIdx !== undefined) {
      entries[existingIdx] = [prop, val];
    } else {
      indexByProp.set(key, entries.length);
      entries.push([prop, val]);
    }
  }

  svg.setAttribute(
    'style',
    entries.map(([prop, val]) => `${prop}:${val}`).join(';'),
  );
}

function collectSvgTextChars(svg: SVGSVGElement): Set<string> {
  const chars = new Set<string>();
  const nodes = svg.querySelectorAll('text, tspan');
  for (const node of nodes) {
    const content = node.textContent || '';
    for (const ch of content) {
      chars.add(ch);
    }
  }
  return chars;
}

function serializeSvgElement(svg: SVGSVGElement): string {
  if (typeof XMLSerializer !== 'undefined') {
    return new XMLSerializer().serializeToString(svg);
  }
  return svg.outerHTML;
}

export interface PeleSvgInlineResult {
  dataUrl: DataURL;
  inlinedCount: number;
  failedFetchCount: number;
  isPartial: boolean;
}

/**
 * Inlines SakuttoDraw's active local hand-drawn WOFF2 fonts into a `pele` SVG data URL.
 * Removes any previous `style.style-fonts` block before re-inlining so switching
 * across `FontProfile`s stays clean and idempotent.
 */
export async function inlineSakuttoFontsIntoPeleSvgDataUrl(
  dataUrl: string,
  fontProfile: FontProfile,
  options: InlineFontFacesOptions = {},
): Promise<PeleSvgInlineResult | null> {
  const svgText = decodeSvgDataUrl(dataUrl);
  if (!svgText) return null;
  const svg = parseSvgRoot(svgText);
  if (!svg || !hasPeleClass(svg)) return null;

  for (const oldStyle of Array.from(svg.querySelectorAll('style.style-fonts'))) {
    oldStyle.remove();
  }

  const chars = collectSvgTextChars(svg);
  let inlinedCount = 0;
  let failedFetchCount = 0;

  if (chars.size > 0) {
    const charMap = new Map<number, Set<string>>([[FONT_FAMILY.Excalifont, chars]]);
    const res = await inlineFontFacesForCharMap(svg, charMap, options);
    inlinedCount = res.inlinedCount;
    failedFetchCount = res.failedFetchCount;
  }

  upsertSvgStyleDeclarations(svg, {
    '--pele-font': HAND_FONT_STACK,
    'font-family': HAND_FONT_STACK,
  });

  const targetKey = buildPeleTargetKey(fontProfile);
  const isPartial = failedFetchCount > 0;
  svg.setAttribute(DATA_ATTR_NAME, isPartial ? `${targetKey}:partial` : targetKey);

  return {
    dataUrl: encodeSvgDataUrl(serializeSvgElement(svg)),
    inlinedCount,
    failedFetchCount,
    isPartial,
  };
}

function replaceImageElementFileIds(
  api: ExcalidrawImperativeAPI,
  fromFileId: string,
  toFileId: string,
): boolean {
  const currentElements = api.getSceneElements();
  let changed = false;
  const nextElements = currentElements.map((el) => {
    if (
      el.type === 'image' &&
      !el.isDeleted &&
      (el as ExcalidrawElement & { fileId?: string | null }).fileId === fromFileId
    ) {
      changed = true;
      return {
        ...el,
        fileId: toFileId as FileId,
        version: el.version + 1,
        versionNonce: nextElementNonce(),
      };
    }
    return el;
  });
  if (!changed) return false;
  api.updateScene({
    elements: nextElements,
    captureUpdate: CaptureUpdateAction.NEVER,
  });
  return true;
}

export interface SchedulePeleInliningOptions extends InlineFontFacesOptions {
  retryPartial?: boolean;
}

/**
 * Inspects only `fileId`s currently referenced by non-deleted `image` elements,
 * and asynchronously inlines SakuttoDraw's local fonts into any unprocessed `pele` SVG.
 * Uses `CaptureUpdateAction.NEVER` so undo history stays clean.
 */
export function schedulePeleSvgFontInlining(
  api: ExcalidrawImperativeAPI | null,
  elements: readonly ExcalidrawElement[],
  files: BinaryFiles | null | undefined,
  fontProfile: FontProfile,
  options: SchedulePeleInliningOptions = {},
): Promise<void>[] {
  if (!api || !files || elements.length === 0) return [];

  const referencedFileIds = new Set<string>();
  for (const el of elements) {
    if (el.type === 'image' && !el.isDeleted) {
      const fid = (el as ExcalidrawElement & { fileId?: string | null }).fileId;
      if (fid) referencedFileIds.add(fid);
    }
  }
  if (referencedFileIds.size === 0) return [];

  const targetKey = buildPeleTargetKey(fontProfile);
  const tasks: Promise<void>[] = [];

  for (const fileId of referencedFileIds) {
    const file = files[fileId];
    if (!isPeleSvgNeedsInlining(file, fontProfile, { retryPartial: options.retryPartial })) {
      continue;
    }

    const baseId = stripPeleFontSuffix(fileId);
    const completeTargetId = buildPeleTargetFileId(baseId, fontProfile);

    // Fast path (e.g. after Redo): reuse already-inlined complete fileId asynchronously
    // so api.updateScene never re-enters Excalidraw's synchronous onChange callback.
    const existingComplete = files[completeTargetId];
    if (existingComplete) {
      const existingInfo = inspectBinarySvgFile(existingComplete);
      if (existingInfo.isPele && existingInfo.appliedAttr === targetKey) {
        const fastLockKey = `${baseId}:${targetKey}:fast`;
        if (inFlightKeys.has(fastLockKey)) continue;
        inFlightKeys.add(fastLockKey);
        latestTargetByBaseId.set(baseId, targetKey);
        tasks.push(
          Promise.resolve()
            .then(() => {
              if (latestTargetByBaseId.get(baseId) !== targetKey) return;
              replaceImageElementFileIds(api, fileId, completeTargetId);
            })
            .finally(() => {
              inFlightKeys.delete(fastLockKey);
            }),
        );
        continue;
      }
    }

    const lockKey = `${baseId}:${targetKey}:${options.retryPartial ? 'retry' : 'std'}`;
    if (inFlightKeys.has(lockKey)) continue;

    inFlightKeys.add(lockKey);
    latestTargetByBaseId.set(baseId, targetKey);

    const task = (async () => {
      try {
        const result = await inlineSakuttoFontsIntoPeleSvgDataUrl(
          file.dataURL,
          fontProfile,
          options,
        );
        if (!result) return;
        // Abort if a newer profile request superseded this one while awaiting fetch
        if (latestTargetByBaseId.get(baseId) !== targetKey) return;

        // Verify at least one non-deleted image element still references this fileId
        const stillReferenced = api.getSceneElements().some(
          (el) =>
            el.type === 'image' &&
            !el.isDeleted &&
            (el as ExcalidrawElement & { fileId?: string | null }).fileId === fileId,
        );
        if (!stillReferenced) return;

        const nextFileId = result.isPartial
          ? buildPeleTargetFileId(baseId, fontProfile, ++partialAttemptSeq)
          : completeTargetId;

        const patchedFile: BinaryFileData = {
          ...file,
          id: nextFileId as FileId,
          dataURL: result.dataUrl,
          lastRetrieved: Date.now(),
        };
        inspectedFileCache.set(patchedFile, {
          isPele: true,
          appliedAttr: result.isPartial ? `${targetKey}:partial` : targetKey,
        });

        api.addFiles([patchedFile]);
        replaceImageElementFileIds(api, fileId, nextFileId);
      } finally {
        inFlightKeys.delete(lockKey);
      }
    })();

    tasks.push(task);
  }

  return tasks;
}

/**
 * Re-applies the active hand-drawn font profile to all `pele` SVGs
 * currently present on the canvas.
 */
export function reapplyPeleSvgFontsInScene(
  api: ExcalidrawImperativeAPI | null,
  fontProfile: FontProfile,
  options: SchedulePeleInliningOptions = {},
): Promise<void>[] {
  if (!api) return [];
  return schedulePeleSvgFontInlining(
    api,
    api.getSceneElements(),
    api.getFiles(),
    fontProfile,
    options,
  );
}

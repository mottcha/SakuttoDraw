import { CaptureUpdateAction, FONT_FAMILY } from '@excalidraw/excalidraw';
import type { ExcalidrawElement, FileId } from '@excalidraw/excalidraw/element/types';
import type { BinaryFileData, BinaryFiles, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RegisteredFontsMap } from '../excalidraw/fontsAdapter';
import {
  buildPeleTargetFileId,
  decodeSvgDataUrl,
  encodeSvgDataUrl,
  inlineSakuttoFontsIntoPeleSvgDataUrl,
  isPeleSvgNeedsInlining,
  resetPeleSvgFontInlinerStateForTests,
  schedulePeleSvgFontInlining,
  stripPeleFontSuffix,
} from '../annotator/peleSvgFontInliner';

const PELE_MINDMAP_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" class="pele pele-mindmap" viewBox="0 0 200 100" width="200" height="100" style="--_bg:#fff;font:16px sans-serif;font-family:var(--pele-font,sans-serif)"><text><tspan>Hello 日本語</tspan></text></svg>';

const REGULAR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><text>Normal SVG</text></svg>';

function makeMockRegisteredFonts(): RegisteredFontsMap {
  return new Map([
    [
      FONT_FAMILY.Nunito,
      {
        metadata: {},
        fontFaces: [
          {
            urls: ['https://example.local/fonts/BizUdpGothic/latin.woff2'],
            fontFace: {
              family: 'Nunito',
              weight: '100 900',
              style: 'normal',
              unicodeRange: 'U+0020-007E',
            },
          },
          {
            urls: ['https://example.local/fonts/BizUdpGothic/jp.woff2'],
            fontFace: {
              family: 'Nunito',
              weight: '100 900',
              style: 'normal',
              unicodeRange: 'U+3000-9FFF',
            },
          },
        ],
      },
    ],
    [
      FONT_FAMILY.Excalifont,
      {
        metadata: {},
        fontFaces: [
          {
            urls: ['https://example.local/fonts/Excalifont/latin.woff2'],
            fontFace: {
              family: 'Excalifont',
              weight: '400',
              style: 'normal',
              unicodeRange: 'U+0020-007E',
            },
          },
        ],
      },
    ],
    [
      999,
      {
        metadata: {},
        fontFaces: [
          {
            urls: ['https://example.local/fonts/SetoJP/jp.woff2'],
            fontFace: {
              family: 'Xiaolai',
              weight: '400',
              style: 'normal',
              unicodeRange: 'U+3000-9FFF',
            },
          },
        ],
      },
    ],
  ]) as unknown as RegisteredFontsMap;
}

function makeOkFetch(): typeof fetch {
  return vi.fn(async () => ({
    ok: true,
    arrayBuffer: async () => new Uint8Array([0x77, 0x4f, 0x46, 0x32]).buffer,
  })) as unknown as typeof fetch;
}

function makeBinarySvgFile(id: string, svgText: string): BinaryFileData {
  return {
    id: id as FileId,
    mimeType: 'image/svg+xml',
    dataURL: encodeSvgDataUrl(svgText),
    created: 1,
    lastRetrieved: 1,
  };
}

function makeImageElement(id: string, fileId: string, isDeleted = false): ExcalidrawElement {
  return {
    id,
    type: 'image',
    fileId: fileId as FileId,
    isDeleted,
    version: 1,
    versionNonce: 100,
    x: 0,
    y: 0,
    width: 200,
    height: 100,
  } as unknown as ExcalidrawElement;
}

describe('peleSvgFontInliner', () => {
  beforeEach(() => {
    resetPeleSvgFontInlinerStateForTests();
  });

  it('round-trips UTF-8 SVG data URLs safely', () => {
    const encoded = encodeSvgDataUrl(PELE_MINDMAP_SVG);
    expect(encoded.startsWith('data:image/svg+xml;base64,')).toBe(true);
    expect(decodeSvgDataUrl(encoded)).toBe(PELE_MINDMAP_SVG);
  });

  it('strips previous __sf_* suffixes cleanly when generating base IDs', () => {
    expect(stripPeleFontSuffix('abc123')).toBe('abc123');
    expect(stripPeleFontSuffix('abc123__sf_normal_ja')).toBe('abc123');
    expect(stripPeleFontSuffix('abc123__sf_hand_zh-TW_p2')).toBe('abc123');
    expect(buildPeleTargetFileId('abc123', 'zh-TW')).toBe('abc123__sf_hand_zh-TW');
  });

  it('identifies only pele SVGs that do not match the target profile', () => {
    const peleFile = makeBinarySvgFile('p1', PELE_MINDMAP_SVG);
    const regularFile = makeBinarySvgFile('r1', REGULAR_SVG);
    const alreadyHandJa = makeBinarySvgFile(
      'p1__sf_hand_ja',
      PELE_MINDMAP_SVG.replace('<svg ', '<svg data-sakutto-fonts="hand:ja" '),
    );
    const partialHandJa = makeBinarySvgFile(
      'p1__sf_hand_ja_p1',
      PELE_MINDMAP_SVG.replace('<svg ', '<svg data-sakutto-fonts="hand:ja:partial" '),
    );

    expect(isPeleSvgNeedsInlining(peleFile, 'ja')).toBe(true);
    expect(isPeleSvgNeedsInlining(regularFile, 'ja')).toBe(false);
    expect(isPeleSvgNeedsInlining(alreadyHandJa, 'ja')).toBe(false);
    expect(isPeleSvgNeedsInlining(alreadyHandJa, 'ko')).toBe(true);
    expect(isPeleSvgNeedsInlining(partialHandJa, 'ja')).toBe(false);
    expect(isPeleSvgNeedsInlining(partialHandJa, 'ja', { retryPartial: true })).toBe(true);
  });

  it('inlines hand-drawn WOFF2 fonts and replaces style.style-fonts cleanly across profile switches', async () => {
    const fetchFn = makeOkFetch();
    const registeredFonts = makeMockRegisteredFonts();

    const jaRes = await inlineSakuttoFontsIntoPeleSvgDataUrl(
      encodeSvgDataUrl(PELE_MINDMAP_SVG),
      'ja',
      { fetchFn, registeredFonts },
    );
    expect(jaRes).not.toBeNull();
    expect(jaRes?.inlinedCount).toBe(2);
    expect(jaRes?.failedFetchCount).toBe(0);
    expect(jaRes?.isPartial).toBe(false);

    const jaSvg = decodeSvgDataUrl(jaRes!.dataUrl)!;
    const jaStyle = new DOMParser()
      .parseFromString(jaSvg, 'image/svg+xml')
      .documentElement.getAttribute('style');
    expect(jaSvg).toContain('data-sakutto-fonts="hand:ja"');
    expect(jaStyle).toContain('--pele-font:"Excalifont", "Xiaolai", sans-serif');
    expect(jaStyle).toContain('font-family:"Excalifont", "Xiaolai", sans-serif');
    expect(jaSvg).toContain('@font-face { font-family: Excalifont;');
    expect(jaSvg).toContain('@font-face { font-family: Xiaolai;');
    expect(jaSvg).toContain('data:font/woff2;base64,');

    const koRes = await inlineSakuttoFontsIntoPeleSvgDataUrl(
      jaRes!.dataUrl,
      'ko',
      { fetchFn, registeredFonts },
    );
    expect(koRes).not.toBeNull();
    expect(koRes?.inlinedCount).toBe(2);

    const koSvg = decodeSvgDataUrl(koRes!.dataUrl)!;
    expect(koSvg).toContain('data-sakutto-fonts="hand:ko"');
    expect(koSvg.match(/<style[^>]*class="style-fonts"/g)).toHaveLength(1);
  });

  it('updates only referenced image elements via api.addFiles + CaptureUpdateAction.NEVER and ignores unreferenced old files', async () => {
    const fetchFn = makeOkFetch();
    const registeredFonts = makeMockRegisteredFonts();

    let sceneElements: ExcalidrawElement[] = [makeImageElement('el1', 'orig1')];
    const filesMap: BinaryFiles = {
      orig1: makeBinarySvgFile('orig1', PELE_MINDMAP_SVG),
    };

    const addFiles = vi.fn((added: BinaryFileData[]) => {
      for (const f of added) {
        filesMap[f.id] = f;
      }
    });
    const updateScene = vi.fn((arg: { elements?: readonly ExcalidrawElement[]; captureUpdate?: unknown }) => {
      if (arg.elements) {
        sceneElements = [...arg.elements];
      }
    });
    const api = {
      getSceneElements: () => sceneElements,
      getFiles: () => filesMap,
      addFiles,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI;

    const tasks = schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
      fetchFn,
      registeredFonts,
    });
    expect(tasks).toHaveLength(1);
    await Promise.all(tasks);

    expect(addFiles).toHaveBeenCalledTimes(1);
    expect(updateScene).toHaveBeenCalledTimes(1);
    expect(updateScene.mock.calls[0][0].captureUpdate).toBe(CaptureUpdateAction.NEVER);
    expect((sceneElements[0] as unknown as { fileId: string }).fileId).toBe('orig1__sf_hand_ja');

    // Old orig1 still exists in filesMap, but element now references orig1__sf_hand_ja -> must be a no-op
    const secondTasks = schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
      fetchFn,
      registeredFonts,
    });
    expect(secondTasks).toHaveLength(0);
    expect(addFiles).toHaveBeenCalledTimes(1);

    // Redo scenario: element reverts to orig1 while orig1__sf_hand_ja is already cached in filesMap
    sceneElements = [makeImageElement('el1', 'orig1')];
    const fetchCallsBeforeRedo = (fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    const redoTasks = schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
      fetchFn,
      registeredFonts,
    });
    expect(redoTasks).toHaveLength(1);
    await Promise.all(redoTasks);
    expect((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(fetchCallsBeforeRedo);
    expect((sceneElements[0] as unknown as { fileId: string }).fileId).toBe('orig1__sf_hand_ja');
  });

  it('marks partial on fetch failure and retries when retryPartial is true', async () => {
    const registeredFonts = makeMockRegisteredFonts();
    let failCjk = true;
    const fetchFn = vi.fn(async (url: string) => {
      if (failCjk && url.includes('jp.woff2')) {
        return { ok: false, status: 404 };
      }
      return {
        ok: true,
        arrayBuffer: async () => new Uint8Array([0x77, 0x4f, 0x46, 0x32]).buffer,
      };
    }) as unknown as typeof fetch;

    let sceneElements: ExcalidrawElement[] = [makeImageElement('el1', 'orig2')];
    const filesMap: BinaryFiles = {
      orig2: makeBinarySvgFile('orig2', PELE_MINDMAP_SVG),
    };
    const api = {
      getSceneElements: () => sceneElements,
      getFiles: () => filesMap,
      addFiles: (added: BinaryFileData[]) => {
        for (const f of added) filesMap[f.id] = f;
      },
      updateScene: (arg: { elements?: readonly ExcalidrawElement[] }) => {
        if (arg.elements) sceneElements = [...arg.elements];
      },
    } as unknown as ExcalidrawImperativeAPI;

    await Promise.all(
      schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
        fetchFn,
        registeredFonts,
      }),
    );
    const partialId = (sceneElements[0] as unknown as { fileId: string }).fileId;
    expect(partialId).toMatch(/^orig2__sf_hand_ja_p\d+$/);
    expect(decodeSvgDataUrl(filesMap[partialId].dataURL)).toContain('data-sakutto-fonts="hand:ja:partial"');

    // Normal onChange does not infinitely retry while offline
    expect(
      schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
        fetchFn,
        registeredFonts,
      }),
    ).toHaveLength(0);

    // After CJK pack finishes downloading, retryPartial succeeds and promotes to complete fileId
    failCjk = false;
    await Promise.all(
      schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
        fetchFn,
        registeredFonts,
        retryPartial: true,
      }),
    );
    expect((sceneElements[0] as unknown as { fileId: string }).fileId).toBe('orig2__sf_hand_ja');
    expect(decodeSvgDataUrl(filesMap.orig2__sf_hand_ja.dataURL)).toContain(
      'data-sakutto-fonts="hand:ja"',
    );
  });

  it('does not write back if the image element was deleted before async inlining finished', async () => {
    const registeredFonts = makeMockRegisteredFonts();
    const resolvers: Array<() => void> = [];
    const fetchFn = vi.fn(
      () =>
        new Promise((resolve) => {
          resolvers.push(() =>
            resolve({
              ok: true,
              arrayBuffer: async () => new Uint8Array([0x77, 0x4f, 0x46, 0x32]).buffer,
            }),
          );
        }),
    ) as unknown as typeof fetch;

    let sceneElements: ExcalidrawElement[] = [makeImageElement('el1', 'orig3')];
    const filesMap: BinaryFiles = {
      orig3: makeBinarySvgFile('orig3', PELE_MINDMAP_SVG),
    };
    const addFiles = vi.fn();
    const updateScene = vi.fn();
    const api = {
      getSceneElements: () => sceneElements,
      getFiles: () => filesMap,
      addFiles,
      updateScene,
    } as unknown as ExcalidrawImperativeAPI;

    const tasks = schedulePeleSvgFontInlining(api, sceneElements, filesMap, 'ja', {
      fetchFn,
      registeredFonts,
    });
    expect(tasks).toHaveLength(1);

    // Delete element before fetches resolve
    sceneElements = [];
    await new Promise((r) => setTimeout(r, 0));
    while (resolvers.length > 0) {
      resolvers.shift()?.();
    }
    await Promise.all(tasks);

    expect(addFiles).not.toHaveBeenCalled();
    expect(updateScene).not.toHaveBeenCalled();
  });
});

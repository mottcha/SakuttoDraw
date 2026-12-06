#!/usr/bin/env python3
"""
Generate pre-split WOFF2 font chunks from a TTF/OTF source font for SakuttoDraw,
or extract a compact CSS unicode-range manifest from an existing WOFF2 font.

Usage:
  python3 scripts/build-jp-font-chunks.py --input /path/to/Font.ttf --prefix MPlusRounded --output-dir assets/fonts/MPlusRounded --include-latin
  python3 scripts/build-jp-font-chunks.py --scale-mono-x-dir assets/fonts/ComicShannsMono --output-dir assets/fonts/ComicShannsMono500 --prefix ComicShannsMono500 --orig-adv 550 --target-adv 500 --source-label "Comic Shanns (MIT)"
  python3 scripts/build-jp-font-chunks.py --extract-range /path/to/CascadiaMono-Regular.woff2 --file-ref fonts/CascadiaMono/CascadiaMono-Regular.woff2 --output-manifest assets/fonts/CascadiaMono/manifest.json
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import pathlib
import sys
import tempfile
from typing import Iterable

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import ttProgram
from fontTools.varLib.instancer import instantiateVariableFont

REQUIRED_VERIFY_CODEPOINTS = {
    0x7F6E: "置",
    0x76F4: "直",
    0x771F: "真",
    0x6D77: "海",
    0x9AA8: "骨",
    0x6B21: "次",
    0x5316: "化",
    0x4EE4: "令",
    0x3001: "、",
    0x3002: "。",
    0x3042: "あ",
    0x30A2: "ア",
}

REQUIRED_VERIFY_BY_CHARSET: dict[str, dict[int, str]] = {
    "ja": REQUIRED_VERIFY_CODEPOINTS,
    "ko": {
        0xAC00: "가",
        0xD55C: "한",
        0xAE00: "글",
    },
    "zh-CN": {
        0x6211: "我",
        0x56FD: "国",
        0x8BBE: "设",
        0x7F6E: "置",
        0x70B9: "点",
        0x51FB: "击",
        0x3002: "。",
        0xFF0C: "，",
    },
    "zh-TW": {
        0x81FA: "臺",
        0x7063: "灣",
        0x5B78: "學",
        0x7FD2: "習",
        0x5716: "圖",
        0x9928: "館",
        0x88E1: "裡",
        0x9EDE: "點",
        0x64CA: "擊",
        0x5132: "儲",
        0x3002: "。",
        0xFF0C: "，",
    },
}

WHITESPACE_KEEP_CPS = {0x0020, 0x00A0, 0x3000}


def build_ks_x_1001_hangul_tiers(available_cps: set[int]) -> tuple[list[int], list[int]]:
    """Return (ks_x_1001_hangul, extra_modern_hangul) codepoints."""
    ks_hangul: list[int] = []
    seen: set[int] = set()
    for hi in range(0xB0, 0xFD):
        for lo in range(0xA1, 0xFF):
            try:
                ch = bytes([hi, lo]).decode("euc-kr")
            except UnicodeDecodeError:
                continue
            if len(ch) != 1:
                continue
            cp = ord(ch)
            if 0xAC00 <= cp <= 0xD7A3 and cp in available_cps and cp not in seen:
                seen.add(cp)
                ks_hangul.append(cp)
    extra_hangul = [cp for cp in range(0xAC00, 0xD7A4) if cp in available_cps and cp not in seen]
    return ks_hangul, extra_hangul


def build_gb2312_hanzi_tiers(available_cps: set[int]) -> tuple[list[int], list[int]]:
    """Return (gb2312_level1, gb2312_level2_plus_common) Simplified Chinese Hanzi codepoints."""
    level1: list[int] = []
    level2: list[int] = []
    seen: set[int] = set()
    # GB2312: ku 16..55 = Level 1 (3,755), ku 56..87 = Level 2 (3,008)
    for ku in range(16, 88):
        for ten in range(1, 95):
            try:
                ch = bytes([ku + 0xA0, ten + 0xA0]).decode("gb2312")
            except UnicodeDecodeError:
                continue
            if len(ch) != 1:
                continue
            cp = ord(ch)
            if cp in seen or cp not in available_cps:
                continue
            seen.add(cp)
            if ku <= 55:
                level1.append(cp)
            else:
                level2.append(cp)
    # Include essential modern SC characters outside GB2312 (e.g. colloquial / UI chars)
    for ch in "嗯啰呗喵哒喔镕喆":
        cp = ord(ch)
        if cp in available_cps and cp not in seen:
            seen.add(cp)
            level2.append(cp)
    return level1, level2


def build_big5_hanzi_tiers(available_cps: set[int], max_rare: int = 1600) -> tuple[list[int], list[int]]:
    """Return (big5_common_5401, big5_rare_subset) Traditional Chinese Hanzi codepoints."""
    common: list[int] = []
    rare: list[int] = []
    seen: set[int] = set()
    # Big5: 0xA440..0xC67E = Common (5,401; superset of Taiwan MOE 4,808), 0xC940..0xF9D5 = Rare
    for hi in range(0xA4, 0xFA):
        for lo in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            if hi == 0xC6 and lo > 0x7E:
                continue
            if 0xC7 <= hi <= 0xC8:
                continue
            if hi == 0xF9 and lo > 0xD5:
                continue
            try:
                ch = bytes([hi, lo]).decode("big5")
            except UnicodeDecodeError:
                continue
            if len(ch) != 1:
                continue
            cp = ord(ch)
            if cp in seen or cp not in available_cps:
                continue
            if not (0x4E00 <= cp <= 0x9FFF or 0x3400 <= cp <= 0x4DBF):
                continue
            seen.add(cp)
            if hi <= 0xC6:
                common.append(cp)
            elif len(rare) < max_rare:
                rare.append(cp)
    # Ensure essential Taiwan daily/colloquial chars are always included
    for ch in "臺裡為啟群衛麵館點擊儲存鬱蔥響應瀏覽厝妳囉喔嗯":
        cp = ord(ch)
        if cp in available_cps and cp not in seen:
            seen.add(cp)
            rare.append(cp)
    return common, rare


def build_core_symbols_for_charset(charset: str, available_cps: set[int]) -> list[int]:
    """Return non-Hanzi / non-Hangul-syllable core script & punctuation codepoints for the charset."""
    if charset == "ja":
        return build_core_kana_and_symbols(available_cps)
    if charset == "ko":
        ranges = [
            (0x20A9, 0x20A9),  # Won sign ₩
            (0x3000, 0x303F),  # CJK Symbols & Punctuation
            (0x1100, 0x11FF),  # Hangul Jamo
            (0x3130, 0x318F),  # Hangul Compatibility Jamo
            (0xFF01, 0xFF60),  # Fullwidth ASCII & punctuation
            (0xFFE0, 0xFFE6),  # Fullwidth currency/symbols (₩, ￥)
        ]
    elif charset == "zh-CN":
        ranges = [
            (0x2014, 0x2014),  # —
            (0x2018, 0x2019),  # ‘’
            (0x201C, 0x201D),  # “”
            (0x2026, 0x2026),  # …
            (0x3000, 0x303F),  # CJK Symbols & Punctuation
            (0xFF01, 0xFF60),  # Fullwidth ASCII & punctuation
            (0xFFE0, 0xFFE6),  # Fullwidth currency/symbols
        ]
    elif charset == "zh-TW":
        ranges = [
            (0x02C7, 0x02CB),  # Bopomofo tone marks (ˇ ˊ ˋ)
            (0x02D9, 0x02D9),  # Bopomofo light tone dot (˙)
            (0x2014, 0x2014),  # —
            (0x2018, 0x2019),  # ‘’
            (0x201C, 0x201D),  # “”
            (0x2026, 0x2026),  # …
            (0x3000, 0x303F),  # CJK Symbols & Punctuation
            (0x3105, 0x312F),  # Bopomofo (注音符號)
            (0xFE30, 0xFE4F),  # CJK Compatibility Forms (vertical/TW brackets)
            (0xFF01, 0xFF60),  # Fullwidth ASCII & punctuation
            (0xFFE0, 0xFFE6),  # Fullwidth currency/symbols
        ]
    else:
        raise ValueError(f"Unsupported charset: {charset}")

    cps: list[int] = []
    seen: set[int] = set()
    for start, end in ranges:
        for cp in range(start, end + 1):
            if cp in available_cps and cp not in seen:
                seen.add(cp)
                cps.append(cp)
    return cps


# Practical Japanese kanji outside JIS X 0208 (2010 Joyo Kanji / Hyogai / CP932 / common jinmei)
JA_EXTRA_KANJI = (
    "𠮟剝塡頰俱吞噓屛幷瘦繫萊蔣蟬蠟軀醬醱顚鷗麴嚙"
    "髙﨑𠮷彅塚德瀨摑搔繡禱"
    "神祥福都侮僧免勉勤卑喝嘆器塀墨層屮悔慨憎"
    "懲敏既暑梅海渚漢煮爫琢碑社祉祈祐祖祝禍禎穀突節練縉繁署者臭艹艹著褐視謁謹賓贈辶逸難響頻"
)


def build_jis_x_0208_kanji_tiers(available_cps: set[int] | None = None) -> tuple[list[int], list[int]]:
    """Return (level1_kanji, level2_kanji_plus_extra) codepoints from JIS X 0208 + practical extras."""
    level1: list[int] = []
    level2: list[int] = []
    seen: set[int] = set()
    # JIS X 0208: ku 16..47 = Level 1 Kanji (2,965), ku 48..84 = Level 2 Kanji (3,390)
    for ku in range(16, 85):
        for ten in range(1, 95):
            try:
                ch = bytes([ku + 0xA0, ten + 0xA0]).decode("euc-jp")
            except UnicodeDecodeError:
                continue
            if len(ch) != 1:
                continue
            cp = ord(ch)
            if cp in seen:
                continue
            seen.add(cp)
            if ku <= 47:
                level1.append(cp)
            else:
                level2.append(cp)
    for ch in JA_EXTRA_KANJI:
        cp = ord(ch)
        if cp in seen:
            continue
        if available_cps is not None and cp not in available_cps:
            continue
        seen.add(cp)
        level2.append(cp)
    return level1, level2


def build_latin_and_symbols(
    available_cps: set[int],
    include_box_drawing: bool = False,
) -> list[int]:
    """Basic Latin, Latin-1, Latin-Ext, general punctuation, arrows, math, and optional Box Drawing."""
    ranges = [
        (0x0020, 0x007E),  # Basic Latin
        (0x00A0, 0x00FF),  # Latin-1 Supplement
        (0x0100, 0x024F),  # Latin Extended-A/B
        (0x02C6, 0x02DC),  # Spacing Modifier Letters
        (0x2000, 0x206F),  # General Punctuation
        (0x20A0, 0x20CF),  # Currency Symbols
        (0x2100, 0x214F),  # Letterlike Symbols
        (0x2190, 0x21FF),  # Arrows
        (0x2200, 0x22FF),  # Mathematical Operators
    ]
    if include_box_drawing:
        ranges.extend([
            (0x2500, 0x257F),  # Box Drawing
            (0x2580, 0x259F),  # Block Elements
            (0x25A0, 0x25FF),  # Geometric Shapes
        ])
    cps: list[int] = []
    for start, end in ranges:
        for cp in range(start, end + 1):
            if cp in available_cps:
                cps.append(cp)
    return cps


def build_core_kana_and_symbols(available_cps: set[int]) -> list[int]:
    """Kana, Japanese punctuation, and fullwidth/halfwidth Japanese symbols."""
    ranges = [
        (0x3000, 0x303F),  # CJK Symbols and Punctuation (includes U+3000, 、, 。, 「」, 々)
        (0x3040, 0x309F),  # Hiragana
        (0x30A0, 0x30FF),  # Katakana
        (0xFF01, 0xFF60),  # Fullwidth ASCII variants / Japanese fullwidth punctuation
        (0xFF61, 0xFF9F),  # Halfwidth Katakana & punctuation
        (0xFFE0, 0xFFE6),  # Fullwidth currency / symbols
    ]
    cps: list[int] = []
    for start, end in ranges:
        for cp in range(start, end + 1):
            if cp in available_cps:
                cps.append(cp)
    return cps


def serialize_unicode_range(codepoints: Iterable[int]) -> str:
    """Serialize sorted codepoints into compact CSS unicode-range syntax."""
    sorted_cps = sorted(set(codepoints))
    if not sorted_cps:
        return ""
    tokens: list[str] = []
    run_start = sorted_cps[0]
    run_end = sorted_cps[0]
    for cp in sorted_cps[1:]:
        if cp == run_end + 1:
            run_end = cp
        else:
            if run_start == run_end:
                tokens.append(f"U+{run_start:x}")
            else:
                tokens.append(f"U+{run_start:x}-{run_end:x}")
            run_start = cp
            run_end = cp
    if run_start == run_end:
        tokens.append(f"U+{run_start:x}")
    else:
        tokens.append(f"U+{run_start:x}-{run_end:x}")
    return ",".join(tokens)


def chunk_list(items: list[int], size: int) -> list[list[int]]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def inspect_valid_codepoints(font: TTFont) -> set[int]:
    """Return codepoints mapped to non-empty glyphs (plus required whitespace codepoints)."""
    cmap = font.getBestCmap() or {}
    if "glyf" in font:
        glyf = font["glyf"]
        valid: set[int] = set()
        for cp, glyph_name in cmap.items():
            if cp in WHITESPACE_KEEP_CPS:
                valid.add(cp)
                continue
            glyph = glyf[glyph_name]
            if glyph.numberOfContours != 0:
                valid.add(cp)
        return valid
    return set(cmap.keys())


def _rename_family_records(font: TTFont, family_name: str) -> None:
    if "name" not in font:
        return
    ps_name = family_name.replace(" ", "")
    full_name = f"{family_name} Regular"
    for rec in font["name"].names:
        if rec.nameID in (1, 16):
            val = family_name
        elif rec.nameID == 4:
            val = full_name
        elif rec.nameID == 6:
            val = ps_name
        else:
            continue
        rec.string = val.encode("utf-16-be") if rec.isUnicode() else val.encode("latin-1", "replace")


def _scale_glyf_uniform(font: TTFont, scale: float) -> None:
    if "glyf" not in font:
        raise ValueError("Uniform glyph scaling requires a TrueType 'glyf' table (CFF outlines unsupported)")
    glyf = font["glyf"]
    hmtx = font["hmtx"]
    glyph_set = font.getGlyphSet()
    new_glyphs = {}
    new_metrics = {}

    for gname in font.getGlyphOrder():
        orig_g = glyf[gname]
        adv, orig_lsb = hmtx[gname]
        new_adv = round(adv * scale)

        if orig_g.numberOfContours == 0:
            new_glyphs[gname] = orig_g
            new_metrics[gname] = (new_adv, round(orig_lsb * scale))
            continue

        rec = DecomposingRecordingPen(glyph_set)
        glyph_set[gname].draw(rec)
        pen = TTGlyphPen(None)
        tpen = TransformPen(pen, (scale, 0, 0, scale, 0, 0))
        rec.replay(tpen)
        built = pen.glyph()
        built.recalcBounds(glyf)
        new_glyphs[gname] = built
        new_lsb = getattr(built, "xMin", round(orig_lsb * scale))
        new_metrics[gname] = (new_adv, new_lsb)

    for gname, g in new_glyphs.items():
        glyf[gname] = g
        hmtx[gname] = new_metrics[gname]

    font["hhea"].advanceWidthMax = max((adv for adv, _ in hmtx.metrics.values()), default=0)


def optimize_ttf_for_windows_aa(font: TTFont) -> bool:
    """Strip legacy TrueType hinting and enable DirectWrite symmetric grayscale AA.

    No-op for CFF/OTF fonts (returns False).
    """
    if "glyf" not in font:
        return False

    for tbl in ("fpgm", "prep", "cvt "):
        if tbl in font:
            del font[tbl]

    glyf = font["glyf"]
    for gname in font.getGlyphOrder():
        glyph = glyf[gname]
        if hasattr(glyph, "program") and glyph.program is not None:
            empty_prog = ttProgram.Program()
            empty_prog.fromBytecode(b"")
            glyph.program = empty_prog

    if "maxp" in font and getattr(font["maxp"], "tableVersion", 0) == 0x00010000:
        maxp = font["maxp"]
        maxp.maxZones = 1
        maxp.maxTwilightPoints = 0
        maxp.maxStorage = 0
        maxp.maxFunctionDefs = 0
        maxp.maxInstructionDefs = 0
        maxp.maxStackElements = 0
        maxp.maxSizeOfInstructions = 0

    gasp = newTable("gasp")
    gasp.version = 1
    gasp.gaspRange = {0xFFFF: 0x000A}  # GASP_DOGRAY | GASP_SYMMETRIC_SMOOTHING
    font["gasp"] = gasp

    if "head" in font:
        # Clear bits 2 (instructions depend on point size), 3 (force PPEM integer),
        # and 4 (instructions may alter advance width)
        font["head"].flags &= ~0x001C

    return True


def subset_to_woff2_bytes(
    src_path: pathlib.Path,
    codepoints: list[int],
    keep_ligatures: bool = False,
    rename_family: str = "",
    scale_glyphs: float = 1.0,
    strip_tt_hints: bool = True,
) -> bytes:
    font = TTFont(str(src_path), recalcBBoxes=False, recalcTimestamp=False)
    options = Options()
    options.flavor = "woff2"
    features = ["kern", "ccmp", "locl", "mark", "mkmk"]
    if keep_ligatures:
        features.extend(["calt", "liga"])
    options.layout_features = features
    # Keep copyright, family, version, and SIL OFL 1.1 license strings in every chunk
    options.name_IDs = [0, 1, 2, 4, 5, 6, 13, 14, 16]
    options.name_legacy = False
    options.notdef_outline = True
    options.recalc_bounds = False
    options.recalc_timestamp = False
    if strip_tt_hints and "glyf" in font:
        options.hinting = False
    options.drop_tables += ["DSIG"]

    subsetter = Subsetter(options=options)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)

    if scale_glyphs != 1.0:
        _scale_glyf_uniform(font, scale_glyphs)
        font.recalcBBoxes = True

    if strip_tt_hints:
        optimize_ttf_for_windows_aa(font)

    if rename_family:
        _rename_family_records(font, rename_family)

    buf = io.BytesIO()
    font.save(buf)
    font.close()
    return buf.getvalue()


def _replace_hash_in_filename(filename: str, new_digest: str) -> str:
    stem = filename[:-6] if filename.endswith(".woff2") else filename
    parts = stem.rsplit("-", 1)
    if len(parts) == 2 and len(parts[1]) == 8 and all(c in "0123456789abcdef" for c in parts[1].lower()):
        return f"{parts[0]}-{new_digest}.woff2"
    return f"{stem}-{new_digest}.woff2"


def optimize_aa_dir(target_dir: pathlib.Path) -> int:
    """In-place optimize existing TrueType WOFF2 chunks in a font pack directory for Windows AA."""
    manifest_path = target_dir / "manifest.json"
    if not target_dir.is_dir() or not manifest_path.is_file():
        print(f"ERROR: Font pack directory or manifest.json not found: {target_dir}", file=sys.stderr)
        return 1

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    chunks = manifest.get("chunks", [])
    if not isinstance(chunks, list) or not chunks:
        print(f"ERROR: No chunks found in manifest: {manifest_path}", file=sys.stderr)
        return 1

    def _process_entry(entry: dict) -> tuple[bool, int]:
        rel = str(entry.get("file", ""))
        old_name = pathlib.Path(rel).name
        old_path = target_dir / old_name
        if not old_path.is_file():
            raise FileNotFoundError(f"Missing chunk file: {old_path}")
        font = TTFont(str(old_path), recalcBBoxes=False, recalcTimestamp=False)
        changed = optimize_ttf_for_windows_aa(font)
        if not changed:
            font.close()
            return False, old_path.stat().st_size
        font.flavor = "woff2"
        buf = io.BytesIO()
        font.save(buf)
        font.close()
        woff2_bytes = buf.getvalue()
        digest = hashlib.sha256(woff2_bytes).hexdigest()[:8]
        new_name = _replace_hash_in_filename(old_name, digest)
        new_path = target_dir / new_name
        new_path.write_bytes(woff2_bytes)
        if new_path != old_path and old_path.exists():
            old_path.unlink()
        parent_rel = rel.rsplit("/", 1)[0] if "/" in rel else ""
        entry["file"] = f"{parent_rel}/{new_name}" if parent_rel else new_name
        entry["bytes"] = len(woff2_bytes)
        return True, len(woff2_bytes)

    total_bytes = 0
    optimized_count = 0
    for chunk in chunks:
        changed, size = _process_entry(chunk)
        total_bytes += size
        if changed:
            optimized_count += 1

    manifest["totalBytes"] = total_bytes
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    lg_manifest_path = target_dir / "latin-lg-manifest.json"
    if lg_manifest_path.is_file():
        lg_manifest = json.loads(lg_manifest_path.read_text(encoding="utf-8"))
        changed, _ = _process_entry(lg_manifest)
        if changed:
            optimized_count += 1
        lg_manifest_path.write_text(json.dumps(lg_manifest, indent=2) + "\n", encoding="utf-8")

    print(
        f"[build-jp-font-chunks] Optimized {optimized_count} TTF chunks for Windows AA "
        f"({total_bytes / 1024:.1f} KB) in {target_dir}"
    )
    return 0


def scale_mono_x_dir(
    src_dir: pathlib.Path,
    out_dir: pathlib.Path,
    prefix: str,
    orig_adv: int,
    target_adv: int,
    rename_family: str,
    source_label: str,
) -> int:
    if not src_dir.is_dir():
        print(f"ERROR: Source WOFF2 directory not found: {src_dir}", file=sys.stderr)
        return 1
    src_files = sorted(src_dir.glob("*.woff2"))
    if not src_files:
        print(f"ERROR: No .woff2 files found in: {src_dir}", file=sys.stderr)
        return 1

    sx = float(target_adv) / float(orig_adv)
    out_dir.mkdir(parents=True, exist_ok=True)
    for old_file in out_dir.glob("*.woff2"):
        old_file.unlink()

    manifest_chunks = []
    total_bytes = 0
    for idx, src_path in enumerate(src_files):
        font = TTFont(str(src_path))
        if "glyf" not in font:
            font.close()
            print(
                f"ERROR: Source WOFF2 {src_path} does not contain a 'glyf' table (CFF outlines unsupported)",
                file=sys.stderr,
            )
            return 1
        glyf = font["glyf"]
        hmtx = font["hmtx"]
        glyph_set = font.getGlyphSet()
        new_glyphs = {}
        new_metrics = {}

        for gname in font.getGlyphOrder():
            orig_g = glyf[gname]
            adv, orig_lsb = hmtx[gname]
            new_adv = target_adv if adv == orig_adv else round(adv * sx)

            if orig_g.numberOfContours == 0:
                new_glyphs[gname] = orig_g
                new_metrics[gname] = (new_adv, round(orig_lsb * sx))
                continue

            rec = DecomposingRecordingPen(glyph_set)
            glyph_set[gname].draw(rec)
            pen = TTGlyphPen(None)
            tpen = TransformPen(pen, (sx, 0, 0, 1.0, 0, 0))
            rec.replay(tpen)
            built = pen.glyph()
            built.recalcBounds(glyf)
            new_glyphs[gname] = built
            new_lsb = getattr(built, "xMin", round(orig_lsb * sx))
            new_metrics[gname] = (new_adv, new_lsb)

        for gname, g in new_glyphs.items():
            glyf[gname] = g
            hmtx[gname] = new_metrics[gname]

        if rename_family:
            _rename_family_records(font, rename_family)

        font["hhea"].advanceWidthMax = max(adv for adv, _ in hmtx.metrics.values())
        if "OS/2" in font:
            font["OS/2"].xAvgCharWidth = target_adv
        optimize_ttf_for_windows_aa(font)
        font.flavor = "woff2"
        buf = io.BytesIO()
        font.save(buf)
        font.close()

        woff2_bytes = buf.getvalue()
        digest = hashlib.sha256(woff2_bytes).hexdigest()[:8]
        filename = f"{prefix}-{idx:02d}-{digest}.woff2"
        out_path = out_dir / filename
        out_path.write_bytes(woff2_bytes)

        probe = TTFont(io.BytesIO(woff2_bytes))
        valid_cps = inspect_valid_codepoints(probe)
        probe.close()

        size = len(woff2_bytes)
        total_bytes += size
        manifest_chunks.append(
            {
                "file": f"fonts/{prefix}/{filename}",
                "unicodeRange": serialize_unicode_range(valid_cps),
                "bytes": size,
                "glyphCount": len(valid_cps),
            }
        )

    manifest = {
        "source": source_label or f"{rename_family or prefix}",
        "totalBytes": total_bytes,
        "chunks": manifest_chunks,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(
        f"[build-jp-font-chunks] Scaled {len(manifest_chunks)} {prefix} chunks "
        f"(adv {orig_adv}->{target_adv}, {total_bytes / 1024:.1f} KB) in {out_dir}"
    )
    return 0


def extract_woff2_range(
    woff2_path: pathlib.Path,
    file_ref: str,
    output_manifest: pathlib.Path | None,
) -> int:
    resolved = woff2_path.resolve()
    if not resolved.is_file():
        print(f"ERROR: WOFF2 font not found: {resolved}", file=sys.stderr)
        return 1
    font = TTFont(str(resolved))
    valid_cps = inspect_valid_codepoints(font)
    font.close()

    payload = {
        "file": file_ref or resolved.name,
        "unicodeRange": serialize_unicode_range(valid_cps),
        "bytes": resolved.stat().st_size,
        "glyphCount": len(valid_cps),
    }
    if output_manifest is not None:
        output_manifest.parent.mkdir(parents=True, exist_ok=True)
        output_manifest.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    else:
        print(json.dumps(payload, indent=2))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build pre-split WOFF2 font chunks")
    parser.add_argument("--input", help="Path to source TTF/OTF font")
    parser.add_argument(
        "--prefix",
        default="SetoJP",
        help="Output filename and public/fonts/<prefix> directory prefix",
    )
    parser.add_argument(
        "--source-label",
        default="",
        help="Human-readable source & license description for manifest.json",
    )
    parser.add_argument(
        "--output-dir",
        default="",
        help="Destination directory for WOFF2 chunks and manifest.json",
    )
    parser.add_argument(
        "--include-latin",
        action="store_true",
        help="Include a 00-latin chunk for full-replacement fonts (e.g. BizUdpGothic)",
    )
    parser.add_argument(
        "--include-box-drawing",
        action="store_true",
        help="Include Box Drawing / Block Elements / Geometric Shapes (U+2500-25FF) in Latin chunk",
    )
    parser.add_argument(
        "--keep-ligatures",
        action="store_true",
        help="Retain GSUB calt and liga layout features when subsetting",
    )
    parser.add_argument(
        "--rename-family",
        default="",
        help="Rewrite nameID 1/4/6/16 to this family name for RFN-compliant derivative subsets",
    )
    parser.add_argument(
        "--latin-only",
        action="store_true",
        help="Generate only the Latin chunk without deleting other chunks or requiring JIS kanji",
    )
    parser.add_argument(
        "--chunk-tag",
        default="latin",
        help="Tag used in filename when --latin-only is set (default: latin)",
    )
    parser.add_argument(
        "--charset",
        choices=["ja", "ko", "zh-CN", "zh-TW"],
        default="ja",
        help="Target character set tiering strategy (default: ja)",
    )
    parser.add_argument(
        "--vf-wght",
        type=int,
        default=0,
        help="Instantiate Variable Font weight axis (e.g. 600) before subsetting",
    )
    parser.add_argument(
        "--max-rare",
        type=int,
        default=1600,
        help="Max Tier-2 rare chars for zh-TW Big5 Rare subset (default: 1600)",
    )
    parser.add_argument(
        "--ko-ks1-only",
        action="store_true",
        help="For --charset ko, emit only KS X 1001 (2,350 syllables) + Jamo and omit Tier-2 extra Hangul",
    )
    parser.add_argument(
        "--scale-glyphs",
        type=float,
        default=1.0,
        help="Uniformly scale glyf outlines and advance widths by this factor (e.g. 1.20)",
    )
    parser.add_argument(
        "--strict-jis-count",
        action="store_true",
        help="Require exact JIS X 0208 L1=2965 and L2=3390 counts",
    )
    parser.add_argument("--kanji-per-chunk", type=int, default=140, help="Kanji count per WOFF2 chunk")
    parser.add_argument("--extract-range", help="Inspect an existing WOFF2 and output its unicodeRange manifest")
    parser.add_argument("--file-ref", default="", help="Relative file path for --extract-range manifest")
    parser.add_argument("--output-manifest", default="", help="Output JSON path for --extract-range or --latin-only")
    parser.add_argument("--scale-mono-x-dir", default="", help="Directory of WOFF2 files to horizontally scale cleanly to exact target-adv")
    parser.add_argument("--orig-adv", type=int, default=550, help="Original advance width for --scale-mono-x-dir")
    parser.add_argument("--target-adv", type=int, default=500, help="Target advance width for --scale-mono-x-dir")
    parser.add_argument(
        "--keep-tt-hints",
        action="store_true",
        help="Keep legacy TrueType hinting and gasp table instead of optimizing for Windows DirectWrite AA",
    )
    parser.add_argument(
        "--optimize-aa-dir",
        default="",
        help="In-place optimize existing TrueType WOFF2 chunks in a font pack directory for Windows DirectWrite AA",
    )
    args = parser.parse_args()

    if args.optimize_aa_dir:
        return optimize_aa_dir(pathlib.Path(args.optimize_aa_dir).resolve())

    if args.extract_range:
        return extract_woff2_range(
            pathlib.Path(args.extract_range),
            args.file_ref,
            pathlib.Path(args.output_manifest).resolve() if args.output_manifest else None,
        )

    prefix = args.prefix.strip() or "SetoJP"
    out_dir = (
        pathlib.Path(args.output_dir).resolve()
        if args.output_dir
        else (pathlib.Path(__file__).resolve().parent.parent / "assets" / "fonts" / prefix).resolve()
    )

    if args.scale_mono_x_dir:
        return scale_mono_x_dir(
            pathlib.Path(args.scale_mono_x_dir).resolve(),
            out_dir,
            prefix,
            args.orig_adv,
            args.target_adv,
            args.rename_family,
            args.source_label,
        )

    if not args.input:
        print("ERROR: --input is required unless --extract-range or --scale-mono-x-dir is used", file=sys.stderr)
        return 1

    src_path = pathlib.Path(args.input).resolve()
    if not src_path.is_file():
        print(f"ERROR: Source font not found: {src_path}", file=sys.stderr)
        return 1

    temp_vf_dir: tempfile.TemporaryDirectory[str] | None = None
    effective_src_path = src_path
    if args.vf_wght > 0:
        vf_font = TTFont(str(src_path))
        if "fvar" not in vf_font:
            vf_font.close()
            print(f"ERROR: --vf-wght {args.vf_wght} requested but source font has no fvar table", file=sys.stderr)
            return 1
        static_font = instantiateVariableFont(vf_font, {"wght": args.vf_wght}, inplace=False)
        vf_font.close()
        temp_vf_dir = tempfile.TemporaryDirectory()
        effective_src_path = pathlib.Path(temp_vf_dir.name) / f"instantiated-w{args.vf_wght}{src_path.suffix}"
        static_font.save(str(effective_src_path))
        static_font.close()

    try:
        return _run_build_with_source(args, effective_src_path, prefix, out_dir)
    finally:
        if temp_vf_dir is not None:
            temp_vf_dir.cleanup()


def _run_build_with_source(
    args: argparse.Namespace,
    src_path: pathlib.Path,
    prefix: str,
    out_dir: pathlib.Path,
) -> int:
    probe = TTFont(str(src_path))
    upm = probe["head"].unitsPerEm
    asc = probe["hhea"].ascender
    desc = probe["hhea"].descender
    valid_cps = inspect_valid_codepoints(probe)
    probe.close()

    if args.latin_only:
        latin_cps = build_latin_and_symbols(valid_cps, include_box_drawing=args.include_box_drawing)
        if not latin_cps:
            print("ERROR: No Latin glyphs found for --latin-only", file=sys.stderr)
            return 1
        tag = args.chunk_tag.strip() or "latin"
        out_dir.mkdir(parents=True, exist_ok=True)
        for old_file in out_dir.glob(f"{prefix}-*-{tag}-*.woff2"):
            old_file.unlink()
        woff2_bytes = subset_to_woff2_bytes(
            src_path,
            latin_cps,
            keep_ligatures=args.keep_ligatures,
            rename_family=args.rename_family,
            scale_glyphs=args.scale_glyphs,
            strip_tt_hints=not args.keep_tt_hints,
        )
        digest = hashlib.sha256(woff2_bytes).hexdigest()[:8]
        filename = f"{prefix}-00-{tag}-{digest}.woff2"
        (out_dir / filename).write_bytes(woff2_bytes)
        payload = {
            "file": f"fonts/{prefix}/{filename}",
            "unicodeRange": serialize_unicode_range(latin_cps),
            "bytes": len(woff2_bytes),
            "glyphCount": len(latin_cps),
        }
        if args.output_manifest:
            out_m = pathlib.Path(args.output_manifest).resolve()
            out_m.parent.mkdir(parents=True, exist_ok=True)
            out_m.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        else:
            print(json.dumps(payload, indent=2))
        print(f"[build-jp-font-chunks] Generated latin-only {filename} ({len(latin_cps)} chars, {len(woff2_bytes) / 1024:.1f} KB) in {out_dir}")
        return 0

    charset = args.charset
    required_verify = REQUIRED_VERIFY_BY_CHARSET[charset]
    for cp, ch in required_verify.items():
        if cp not in valid_cps:
            print(f"ERROR: Required glyph {ch} (U+{cp:04X}) missing or empty in source font", file=sys.stderr)
            return 1

    latin_cps = (
        build_latin_and_symbols(valid_cps, include_box_drawing=args.include_box_drawing)
        if args.include_latin
        else []
    )
    latin_set = set(latin_cps)

    core_cps = [cp for cp in build_core_symbols_for_charset(charset, valid_cps) if cp not in latin_set]
    core_set = set(core_cps)

    if charset == "ja":
        level1_raw, level2_raw = build_jis_x_0208_kanji_tiers(valid_cps)
        core_tag, t1_tag, t2_tag = "kana", "jis1", "jis2"
        t2_chunk_size = args.kanji_per_chunk
    elif charset == "ko":
        level1_raw, level2_raw = build_ks_x_1001_hangul_tiers(valid_cps)
        if args.ko_ks1_only:
            level2_raw = []
        core_tag, t1_tag, t2_tag = "jamo", "ks1", "han2"
        t2_chunk_size = max(args.kanji_per_chunk, 240)
    elif charset == "zh-CN":
        level1_raw, level2_raw = build_gb2312_hanzi_tiers(valid_cps)
        core_tag, t1_tag, t2_tag = "sym", "gb1", "gb2"
        t2_chunk_size = args.kanji_per_chunk
    elif charset == "zh-TW":
        level1_raw, level2_raw = build_big5_hanzi_tiers(valid_cps, max_rare=args.max_rare)
        core_tag, t1_tag, t2_tag = "bopo", "big5c", "big5r"
        t2_chunk_size = args.kanji_per_chunk
    else:
        print(f"ERROR: Unsupported charset: {charset}", file=sys.stderr)
        return 1

    level1_cps = [cp for cp in level1_raw if cp in valid_cps and cp not in latin_set and cp not in core_set]
    level1_set = set(level1_cps)
    level2_cps = [
        cp
        for cp in level2_raw
        if cp in valid_cps and cp not in latin_set and cp not in core_set and cp not in level1_set
    ]

    if charset == "ja":
        if args.strict_jis_count and (len(level1_cps) != 2965 or len(level2_cps) < 3390):
            print(
                f"ERROR: Unexpected JIS X 0208 kanji count (L1={len(level1_cps)}, L2={len(level2_cps)})",
                file=sys.stderr,
            )
            return 1
        if len(level1_cps) < 2500:
            print(f"ERROR: Too few JIS Level-1 kanji in source font (L1={len(level1_cps)})", file=sys.stderr)
            return 1
    elif charset == "ko" and len(level1_cps) < 2300:
        print(f"ERROR: Too few KS X 1001 Hangul syllables in source font (L1={len(level1_cps)})", file=sys.stderr)
        return 1
    elif charset == "zh-CN" and len(level1_cps) < 3500:
        print(f"ERROR: Too few GB2312 Level-1 Hanzi in source font (L1={len(level1_cps)})", file=sys.stderr)
        return 1
    elif charset == "zh-TW" and len(level1_cps) < 5000:
        print(f"ERROR: Too few Big5 Common Hanzi in source font (L1={len(level1_cps)})", file=sys.stderr)
        return 1

    # Build strictly disjoint chunk groups
    chunk_groups: list[tuple[str, list[int]]] = []
    if latin_cps:
        chunk_groups.append(("latin", latin_cps))
    if core_cps:
        chunk_groups.append((core_tag, core_cps))
    for i, grp in enumerate(chunk_list(level1_cps, args.kanji_per_chunk)):
        chunk_groups.append((f"{t1_tag}-{i:02d}", grp))
    for i, grp in enumerate(chunk_list(level2_cps, t2_chunk_size)):
        chunk_groups.append((f"{t2_tag}-{i:02d}", grp))

    # Assert strict disjointness
    all_assigned: set[int] = set()
    for tag, grp in chunk_groups:
        overlap = all_assigned.intersection(grp)
        if overlap:
            print(f"ERROR: Overlap detected in chunk {tag}: {overlap}", file=sys.stderr)
            return 1
        all_assigned.update(grp)

    for cp, ch in required_verify.items():
        if cp not in all_assigned:
            print(f"ERROR: Required glyph {ch} (U+{cp:04X}) not assigned to any chunk", file=sys.stderr)
            return 1

    # Clean output directory
    out_dir.mkdir(parents=True, exist_ok=True)
    for old_file in out_dir.glob("*.woff2"):
        old_file.unlink()

    manifest_chunks = []
    total_bytes = 0

    for idx, (tag, grp) in enumerate(chunk_groups):
        woff2_bytes = subset_to_woff2_bytes(
            src_path,
            grp,
            keep_ligatures=args.keep_ligatures,
            rename_family=args.rename_family,
            scale_glyphs=args.scale_glyphs,
            strip_tt_hints=not args.keep_tt_hints,
        )
        digest = hashlib.sha256(woff2_bytes).hexdigest()[:8]
        filename = f"{prefix}-{idx:02d}-{tag}-{digest}.woff2"
        (out_dir / filename).write_bytes(woff2_bytes)
        unicode_range = serialize_unicode_range(grp)
        size = len(woff2_bytes)
        total_bytes += size
        manifest_chunks.append(
            {
                "file": f"fonts/{prefix}/{filename}",
                "unicodeRange": unicode_range,
                "bytes": size,
                "glyphCount": len(grp),
            }
        )

    manifest = {
        "source": args.source_label or prefix,
        "metrics": {"unitsPerEm": upm, "ascender": asc, "descender": desc},
        "totalBytes": total_bytes,
        "totalGlyphs": len(all_assigned),
        "chunks": manifest_chunks,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    print(
        f"[build-jp-font-chunks] Generated {len(manifest_chunks)} {prefix} chunks "
        f"({len(all_assigned)} chars, L1={len(level1_cps)}, L2={len(level2_cps)}, {total_bytes / (1024 * 1024):.2f} MB) in {out_dir}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

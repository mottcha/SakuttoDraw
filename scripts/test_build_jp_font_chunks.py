import importlib.util
import pathlib
import tempfile
import unittest

from fontTools.fontBuilder import FontBuilder
from fontTools.misc.psCharStrings import T2CharString
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables._g_l_y_f import Glyph

SCRIPT_PATH = pathlib.Path(__file__).resolve().parent / "build-jp-font-chunks.py"
SPEC = importlib.util.spec_from_file_location("build_jp_font_chunks", SCRIPT_PATH)
assert SPEC and SPEC.loader
mod = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(mod)


def _create_dummy_cff_woff2(path: pathlib.Path) -> None:
    fb = FontBuilder(1000, isTTF=False)
    fb.setupGlyphOrder([".notdef", "A"])
    fb.setupCharacterMap({0x41: "A"})
    pen_nd = T2CharStringPen(500, None)
    cs_nd = pen_nd.getCharString()
    pen_a = T2CharStringPen(550, None)
    cs_a = pen_a.getCharString()
    assert isinstance(cs_nd, T2CharString)
    assert isinstance(cs_a, T2CharString)
    fb.setupCFF("TestCFF", {}, {".notdef": cs_nd, "A": cs_a}, {})
    fb.setupHorizontalMetrics({".notdef": (500, 0), "A": (550, 20)})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({"familyName": "TestCFF", "styleName": "Regular"})
    fb.setupOS2()
    fb.setupPost()
    font = fb.font
    font.flavor = "woff2"
    font.save(str(path))
    font.close()


def _triangle_glyph() -> Glyph:
    pen = TTGlyphPen(None)
    pen.moveTo((0, 0))
    pen.lineTo((100, 0))
    pen.lineTo((50, 100))
    pen.closePath()
    return pen.glyph()


class BuildJpFontChunksTests(unittest.TestCase):
    def test_serialize_unicode_range_merges_contiguous_runs(self) -> None:
        self.assertEqual(mod.serialize_unicode_range([0x41, 0x42, 0x43, 0x45]), "U+41-43,U+45")
        self.assertEqual(mod.serialize_unicode_range([]), "")

    def test_scale_mono_x_dir_rejects_cff_font_without_glyf_table(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            src_dir = root / "src"
            out_dir = root / "out"
            src_dir.mkdir()
            _create_dummy_cff_woff2(src_dir / "test.woff2")
            rc = mod.scale_mono_x_dir(
                src_dir=src_dir,
                out_dir=out_dir,
                prefix="TestCFF500",
                orig_adv=550,
                target_adv=500,
                rename_family="Test CFF",
                source_label="Test Font",
            )
            self.assertEqual(rc, 1)

    def test_extract_woff2_range_writes_manifest(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            fb = FontBuilder(1000, isTTF=True)
            fb.setupGlyphOrder([".notdef", "A", "B"])
            fb.setupCharacterMap({0x41: "A", 0x42: "B"})
            fb.setupGlyf({".notdef": Glyph(), "A": _triangle_glyph(), "B": _triangle_glyph()})
            fb.setupHorizontalMetrics({".notdef": (500, 0), "A": (500, 0), "B": (500, 0)})
            fb.setupHorizontalHeader(ascent=800, descent=-200)
            fb.setupNameTable({"familyName": "TestTTF", "styleName": "Regular"})
            fb.setupOS2()
            fb.setupPost()
            fb.setupMaxp()
            font_path = root / "sample.woff2"
            out_json = root / "manifest.json"
            fb.font.flavor = "woff2"
            fb.font.save(str(font_path))
            fb.font.close()

            rc = mod.extract_woff2_range(font_path, "fonts/Test/sample.woff2", out_json)
            self.assertEqual(rc, 0)
            payload = out_json.read_text(encoding="utf-8")
            self.assertIn("U+41-42", payload)
            self.assertIn("fonts/Test/sample.woff2", payload)

    def test_multilingual_tier_builders_are_disjoint_and_cover_core_chars(self) -> None:
        all_bmp = set(range(0x0020, 0xFFF0))
        ko_l1, ko_l2 = mod.build_ks_x_1001_hangul_tiers(all_bmp)
        self.assertEqual(len(ko_l1), 2350)
        self.assertEqual(len(ko_l2), 11172 - 2350)
        self.assertFalse(set(ko_l1).intersection(ko_l2))

        sc_l1, sc_l2 = mod.build_gb2312_hanzi_tiers(all_bmp)
        self.assertEqual(len(sc_l1), 3755)
        self.assertGreaterEqual(len(sc_l2), 3008)
        self.assertFalse(set(sc_l1).intersection(sc_l2))
        self.assertIn(ord("国"), sc_l1)

        tw_l1, tw_l2 = mod.build_big5_hanzi_tiers(all_bmp, max_rare=1600)
        self.assertEqual(len(tw_l1), 5401)
        self.assertGreaterEqual(len(tw_l2), 1600)
        self.assertFalse(set(tw_l1).intersection(tw_l2))
        self.assertIn(ord("灣"), tw_l1)
        self.assertIn(ord("裡"), tw_l1)

        tw_core = mod.build_core_symbols_for_charset("zh-TW", all_bmp)
        self.assertIn(ord("ㄅ"), tw_core)
        self.assertIn(ord("。"), tw_core)

    def test_subset_to_woff2_bytes_uniform_glyph_scaling(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            fb = FontBuilder(1000, isTTF=True)
            fb.setupGlyphOrder([".notdef", "A"])
            fb.setupCharacterMap({0x41: "A"})
            fb.setupGlyf({".notdef": Glyph(), "A": _triangle_glyph()})
            fb.setupHorizontalMetrics({".notdef": (500, 0), "A": (500, 0)})
            fb.setupHorizontalHeader(ascent=800, descent=-200)
            fb.setupNameTable({"familyName": "TestScale", "styleName": "Regular"})
            fb.setupOS2()
            fb.setupPost()
            fb.setupMaxp()
            src_ttf = root / "src.ttf"
            fb.font.save(str(src_ttf))
            fb.font.close()

            woff2_bytes = mod.subset_to_woff2_bytes(
                src_ttf,
                [0x41],
                rename_family="SakuttoScaled",
                scale_glyphs=1.20,
            )
            import io
            from fontTools.ttLib import TTFont

            out_font = TTFont(io.BytesIO(woff2_bytes))
            adv, _ = out_font["hmtx"]["A"]
            g = out_font["glyf"]["A"]
            self.assertEqual(adv, 600)
            self.assertEqual(g.xMax, 120)
            self.assertEqual(g.yMax, 120)
            self.assertEqual(out_font["name"].getDebugName(1), "SakuttoScaled")
            out_font.close()

    def test_ja_kanji_tiers_include_extra_practical_and_surrogate_kanji(self) -> None:
        all_cps = set(range(0x0020, 0xFFF0)) | {ord("𠮟"), ord("𠮷")}
        l1, l2 = mod.build_jis_x_0208_kanji_tiers(all_cps)
        self.assertEqual(len(l1), 2965)
        self.assertGreater(len(l2), 3390)
        self.assertFalse(set(l1).intersection(l2))
        for ch in ("髙", "﨑", "𠮷", "𠮟", "剝", "塡", "頰", "鷗", "麴", "嚙"):
            self.assertIn(ord(ch), l2, f"Missing JA extra kanji: {ch}")
        # Surrogate-pair codepoints serialize cleanly to CSS unicode-range
        ur = mod.serialize_unicode_range([ord("𠮟"), ord("𠮷")])
        self.assertEqual(ur, "U+20b9f,U+20bb7")

    def test_optimize_ttf_for_windows_aa_strips_hints_and_sets_gasp(self) -> None:
        from fontTools.ttLib import TTFont, newTable
        from fontTools.ttLib.tables import ttProgram

        fb = FontBuilder(1000, isTTF=True)
        fb.setupGlyphOrder([".notdef", "A"])
        fb.setupCharacterMap({0x41: "A"})
        g_a = _triangle_glyph()
        prog = ttProgram.Program()
        prog.fromBytecode(b"\x00\x01")
        g_a.program = prog
        fb.setupGlyf({".notdef": Glyph(), "A": g_a})
        fb.setupHorizontalMetrics({".notdef": (500, 0), "A": (500, 0)})
        fb.setupHorizontalHeader(ascent=800, descent=-200)
        fb.setupNameTable({"familyName": "TestAA", "styleName": "Regular"})
        fb.setupOS2()
        fb.setupPost()
        fb.setupMaxp()
        font = fb.font
        font["head"].flags = 0x001F
        fpgm = newTable("fpgm")
        fpgm.program = ttProgram.Program()
        fpgm.program.fromBytecode(b"\x00")
        font["fpgm"] = fpgm
        gasp = newTable("gasp")
        gasp.version = 0
        gasp.gaspRange = {0xFFFF: 0x0003}
        font["gasp"] = gasp

        changed = mod.optimize_ttf_for_windows_aa(font)
        self.assertTrue(changed)
        self.assertNotIn("fpgm", font)
        self.assertEqual(font["gasp"].version, 1)
        self.assertEqual(font["gasp"].gaspRange, {0xFFFF: 0x000A})
        self.assertEqual(font["head"].flags & 0x001C, 0)
        self.assertEqual(len(font["glyf"]["A"].program.getBytecode()), 0)
        font.close()

    def test_optimize_ttf_for_windows_aa_is_noop_for_cff(self) -> None:
        from fontTools.ttLib import TTFont

        with tempfile.TemporaryDirectory() as tmp:
            p = pathlib.Path(tmp) / "cff.woff2"
            _create_dummy_cff_woff2(p)
            font = TTFont(str(p))
            self.assertFalse(mod.optimize_ttf_for_windows_aa(font))
            font.close()

    def test_optimize_aa_dir_rewrites_woff2_and_manifest(self) -> None:
        import json
        from fontTools.ttLib import TTFont, newTable

        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            fb = FontBuilder(1000, isTTF=True)
            fb.setupGlyphOrder([".notdef", "A"])
            fb.setupCharacterMap({0x41: "A"})
            fb.setupGlyf({".notdef": Glyph(), "A": _triangle_glyph()})
            fb.setupHorizontalMetrics({".notdef": (500, 0), "A": (500, 0)})
            fb.setupHorizontalHeader(ascent=800, descent=-200)
            fb.setupNameTable({"familyName": "TestDirAA", "styleName": "Regular"})
            fb.setupOS2()
            fb.setupPost()
            fb.setupMaxp()
            fb.font["head"].flags = 0x001F
            gasp = newTable("gasp")
            gasp.version = 0
            gasp.gaspRange = {0xFFFF: 0x0003}
            fb.font["gasp"] = gasp
            fb.font.flavor = "woff2"
            old_file = root / "Sample-00-latin-deadbeef.woff2"
            fb.font.save(str(old_file))
            fb.font.close()

            manifest_path = root / "manifest.json"
            manifest_path.write_text(
                json.dumps(
                    {
                        "source": "Sample",
                        "totalBytes": old_file.stat().st_size,
                        "chunks": [
                            {
                                "file": "fonts/Sample/Sample-00-latin-deadbeef.woff2",
                                "unicodeRange": "U+41",
                                "bytes": old_file.stat().st_size,
                                "glyphCount": 1,
                            }
                        ],
                    }
                ),
                encoding="utf-8",
            )

            rc = mod.optimize_aa_dir(root)
            self.assertEqual(rc, 0)
            updated = json.loads(manifest_path.read_text(encoding="utf-8"))
            new_rel = updated["chunks"][0]["file"]
            self.assertNotEqual(new_rel, "fonts/Sample/Sample-00-latin-deadbeef.woff2")
            new_file = root / pathlib.Path(new_rel).name
            self.assertTrue(new_file.is_file())
            self.assertFalse(old_file.exists())
            probe = TTFont(str(new_file))
            self.assertEqual(probe["gasp"].version, 1)
            self.assertEqual(probe["gasp"].gaspRange, {0xFFFF: 0x000A})
            self.assertEqual(probe["head"].flags & 0x001C, 0)
            probe.close()

            # Re-running optimize_aa_dir is deterministic/idempotent (recalcTimestamp=False)
            rc2 = mod.optimize_aa_dir(root)
            self.assertEqual(rc2, 0)
            updated2 = json.loads(manifest_path.read_text(encoding="utf-8"))
            self.assertEqual(updated2["chunks"][0]["file"], new_rel)


if __name__ == "__main__":
    unittest.main()

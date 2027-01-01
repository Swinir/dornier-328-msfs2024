"""Packing a livery: the folder that the simulator looks for, with the paint's colour and nothing else."""
import pathlib
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
from model import modular, pack_livery  # noqa: E402


class PackLiveryTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.top = pathlib.Path(folder.name)
        self.pictures, self.aircraft = self.top / "drawn", self.top / "aircraft"
        for paint in pack_livery.PAINTS:
            for kind in ("ALBD", "COMP", "NORM"):
                for end in ("", ".xml"):
                    self.put(self.pictures / ("DO328_%s_%s.PNG%s" % (paint, kind, end)), paint)
        for name in pack_livery.THUMBNAILS:
            self.put(self.aircraft / modular.PRESET / "thumbnail" / name, "the aircraft's")

    def put(self, path, text):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def pack(self, name="house", title="House colours"):
        return pack_livery.pack(self.pictures, name, title, self.aircraft)

    def test_the_folder(self):
        home = self.pack()
        self.assertEqual(home, self.aircraft / "liveries/swinir/house")
        found = {path.relative_to(home).as_posix() for path in home.rglob("*") if path.is_file()}
        self.assertEqual(found, {
            "livery.cfg", "texture/texture.cfg",
            "texture/DO328_PAINT_BODY_ALBD.PNG", "texture/DO328_PAINT_BODY_ALBD.PNG.xml",
            "texture/DO328_PAINT_WINGS_ALBD.PNG", "texture/DO328_PAINT_WINGS_ALBD.PNG.xml",
            *("thumbnail/" + name for name in pack_livery.THUMBNAILS)})

    def test_the_plain_white_is_still_offered_beside_it(self):
        """The simulator lists liveries only: once one is there, the unpainted aircraft needs its own."""
        white = self.pack().parent / "white"
        found = {path.relative_to(white).as_posix() for path in white.rglob("*") if path.is_file()}
        self.assertEqual(found, {"livery.cfg", "texture/texture.cfg",
                                 *("thumbnail/" + name for name in pack_livery.THUMBNAILS)})
        self.assertEqual(cfg.read(white / "livery.cfg").get("GENERAL", "name").strip('"'), "White")
        self.assertIn("fallback.1 = " + pack_livery.FALLBACK, (white / "texture/texture.cfg").read_text())

    def test_the_configs(self):
        home = self.pack()
        config = cfg.read(home / "livery.cfg")
        self.assertEqual(config.get("GENERAL", "name").strip('"'), "House colours")
        self.assertEqual(config.get("VERSION", "major"), "1")
        self.assertEqual(config.get("SPECIALIZATION", "dressing_codes").strip('"'), "")

    def test_what_it_does_not_have_comes_from_the_aircraft(self):
        home = self.pack()
        away = pack_livery.FALLBACK.replace("\\", "/")
        self.assertIn("fallback.1 = " + pack_livery.FALLBACK, (home / "texture/texture.cfg").read_text())
        self.assertEqual((home / "texture" / away).resolve(), (self.aircraft / "common/texture").resolve())

    def test_its_own_thumbnail_wins_and_an_old_livery_goes(self):
        self.put(self.pack() / "texture/old.png", "old")
        self.put(self.pictures / "thumbnail.png", "its own")
        home = self.pack()
        self.assertFalse((home / "texture/old.png").exists())
        self.assertEqual((home / "thumbnail/thumbnail.png").read_text(), "its own")
        self.assertEqual((home / "thumbnail/thumbnail_side.png").read_text(), "the aircraft's")

    def test_what_it_refuses(self):
        for name, title in (("Air France", "x"), ("../out", "x"), ("house", 'a "b"'), ("house", " ")):
            with self.assertRaises(ValueError):
                self.pack(name, title)
        (self.pictures / "DO328_PAINT_WINGS_ALBD.PNG").unlink()
        with self.assertRaisesRegex(ValueError, "PAINT_WINGS"):
            self.pack()


if __name__ == "__main__":
    unittest.main()

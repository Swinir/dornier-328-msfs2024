"""The paint kit's ZIP: the sheets, the terms, a guide and a livery project that a painter fills in."""
import pathlib
import re
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
from model import pack_paintkit  # noqa: E402

LIVERY = "livery-project/PackageSources/SimObjects/Airplanes/Do328-110/liveries/yourname/mylivery/"
THUMBNAILS = ("thumbnail.png", "thumbnail_button.png", "thumbnail_side.png")


class PaintKitTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.top = pathlib.Path(folder.name)
        self.drawn, self.textures, self.aircraft = (self.top / name for name in ("drawn", "textures", "aircraft"))
        for sheet in pack_paintkit.PAINTS:
            self.put(self.drawn / ("DO328_%s.psd" % sheet))
            self.put(self.drawn / "layers" / ("DO328_%s_names.png" % sheet))
            self.put(self.textures / ("DO328_%s_ALBD.PNG.xml" % sheet))
            self.put(self.textures / ("DO328_%s_ALBD.PNG" % sheet))
        for name in THUMBNAILS:
            self.put(self.aircraft / "presets/swinir/passenger/thumbnail" / name)

    def put(self, path):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("stand-in for " + path.name)

    def pack(self):
        return pack_paintkit.pack(self.drawn, self.textures, self.aircraft, self.top / "out")

    def test_the_guide_cuts_the_body_where_the_drawing_does(self):
        drawn = (ROOT / "tools" / "blender" / "paint.py").read_text(encoding="utf-8")
        half = re.search(r"^HALF = ([0-9.]+)", drawn, re.MULTILINE).group(1)
        self.assertIn("%s m behind the nose" % half, pack_paintkit.GUIDE)

    def test_what_is_in_it(self):
        path = self.pack()
        version = ET.parse(ROOT / "project/PackageDefinitions/swinir-aircraft-do328.xml").getroot().get("Version")
        self.assertEqual(path.name, "Do328-paintkit-%s.zip" % version)
        with zipfile.ZipFile(path) as kit:
            names = set(kit.namelist())
            guide = kit.read("READ-ME.txt").decode()
            terms = kit.read("LICENSE.txt").decode()
        sheets = ("PAINT_BODY", "PAINT_WINGS")
        self.assertEqual(names, {
            "READ-ME.txt", "LICENSE.txt", "livery-project/MyLivery.xml",
            "livery-project/PackageDefinitions/yourname-livery-do328-mylivery.xml",
            LIVERY + "livery.cfg", LIVERY + "texture/texture.cfg",
            *(LIVERY + "texture/DO328_%s_ALBD.PNG.xml" % sheet for sheet in sheets),
            *(LIVERY + "thumbnail/" + name for name in THUMBNAILS),
            *("sheets/DO328_%s.psd" % sheet for sheet in sheets),
            *("sheets/layers/DO328_%s_names.png" % sheet for sheet in sheets)})
        for wanted in (version, "DO328_PAINT_BODY_ALBD.PNG", "DO328_PAINT_WINGS_ALBD.PNG", "upside down"):
            self.assertIn(wanted, guide)
        self.assertEqual(terms, (ROOT / "LICENSE").read_text("utf-8"))

    def test_the_project_points_at_its_livery(self):
        with zipfile.ZipFile(self.pack()) as kit:
            project = ET.fromstring(kit.read("livery-project/MyLivery.xml"))
            package = ET.fromstring(kit.read("livery-project/PackageDefinitions/yourname-livery-do328-mylivery.xml"))
            livery = kit.read(LIVERY + "livery.cfg").decode()
            fallback = kit.read(LIVERY + "texture/texture.cfg").decode()
        self.assertEqual(project.find("Packages/Package").text,
                         "PackageDefinitions\\yourname-livery-do328-mylivery.xml")
        group = package.find("AssetGroups/AssetGroup")
        self.assertEqual(group.find("AssetDir").text, "PackageSources\\SimObjects\\Airplanes\\Do328-110\\")
        self.assertEqual(group.find("OutputDir").text, "SimObjects\\Airplanes\\Do328-110\\")
        read = self.top / "livery.cfg"
        read.write_text(livery)
        self.assertEqual(cfg.read(read).get("GENERAL", "name"), "My livery")
        self.assertIn("fallback.1 = ..\\..\\..\\..\\common\\texture", fallback)

    def test_a_missing_sheet_is_refused(self):
        (self.drawn / "DO328_PAINT_WINGS.psd").unlink()
        with self.assertRaises(ValueError):
            self.pack()


if __name__ == "__main__":
    unittest.main()

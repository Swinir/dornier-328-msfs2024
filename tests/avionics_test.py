"""The screens (avionics/): the pages kept in project/ are those of today's sources, and every screen of the 3D model has
one. What the pages do is tested with Node: avionics/test/."""
import hashlib
import json
import pathlib
import re
import sys
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
from blender.export import textures  # noqa: E402
from blender.materials import SCREENS  # noqa: E402
from model import panel_cfg  # noqa: E402

HOME = ROOT / "avionics"
PAGES = ROOT / "project/PackageSources/Copys/Do328-Instruments"
UNUSED = {"GUIDANCE", "OUTBOARD"}      # materials without a glass in the model


def sources():
    """The same sum as sources() in avionics/tools/shared.mjs."""
    names = [path.relative_to(HOME).as_posix() for path in (HOME / "src").rglob("*") if path.is_file()]
    done = hashlib.sha256()
    for name in sorted(names + ["package.json", "screens.json", "tools/build.mjs", "tools/framework.mjs",
                                "tools/framework_licence.txt"]):
        text = (HOME / name).read_bytes().replace(b"\r\n", b"\n")
        done.update(name.encode() + b"\n" + text)
    return done.hexdigest()


class Avionics(unittest.TestCase):
    def test_the_pages_are_built_from_the_sources(self):
        self.assertEqual((PAGES / "sources.txt").read_text().strip(), sources(),
                         "run npm run build in avionics/ and commit project/PackageSources/Copys/")

    def test_every_screen_of_the_model_has_its_page(self):
        rows = panel_cfg.screens()
        self.assertEqual(sorted(row["material"] for row in rows),
                         sorted("SCREEN_" + name for name in SCREENS if name not in UNUSED))
        wanted = {row["display"] + end for row in rows for end in (".html", ".js")} | {"screen.css", "sources.txt"}
        self.assertEqual({path.name for path in PAGES.iterdir()}, wanted)

    def test_a_page_names_its_script_and_its_template(self):
        for path in PAGES.glob("*.html"):
            page, script = path.read_text(), path.with_suffix(".js").read_text()
            self.assertIn('id="DO328_%s"' % path.stem.upper(), page)
            self.assertIn('import-script="/Pages/VCockpit/Instruments/%s/%s.js"' % (panel_cfg.FOLDER, path.stem), page)
            self.assertIn('register("%s"' % path.stem, script)

    def test_the_package_copies_them_to_where_panel_cfg_looks(self):
        root = ET.parse(ROOT / "project/PackageDefinitions/swinir-aircraft-do328.xml").getroot()
        group = root.find(".//AssetGroup[@Name='Do328-Instruments']")
        self.assertEqual([group.findtext(tag) for tag in ("Type", "AssetDir", "OutputDir")],
                         ["Copy", "PackageSources\\Copys\\Do328-Instruments\\",
                          "html_ui\\Pages\\VCockpit\\Instruments\\%s\\" % panel_cfg.FOLDER])

    def test_the_simulator_writes_the_registration_on_a_material_of_the_body(self):
        config = cfg.parse(panel_cfg.registration("written by a tool"))
        painting = {name: config.get("VPainting01", name) for name in ("size_mm", "texture", "location", "painting00")}
        self.assertEqual(textures.pictures(painting["texture"]), {"ALBD": "DO328_DECAL_REGISTRATION_ALBD.PNG"})
        self.assertEqual(painting["location"], "exterior")
        page, *place = painting["painting00"].split(", ")
        self.assertTrue(page.startswith("Registration/Registration.html?font_color="))
        self.assertEqual(place, ["0", "0", *painting["size_mm"].split(", ")])

    def test_panel_cfg(self):
        text = panel_cfg.text([{"material": "SCREEN_A", "display": "a", "side": 2, "size": [10, 20], "sharp": 1.5},
                               {"material": "SCREEN_B", "display": "b", "side": 1, "size": [4, 4], "sharp": 1}], "me")
        self.assertEqual(re.findall(r"\[(\w+)]", text), ["VCockpit01", "VCockpit02"])
        self.assertIn("size_mm = 10, 20\npixel_size = 15, 30\ntexture = SCREEN_A\n", text)
        self.assertIn("htmlgauge00 = Do328/a.html?Index=2, 0, 0, 10, 20\n", text)

    def test_no_dependency_reaches_the_simulator(self):
        """Everything a page needs is in its script. The one with parts of Microsoft's framework says so and has its
        licence with it; no other page has any."""
        package = json.loads((HOME / "package.json").read_text())
        self.assertNotIn("dependencies", package)
        for name, version in package["devDependencies"].items():
            self.assertRegex(version, r"^\d+\.\d+\.\d+$", name + ": the version is not one exact version")
        licence = (HOME / "tools/framework_licence.txt").read_text().split()
        for path in PAGES.glob("*.js"):
            head = [line[2:] for line in path.read_text().splitlines() if line.startswith("//")]
            words = " ".join(head).split()
            holds = any(words[i:i + len(licence)] == licence for i in range(len(words)))
            self.assertEqual((path.stem, holds, "FacilityLoader" in path.read_text()),
                             (path.stem, path.stem == "fms", path.stem == "fms"))


if __name__ == "__main__":
    unittest.main()

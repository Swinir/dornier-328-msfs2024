"""The tablet's app (tablet/): what is kept in project/ is made from today's sources, under the names that the tablet
wants, and for our aircraft. What the app does is tested with Node: tablet/test/."""
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import unittest
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = ROOT / "tablet"
APPS = "html_ui\\efb_ui\\efb_apps\\"


def sources():
    """The same sum as sources() in tablet/tools/shared.mjs."""
    names = [path.relative_to(HOME).as_posix() for path in (HOME / "src").rglob("*") if path.is_file()]
    done = hashlib.sha256()
    for name in sorted(names + ["../avionics/src/kit/torque.ts", "package.json", "tools/build.mjs"]):
        done.update(name.encode() + b"\n" + (HOME / name).read_bytes().replace(b"\r\n", b"\n"))
    return done.hexdigest()


class Tablet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (HOME / "src/app.ts").read_text(encoding="utf-8")
        cls.name = re.search(r'NAME = "(\w+)"', cls.source).group(1)
        cls.app = ROOT / "project/PackageSources/Copys" / cls.name

    def test_the_app_is_built_from_the_sources(self):
        self.assertEqual((self.app / "sources.txt").read_text().strip(), sources(),
                         "run npm run build in tablet/ and commit project/PackageSources/Copys/")

    def test_folder_script_and_style_have_the_apps_name(self):
        self.assertEqual({path.name for path in self.app.iterdir()},
                         {self.name + ".js", self.name + ".css", "icon.svg", "sources.txt"})

    def test_the_package_copies_it_to_where_the_tablet_looks(self):
        root = ET.parse(ROOT / "project/PackageDefinitions/swinir-aircraft-do328.xml").getroot()
        group = root.find(".//AssetGroup[@Name='Do328-Tablet']")
        self.assertEqual([group.findtext(tag) for tag in ("Type", "AssetDir", "OutputDir")],
                         ["Copy", "PackageSources\\Copys\\%s\\" % self.name, APPS + self.name + "\\"])

    def test_it_is_for_our_aircraft(self):
        aircraft = (ROOT / "tools/package/common/config/aircraft.cfg").read_text(encoding="utf-8")
        model = re.search(r'atc_model = "([^"]+)"', aircraft).group(1)
        self.assertIn('MODELS = ["%s"]' % model, self.source)

    def test_the_list_of_breakers_is_current(self):
        done = subprocess.run([sys.executable, ROOT / "tools/make_tablet_breakers.py", "--check"],
                              capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)

    def test_the_figures_of_the_load_sheet_are_current(self):
        done = subprocess.run([sys.executable, ROOT / "tools/make_tablet_loading.py", "--check"],
                              capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)

    def test_no_dependency_reaches_the_simulator(self):
        self.assertNotIn("dependencies", json.loads((HOME / "package.json").read_text()))


if __name__ == "__main__":
    unittest.main()

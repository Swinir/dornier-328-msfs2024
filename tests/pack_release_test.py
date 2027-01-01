"""The zip of a release: only a package that is whole and of the right version is packed, and it stays as it was."""
import json
import pathlib
import sys
import tempfile
import unittest
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import pack_release  # noqa: E402


class PackTest(unittest.TestCase):
    def setUp(self):
        held = tempfile.TemporaryDirectory()
        self.addCleanup(held.cleanup)
        self.home = pathlib.Path(held.name)
        self.package = self.home / "built"
        (self.package / "SimObjects").mkdir(parents=True)
        (self.package / "SimObjects" / "Systems.cfg").write_bytes(b"12345")
        (self.package / "manifest.json").write_text('{"package_version": "1.2.3"}', encoding="utf-8")
        (self.package / pack_release.TERRAIN).parent.mkdir(parents=True)
        (self.package / pack_release.TERRAIN).write_bytes(b"{}")
        self.list([("simobjects/systems.cfg", 5), (pack_release.TERRAIN.lower(), 2)])

    def list(self, files):
        content = [{"path": path, "size": size, "date": 0} for path, size in files]
        (self.package / "layout.json").write_text(json.dumps({"content": content}), encoding="utf-8")

    def test_a_whole_package_is_packed_below_its_own_folder(self):
        self.assertEqual(pack_release.problems(self.package, "1.2.3"), [])
        path = pack_release.pack(self.package, self.home / "out", "1.2.3")
        self.assertEqual(path.name, "swinir-aircraft-do328-1.2.3.zip")
        with zipfile.ZipFile(path) as made:
            names = sorted(made.namelist())
            self.assertEqual(made.read("swinir-aircraft-do328-LICENSE.txt"), (ROOT / "LICENSE").read_bytes())
        # the terms lie beside the package's folder: the sim refuses a file in it that layout.json does not list
        self.assertEqual(names, ["swinir-aircraft-do328-LICENSE-GPL-3.0.txt", "swinir-aircraft-do328-LICENSE.txt"] + [
            "swinir-aircraft-do328/" + name
            for name in ("SimObjects/Systems.cfg", pack_release.TERRAIN, "layout.json", "manifest.json")])

    def test_a_changed_a_missing_and_a_strange_file_are_told(self):
        self.list([("simobjects/systems.cfg", 6), ("simobjects/gone.cfg", 1), (pack_release.TERRAIN.lower(), 2)])
        (self.package / "note.txt").write_text("x", encoding="utf-8")
        self.assertEqual(len(pack_release.problems(self.package, "1.2.3")), 3)

    def test_an_older_build_and_no_build_are_told(self):
        self.assertIn("1.2.3", pack_release.problems(self.package, "1.2.4")[0])
        self.assertEqual(len(pack_release.problems(self.home, "1.2.3")), 2)

    def test_a_package_without_the_radars_terrain_is_told(self):
        (self.package / pack_release.TERRAIN).unlink()
        self.list([("simobjects/systems.cfg", 5)])
        self.assertEqual([line for line in pack_release.problems(self.package, "1.2.3") if "terrain" in line],
                         pack_release.problems(self.package, "1.2.3"))
        self.assertEqual(len(pack_release.problems(self.package, "1.2.3")), 1)

    def test_the_version_has_three_numbers_and_the_systems_have_the_same(self):
        version = pack_release.version()
        self.assertRegex(version, r"^\d+\.\d+\.\d+$")
        cargo = (ROOT / "systems" / "Cargo.toml").read_text(encoding="utf-8")
        self.assertIn('version = "%s"' % version, cargo)


if __name__ == "__main__":
    unittest.main()

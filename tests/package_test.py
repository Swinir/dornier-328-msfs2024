"""The aircraft project in project/ passes every check of tools/checks.py.

The checks read the files. They do not build the package or start the simulator."""
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import checks  # noqa: E402


class Package(unittest.TestCase):
    def test_the_checks_look_at_the_project_folder_of_this_repository(self):
        self.assertEqual(checks.PROJECT, ROOT / "project")

    @unittest.skipUnless((checks.PROJECT / "Do328.xml").is_file(),
                         "the project holds the model only: issue #4 adds the aircraft project")
    def test_the_project_has_no_problems(self):
        found = checks.run()
        self.assertEqual(found, [], "\n" + "\n".join(found))

    def test_the_generated_files_are_current(self):
        found = checks.generated_current()
        self.assertEqual(found, [], "\n" + "\n".join(found))


if __name__ == "__main__":
    unittest.main()

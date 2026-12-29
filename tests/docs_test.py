"""docs/ARCHITECTURE.md names files and folders in the first cell of its table rows. Each one exists, so the page
cannot drift from the repository without a test saying so."""
import glob
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARCHITECTURE = ROOT / "docs" / "ARCHITECTURE.md"


def named_paths(text):
    """The paths in backticks in the first cell of each table row that look like files or folders."""
    found = []
    for line in text.splitlines():
        if not line.startswith("|"):
            continue
        first = re.split(r"(?<!\\)\|", line)[1]
        found += [name for name in re.findall(r"`([^`]+)`", first) if "/" in name or "." in name]
    return found


class Paths(unittest.TestCase):
    def test_every_named_path_exists(self):
        missing = [name for name in named_paths(ARCHITECTURE.read_text(encoding="utf-8"))
                   if not glob.glob(str(ROOT / name))]
        self.assertEqual(missing, [], "docs/ARCHITECTURE.md names paths that are not in the repository")

    def test_it_finds_paths(self):
        self.assertEqual(named_paths("| `tests/ci.sh` | Runs `x.py`. |\n| `python` | A suite. |"), ["tests/ci.sh"])


if __name__ == "__main__":
    unittest.main()

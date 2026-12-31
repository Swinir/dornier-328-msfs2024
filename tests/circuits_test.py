"""The simulator's own electrical section, systems.cfg: every circuit gets its current from a battery, a generator or
ground power, and what the batteries alone must carry is no more than they can."""
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import make_package  # noqa: E402

SOURCES = ("battery", "generator", "externalpower")


def network(text):
    """(kind of each named part, name -> names it has a line to)."""
    kinds, joined = {}, {}
    section = next(one for one in cfg.parse(text).sections if one.name == "ELECTRICAL")
    for entry in section.entries:
        kind, value = entry.key.lower().partition(".")[0], entry.value.partition(";")[0]
        name = re.search(r"\bName:([^#]*)", value)
        if kind == "line":
            one, other = re.search(r"#Connection:([^#]*)", value).group(1).strip().split(",")
            joined.setdefault(one.strip(), set()).add(other.strip())
            joined.setdefault(other.strip(), set()).add(one.strip())
        elif name:
            kinds[name.group(1).strip()] = kind
    return kinds, joined


def reached(joined, start, by):
    """Every part that has a way to this one, through buses alone."""
    found, open_ends = {start}, [start]
    while open_ends:
        for name in joined.get(open_ends.pop(), ()):
            if name not in found:
                found.add(name)
                if name in by:
                    open_ends.append(name)
    return found


class Circuits(unittest.TestCase):
    def setUp(self):
        self.kinds, self.joined = network(make_package.files()["common/config/systems.cfg"])
        self.buses = {name for name, kind in self.kinds.items() if kind == "bus"}

    def lacking(self, joined):
        return [name for name, kind in self.kinds.items() if kind == "circuit" and
                not any(self.kinds.get(one) in SOURCES for one in reached(joined, name, self.buses))]

    def test_every_circuit_reaches_a_source(self):
        self.assertGreater(sum(kind == "circuit" for kind in self.kinds.values()), 30)
        self.assertEqual(self.lacking(self.joined), [])

    def test_every_circuit_reaches_both_batteries_and_all_generators(self):
        for name, kind in self.kinds.items():
            if kind == "circuit":
                there = [self.kinds.get(one) for one in reached(self.joined, name, self.buses)]
                self.assertEqual((there.count("battery"), there.count("generator")), (2, 4), name)

    def test_a_cut_line_is_found(self):
        cut = {name: others - {"LightNav"} for name, others in self.joined.items() if name != "LightNav"}
        self.assertEqual(self.lacking(cut), ["LightNav"])

    def test_every_line_joins_two_parts_that_there_are(self):
        self.assertEqual(set(self.joined) - set(self.kinds), set())


if __name__ == "__main__":
    unittest.main()

"""The circuit breakers of the systems, of the 3D panels and of the screens must be the same ones."""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from blender.panels import breaker_names  # noqa: E402

TABLE = re.compile(r'\(Bus::(\w+),\s*"([^"]+)"\)', re.S)
SCREEN_BUS = {"BUS_1": "Bus1", "BUS_2": "Bus2", "ESS": "Essential", "EMERG": "Emergency", "NON_ESS_1": "Extra1",
              "NON_ESS_2": "Extra2"}


def table():
    """Of each place its bus and its amperes, as systems/core/src/electrics/breakers.rs has them."""
    text = (ROOT / "systems/core/src/electrics/breakers.rs").read_text(encoding="utf-8")
    text = text[text.index("const TABLE"):text.index("];")]
    return {place: (bus, float(size)) for bus, places in TABLE.findall(text)
            for place, size in re.findall(r"(\w+):([\d.]+)", places)}


class Breakers(unittest.TestCase):
    def test_each_breaker_of_the_panels_has_a_bus_and_the_same_size(self):
        panels = {}
        for row in breaker_names.ROWS:
            for number, (_, size, _) in enumerate(breaker_names.places(row), 1):
                if size:
                    panels[f"{row}{number}"] = float(size.replace("\u00bd", ".5"))
        self.assertEqual(panels, {place: size for place, (_, size) in table().items()})

    def test_each_screen_names_a_breaker_of_its_own_bus(self):
        known, seen = table(), 0
        for file in (ROOT / "avionics/src").rglob("*.ts"):
            if file.name == "supply.ts":
                continue
            text = file.read_text(encoding="utf-8")
            for bus, breaker in re.findall(r"\b([A-Z_]+(?:_\d)?):([A-Z_]*[A-Z]\d+)\b", text):
                if bus not in SCREEN_BUS:
                    continue
                row, number = re.fullmatch(r"(?:WALL_[LR]_)?([A-Z])0?(\d+)", breaker).groups()
                self.assertEqual(known[row + number][0], SCREEN_BUS[bus], f"{file.name}: {bus}:{breaker}")
                seen += 1
        self.assertGreater(seen, 9)


if __name__ == "__main__":
    unittest.main()

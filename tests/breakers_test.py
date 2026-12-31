"""The circuit breakers of the systems, of the 3D panels and of the screens must be the same ones."""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import make_tablet_breakers  # noqa: E402
from blender.panels import breaker_names  # noqa: E402

SCREEN_BUS = {"BUS_1", "BUS_2", "ESS", "EMERG", "NON_ESS_1", "NON_ESS_2", "INV_BUS_1", "INV_BUS_2"}


def table():
    """Of each place its bus and its amperes, as systems/core/src/electrics/breakers.rs has them."""
    text = (ROOT / "systems/core/src/electrics/breakers.rs").read_text(encoding="utf-8")
    return {place: (bus, float(size)) for bus, places in make_tablet_breakers.table(text)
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
            for bus, breaker in re.findall(r"\b([A-Z_]+(?:_\d)?(?:_LOW)?):([A-Z_]*[A-Z]\d+)\b", text):
                bus = bus.removesuffix("_LOW")                  # the 26 V of an inverter
                if bus not in SCREEN_BUS:
                    continue
                row, number = re.fullmatch(r"(?:WALL_[LR]_|REAR_)?([A-Z])0?(\d+)", breaker).groups()
                self.assertEqual(known[row + number][0], bus, f"{file.name}: {bus}:{breaker}")
                seen += 1
        self.assertGreater(seen, 15)


if __name__ == "__main__":
    unittest.main()

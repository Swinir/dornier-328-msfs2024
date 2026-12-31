"""Fuel at take-off power is power times consumption: what engines.cfg gives the sim against the data sheet."""
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402

ENGINES = ROOT / "project/PackageSources/SimObjects/Airplanes/Do328-110/common/config/engines.cfg"


class TakeOffFuel(unittest.TestCase):
    def test_full_fuel_flow_is_power_times_consumption(self):
        engines = cfg.read(ENGINES)
        flow = float(engines.number("TURBINEENGINEDATA", "high_fuel_flow"))  # lb/h each
        kilograms = datasheet.get("engine.sfc_takeoff") * datasheet.get("engine.takeoff_power")
        self.assertAlmostEqual(flow / (kilograms / 0.45359237), 1.0, delta=0.02)


if __name__ == "__main__":
    unittest.main()

"""The probe of issue 16, task 1: the limits in systems.cfg are those that it reckons with."""
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402


class Probe(unittest.TestCase):
    def test_the_limits_are_the_same(self):
        common = ROOT / "project/PackageSources/SimObjects/Airplanes/Do328-110/common"
        autopilot = cfg.read(common / "config/systems.cfg")
        limits = (ROOT / "systems/core/src/guidance/limits.rs").read_text(encoding="utf-8")
        for key, name in (("max_pitch", "PITCH"), ("max_bank", "BANK")):
            limit = re.search(r"pub const %s: f64 = ([\d.]+);" % name, limits).group(1)
            self.assertEqual(float(autopilot.get("AUTOPILOT", key)), float(limit))


if __name__ == "__main__":
    unittest.main()

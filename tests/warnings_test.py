"""The crew warnings (systems/core/src/warnings/): their numbers are those of the data sheet, and the lamps that they
light are in the cockpit. What they do is tested with Rust."""
import ast
import json
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import datasheet  # noqa: E402

CORE, LINK = ROOT / "systems/core/src/warnings", ROOT / "systems/sim/src/warnings"


def read(path):
    return path.read_text(encoding="utf-8")


def number(text, name):
    return float(re.search(r"const %s: f64 = ([\d._]+);" % name, text)[1].replace("_", ""))


class Warnings(unittest.TestCase):
    def test_the_limits_are_those_of_the_data_sheet(self):
        core, gear = read(CORE.with_suffix(".rs")), read(CORE / "gear.rs")
        self.assertEqual([number(core, "VMO"), number(core, "MMO")],
                         [datasheet.get("limits.vmo", "kt"), datasheet.get("limits.mmo")])
        slow = re.search(r"const SLOW: \[f64; 2\] = \[([\d.]+), ([\d.]+)\];", core)
        self.assertEqual([float(one) for one in slow.groups()],
                         [datasheet.get("limits.vmo_fuel", "kt"), datasheet.get("limits.mmo_fuel")])
        self.assertEqual([number(gear, "HEAVIEST"), number(gear, "ICE")],
                         [datasheet.get("weights.max_takeoff", "kg"),
                          datasheet.get("systems.stall_warning_shift_horn_heat", "kt")])
        stall = re.search(r"const STALL: \[f64; 2\] = \[([\d.]+), ([\d.]+)\];", gear)
        self.assertEqual([float(one) for one in stall.groups()],
                         [datasheet.get("performance.stall_speed_%s_mtow" % name, "kt")
                          for name in ("clean", "flaps_32")])
        self.assertAlmostEqual(number(read(LINK / "reads.rs"), "OIL"),
                               datasheet.get("engine.oil_pressure_min_ground_idle", "psi"), delta=0.1)

    def test_the_elevator_s_trim_is_that_of_the_screens(self):
        shown = read(ROOT / "avionics/src/kit/trim.ts")
        down, up = re.search(r"TAB = \{ down: (\d+), up: (\d+) \}", shown).groups()
        self.assertIn("const TAB: Pair<f64> = [%s.0, %s.0];" % (up, down), read(LINK / "reads.rs"))
        self.assertIn("const TRIM: [f64; 2] = [4.5, 10.5];", read(CORE / "configuration.rs"))
        band = re.search(r"PITCH = (.*)", read(ROOT / "avionics/src/eicas/flight.ts"))[1]
        self.assertRegex(band, r"4\.5.*10\.5")

    def test_the_traffic_warning_and_the_screens_have_the_same_numbers(self):
        link, kit = read(LINK.parent / "traffic.rs"), read(ROOT / "avionics/src/kit/traffic.ts")
        key = re.search(r'test\("TCAS", (\d+), ground\)', read(ROOT / "avionics/src/mfd/menu.ts"))[1]
        self.assertEqual(number(link, "KEY"), float(key))
        core = read(CORE.parent / "traffic.rs")
        self.assertEqual(re.search(r"MOST: usize = (\d+)", core)[1], re.search(r"MOST = (\d+)", kit)[1])
        states = re.search(r"pub enum State \{(.*?)\n\}", core, re.S)[1]
        self.assertEqual(re.findall(r"^    (\w+),", states, re.M), ["Off", "TrafficOnly", "Full", "Test", "Fail"])
        self.assertIn("TESTS = 3, FAILS = 4", kit)

    def test_the_ground_proximity_warning_and_the_screens_have_the_same_numbers(self):
        link = read(LINK / "ground.rs")
        key = re.search(r'test\("GPWS", (\d+), ground\)', read(ROOT / "avionics/src/mfd/menu.ts"))[1]
        self.assertEqual(number(link, "KEY"), float(key))
        told = read(ROOT / "avionics/src/pfd/sources.ts") + read(ROOT / "avionics/src/eicas/sources.ts")
        lamps = read(ROOT / "data/model-behaviours.json")
        for name in ("GPWS_WARNING", "GPWS_BELOW_GLIDE", "GPWS_FAIL", "GPWS_FLAPS_OVERRIDE"):
            self.assertIn('"%s"' % name, link)
            self.assertIn(name, told + lamps)

    def test_each_red_word_is_a_lamp_of_the_panel(self):
        panel = read(ROOT / "tools/blender/panels/main_panel.py")
        table = ast.literal_eval(re.search(r"^WARNINGS = (\(.*?\)\))$", panel, re.M | re.S)[1])
        lamps = set()
        for cell, _, upper, lower in table:
            for name, word in ((cell, upper), (cell + "_LOWER", lower)):
                if word:
                    lamps.add("WARN_%s_%s" % (name, re.sub("[^A-Z0-9]+", "_", word)))
        written = set(re.findall(r'"(WARN_\w+)"', read(LINK / "results.rs") + read(LINK / "reads.rs")))
        self.assertEqual(len(written), 14)
        self.assertEqual(written - lamps, set())

    def test_the_master_buttons_and_the_screens_tell_the_warnings(self):
        cockpit = json.loads(read(ROOT / "data/cockpit-controls.json"))["sim"]
        for side in "LR":
            self.assertIn("1 (>L:DO328_MASTER_PRESSED)", cockpit["MASTER_WARNING_" + side]["set"])
        self.assertIn('own("MASTER_PRESSED")', read(LINK / "reads.rs"))
        self.assertIn('own("NEW_CAUTION")', read(LINK / "reads.rs"))
        self.assertIn('"L:DO328_NEW_CAUTION"', read(ROOT / "avionics/src/eicas/eicas.ts"))

    def test_the_lamps_read_what_is_written(self):
        """A lamp with a code of its own must ask for one of the variables; the others read theirs by themselves."""
        codes = json.loads(read(ROOT / "data/model-behaviours.json"))["lights"]["codes"]
        written = set(re.findall(r'"(\w+)"', read(LINK / "results.rs")))
        for name, code in codes.items():
            if name.startswith("WARN_") or name.endswith("_WARNG") or name == "LAMP_GEAR_LEVER":
                read_here = set(re.findall(r"L:DO328_(\w+)", code)) - {"SYSTEMS_STEPS", "GEAR_LAMP_TEST"}
                self.assertEqual(len(read_here & written), 1, name)


if __name__ == "__main__":
    unittest.main()

"""How the aircraft stands on its wheels: the gear's contact points in flight_model.cfg against the data sheet.

These hold the numbers to each other and to the sheet. How far the sim's legs give at an empty or a full aircraft is
worked out by the sim from its own springs, and only the sim can show it."""
import math
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402

FT = 0.3048
# The columns of a contact point, in the order of the file.
KIND, AHEAD, RIGHT, UP, CRASH, BRAKE, RADIUS, STEERING, TRAVEL, RATIO, DAMPING, EXTEND, RETRACT, SOUND = range(14)


def contact_points():
    flight = cfg.parse(make_package.files()["common/config/flight_model.cfg"])
    section = flight.section("CONTACT_POINTS")
    gear = {}
    for entry in section.entries:
        if entry.key.lower().startswith("point.") and "Gear" in entry.value:
            name, numbers = entry.value.split("#Properties:")
            gear[name.replace("Name:", "").strip()] = [float(part) for part in numbers.split(";")[0].split(",")]
    return gear, flight.number("CONTACT_POINTS", "static_pitch")


def under_the_wheel(row):
    """Feet above the datum at which this leg meets the ground under the aircraft at rest."""
    return row[UP] + row[TRAVEL]


class Gear(unittest.TestCase):
    def setUp(self):
        gear, self.static_pitch = contact_points()
        self.nose, self.left, self.right = gear["NoseGear"], gear["LeftMainGear"], gear["RightMainGear"]

    def test_the_wheels_are_as_far_apart_as_the_data_sheet_says(self):
        self.assertAlmostEqual((self.nose[AHEAD] - self.left[AHEAD]) * FT, datasheet.get("gear.wheelbase"), places=2)
        self.assertAlmostEqual((self.right[RIGHT] - self.left[RIGHT]) * FT, datasheet.get("gear.track"), places=2)

    def test_the_tyres_have_the_data_sheets_size(self):
        self.assertAlmostEqual(2 * self.nose[RADIUS] * FT, datasheet.get("gear.nose_tyre_diameter"), places=2)
        self.assertAlmostEqual(2 * self.left[RADIUS] * FT, datasheet.get("gear.main_tyre_diameter"), places=2)

    def test_the_attitude_at_rest_is_the_one_the_legs_stand_at(self):
        # Nose down is negative: the nose wheels meet the ground nearer to the datum than the main wheels.
        rise = (under_the_wheel(self.nose) - under_the_wheel(self.left)) * FT
        stands_at = -math.degrees(math.atan(rise / datasheet.get("gear.wheelbase")))
        self.assertAlmostEqual(self.static_pitch, stands_at, delta=0.1)

    def test_the_two_main_legs_are_mirrored(self):
        self.assertEqual(self.right[RIGHT], -self.left[RIGHT])
        for column in (AHEAD, UP, CRASH, RADIUS, STEERING, TRAVEL, RATIO, DAMPING, EXTEND, RETRACT):
            self.assertEqual(self.left[column], self.right[column], column)
        self.assertEqual((self.left[BRAKE], self.right[BRAKE]), (1, 2))

    def test_the_propellers_clear_the_ground_by_the_data_sheets_clearance(self):
        flight = cfg.parse(make_package.files()["common/config/flight_model.cfg"])
        tips = [entry.value for entry in flight.section("CONTACT_POINTS").entries if "PropellerTip" in entry.value]
        self.assertEqual(len(tips), 2)
        for tip in tips:
            up = float(tip.split("#Properties:")[1].split(",")[UP])
            # "About 1.05 m, it depends on the load."
            self.assertAlmostEqual((up - under_the_wheel(self.left)) * FT,
                                   datasheet.get("geometry.propeller_ground_clearance"), delta=0.05)

    def test_the_sim_and_the_systems_take_the_same_time_to_move_a_leg(self):
        source = (ROOT / "systems/core/src/hydraulics/gear.rs").read_text(encoding="utf-8")
        seconds = float(re.search(r"^const WAY: f64 = ([\d.]+);", source, re.M).group(1))
        for leg in (self.nose, self.left, self.right):
            self.assertEqual((leg[EXTEND], leg[RETRACT]), (seconds, seconds))


if __name__ == "__main__":
    unittest.main()

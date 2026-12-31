"""What touches the ground when a leg is up, or the nose is pulled too high: the contact points of flight_model.cfg.

The manual's handbook (QRH pages 197 to 203) says the propellers stay clear with all legs up or the nose leg alone,
and that with one main leg up its propeller and the outer wing touch. Here the aircraft is a stiff body that tips
about the wheels it still has. The sim's legs give, and only the sim can show what it does."""
import math
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402

FT = 0.3048


def points():
    """name -> (metres ahead of the main wheels, metres right of the middle, metres above the ground at rest)."""
    flight = cfg.parse(make_package.files()["common/config/flight_model.cfg"])
    found = {}
    for entry in flight.section("CONTACT_POINTS").entries:
        if entry.key.lower().startswith("point."):
            name, numbers = entry.value.split("#Properties:")
            found[name.replace("Name:", "").strip()] = [float(part) for part in numbers.split(";")[0].split(",")]
    main = found["LeftMainGear"]
    ground = main[3] + main[8]
    return {name: ((row[1] - main[1]) * FT, row[2] * FT, (row[3] - ground) * FT) for name, row in found.items()}


def angle(rise, arm):
    """Degrees of tipping at which a point this high and this far from the pivot meets the ground."""
    return math.degrees(math.atan2(rise, arm))


class ScrapePoints(unittest.TestCase):
    def setUp(self):
        self.points = points()
        self.body = {name: at for name, at in self.points.items() if not name.endswith("Gear")}

    def test_left_and_right_are_mirrored(self):
        lefts = [name for name in self.points if name.startswith("Left")]
        self.assertGreaterEqual(len(lefts), 4)
        for name in lefts:
            ahead, right, up = self.points[name]
            self.assertEqual(self.points[name.replace("Left", "Right")], (ahead, -right, up), name)

    def test_with_all_legs_up_the_propellers_stay_clear(self):
        lowest = min(at[2] for name, at in self.body.items() if "Propeller" not in name)
        self.assertGreater(self.points["LeftPropellerTip"][2] - lowest, 0.3)

    def test_with_the_nose_leg_up_the_nose_touches_before_a_propeller(self):
        first = {name: angle(at[2], at[0]) for name, at in self.body.items() if at[0] > 0}
        self.assertEqual(min(first, key=first.get), "NoseScrape")
        self.assertGreater(first["LeftPropellerTip"], first["NoseScrape"] + 5)

    def test_with_one_main_leg_up_its_propeller_touches_first_and_the_wing_tip_soon_after(self):
        for up, down in (("Left", "Right"), ("Right", "Left")):
            pivot = self.points[down + "MainGear"][1]
            first = {name: angle(at[2], abs(pivot - at[1])) for name, at in self.body.items()
                     if at[1] * pivot <= 0}
            self.assertEqual(min(first, key=first.get), up + "PropellerTip", first)
            self.assertLess(first[up + "WingTip"], 16)

    def test_the_tail_touches_at_the_pitch_of_a_tail_strike(self):
        ahead, _, up = self.points["TailScrape"]
        self.assertAlmostEqual(angle(up, -ahead), datasheet.get("limits.tail_strike_pitch"), delta=0.5)

    def test_nothing_of_the_body_is_near_the_ground_on_its_wheels(self):
        self.assertTrue(all(at[2] > 0.3 for at in self.body.values()), self.body)


if __name__ == "__main__":
    unittest.main()

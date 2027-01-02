"""What flight_model.cfg says of the roll spoilers and of the rudder at speed (issue #8). It holds the file to the data
sheet; how either one feels is for the simulator."""
import math
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402

PSF = 47.880259  # Pa


def pressure(knots):
    """The dynamic pressure at sea level in psf, which is what an indicated airspeed stands for."""
    return 1.225 / 2 * (knots * 1852 / 3600) ** 2 / PSF


class Flight(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.file = cfg.read(make_package.AIRCRAFT / "common/config/flight_model.cfg", "flight_model.cfg")

    def number(self, key, section="AIRPLANE_GEOMETRY"):
        return self.file.number(section, key)


class RollSpoilers(Flight):
    def test_they_open_as_far_as_the_real_ones(self):
        self.assertEqual(self.number("spoiler_limit"), datasheet.get("controls.roll_spoiler_max"))
        self.assertEqual(self.number("spoilerons_available"), 1)

    def test_they_need_no_leading_edge_flap(self):
        # MSFS 2024 measures the minimum on a leading-edge flap, which the aircraft does not have: unless it is said to
        # be 0, the spoilerons never move (seen in the simulator on 2027-01-02).
        self.assertEqual(self.number("min_flaps_for_spoilerons"), 0)

    def test_they_start_past_the_real_aileron_angle(self):
        threshold = math.radians(datasheet.get("controls.roll_spoiler_aileron_threshold"))
        self.assertAlmostEqual(self.number("min_ailerons_for_spoilerons"), threshold, places=3)

    def test_full_aileron_gives_full_spoiler(self):
        full = self.number("aileron_to_spoileron_gain") * datasheet.get("controls.aileron_up")
        self.assertAlmostEqual(full, datasheet.get("controls.roll_spoiler_max"), delta=0.5)

    def test_nothing_else_moves_them(self):
        for key in ("spoiler_handle_available", "auto_spoiler_available"):
            self.assertEqual(self.number(key), 0, key)

    def test_they_take_lift_and_add_drag_on_the_ground_and_in_the_air(self):
        for ground, air in (("lift_coef_spoilers", "lift_coef_air_spoilers"),
                            ("drag_coef_spoilers", "drag_coef_air_spoilers")):
            self.assertEqual(self.number(ground, "AERODYNAMICS"), self.number(air, "AERODYNAMICS"))
        self.assertLess(self.number("lift_coef_air_spoilers", "AERODYNAMICS"), 0)
        self.assertGreater(self.number("drag_coef_air_spoilers", "AERODYNAMICS"), 0)


class RudderAtSpeed(Flight):
    def setUp(self):
        self.table = self.file.table("AIRPLANE_GEOMETRY", "rudder_elasticity_table")

    def travel(self, knots):
        """The share of the rudder's travel at this indicated airspeed, by the table's straight lines."""
        at = pressure(knots)
        for (low, one), (high, other) in zip(self.table, self.table[1:]):
            if low <= at <= high:
                return one + (other - one) * (at - low) / (high - low)
        return self.table[-1][1]

    def test_the_table_fits_what_the_simulator_takes(self):
        self.assertLessEqual(len(self.table), 5)
        self.assertEqual(sorted(self.table), self.table)
        shares = [share for _, share in self.table]
        self.assertEqual(sorted(shares, reverse=True), shares)

    def test_all_of_it_while_the_spring_tab_helps(self):
        for knots in (0, 105, datasheet.get("controls.rudder_tab_helps_below")):
            self.assertAlmostEqual(self.travel(knots), 1.0, places=2, msg=knots)

    def test_clearly_less_once_the_tab_is_locked(self):
        locked = datasheet.get("controls.rudder_limiter_speed")
        self.assertLess(self.travel(locked), 0.75)
        self.assertLess(self.travel(200), 0.5)
        self.assertLess(self.travel(datasheet.get("limits.vmo")), self.travel(200))
        self.assertGreater(self.travel(datasheet.get("limits.vmo")), 0.2)


if __name__ == "__main__":
    unittest.main()

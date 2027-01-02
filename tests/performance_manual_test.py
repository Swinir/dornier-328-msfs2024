"""The part of the performance check that holds the maker's manual figures (issue #10): targets read out of a table of
the data sheet, a figure that only has to be at least reached, flight on one engine, and the landing."""
import math
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tests"))
import check_performance  # noqa: E402
import datasheet  # noqa: E402
from performance import air, figures, flight  # noqa: E402
from performance_test import MASS, Near, made_up  # noqa: E402

G = air.G


class Targets(Near):
    sheet = {"values": {"roll": {"value": {"kg": [10, 20], "m": [100, 200]}, "unit": "m"},
                        "climb": {"value": {"lb": [1, 2], "ft": [5, 6], "min": [[1.0, 2.0], [3.0, 4.0]]},
                                  "unit": "min"}}}

    def test_a_target_is_read_out_of_a_table(self):
        one = {"target": "roll", "point": ["m", ["kg", 20]], "unit": "m"}
        two = {"target": "climb", "point": ["min", ["lb", 2], ["ft", 5]], "unit": "min"}
        self.assertEqual(check_performance.published(one, self.sheet), 200)
        self.assertEqual(check_performance.published(two, self.sheet), 3.0)

    def test_a_figure_that_only_has_to_be_reached(self):
        for off, inside in ((25, True), (-9, True), (-11, False)):
            self.assertEqual(check_performance.is_inside(off, {"tolerance": 10, "at_least": True}), inside, off)
        self.assertFalse(check_performance.is_inside(25, {"tolerance": 10}))


class OneEngine(Near):
    def test_the_feathered_propeller_and_the_rudder_add_their_drag(self):
        clean, drags, speed = made_up(), made_up(one_engine_drag=0.01), 80
        more = 0.01 * air.RHO0 / 2 * speed ** 2 * clean.area * speed / (MASS * G)
        both = [flight.climb_rate(one, MASS, 0, speed, 1e6, 1200) for one in (clean, drags)]
        alone = [flight.climb_rate(one, MASS, 0, speed, 1e6, 1200, 1) for one in (clean, drags)]
        self.near(both[1], both[0])
        self.near(alone[0] - alone[1], more)

    def test_level_flight_on_one_engine(self):
        one = made_up(one_engine_drag=0.01)
        speed = flight.level_speed(one, MASS, 0, 1e6, 1200, engines=1)
        self.near(one.thrust(1e6, speed, 0, 1200), flight.drag(one, MASS, speed, 0, engines=1))
        self.assertLess(speed, flight.level_speed(one, MASS, 0, 1e6, 1200))

    def test_the_height_that_has_the_air_of_a_hot_day(self):
        for height in (0, 3000, 12000):
            self.near(air.height_of_density(air.density(height)) + 1000, height + 1000, 0.01)
        hot = air.pressure(672) / (air.R * (42 + 273.15))
        self.assertGreater(air.height_of_density(hot), 1500)


class Landing(Near):
    def test_the_air_distance_the_delay_and_the_braking(self):
        one = made_up(["AERODYNAMICS/drag_coef_zero_lift=0", "AERODYNAMICS/drag_coef_gear=0",
                       "AERODYNAMICS/drag_coef_flaps=0"])
        speed, angle, load = 50.0, math.radians(3), 1.2
        radius = speed ** 2 / (G * (load - 1))
        air_way = (50 * air.FT - radius * (1 - math.cos(angle))) / math.tan(angle) + radius * math.sin(angle)
        wanted = air_way + speed * 1.0 + speed ** 2 / (2 * 0.4 * G)
        self.near(flight.landing(one, MASS, 0, speed, angle, load, 1.0, 0.4), wanted, 0.5)


class RealFiles(Near):
    targets, sheet = check_performance.load(), datasheet.load()

    def figure(self, name, **assumed):
        aircraft = check_performance.read(self.targets)
        aircraft.assumed.update(assumed)
        return getattr(figures, name)(aircraft, lambda key: datasheet.get(key, sheet=self.sheet), aircraft.assumed)

    def test_every_manual_figure_the_issue_asked_for_is_checked(self):
        names = {figure["name"] for figure in self.targets["figures"] if figure["target"]}
        wanted = ["one_engine_speed_%s" % level for level in ("fl050", "fl100", "fl150", "fl200")]
        wanted += ["one_engine_ceiling_12000kg", "one_engine_ceiling_14000kg", "takeoff_climb_one_engine"]
        wanted += ["cruise_fuel_%s" % level for level in ("fl170", "fl250", "fl310")]
        wanted += ["climb_time_fl170", "climb_time_fl310", "landing_12000kg", "landing_13600kg"]
        self.assertEqual(sorted(set(wanted) - names), [])
        self.assertNotIn("flight_range", names)

    def test_the_take_off_speed_follows_the_stall_speed(self):
        self.assertGreater(self.figure("take_off_distance", v2_stall_ratio=1.25),
                           self.figure("take_off_distance", v2_stall_ratio=1.13))

    def test_a_heavier_aircraft_needs_a_longer_runway(self):
        self.assertGreater(self.figure("landing_13600kg"), self.figure("landing_12000kg"))


if __name__ == "__main__":
    unittest.main()

"""flight_performance.cfg, which the EFB and the sim's flight planner work with, plans the operating manual's trips.

tools/package_performance.py writes it. The planner here is our own reading of the documentation: what the sim's
planner makes of the file only the sim can show."""
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402
import package_performance  # noqa: E402
from performance import air  # noqa: E402

PARSED = cfg.parse(make_package.files()[package_performance.NAME])


def value(section, key):
    return cfg.unquote(PARSED.section(section).entry(key).value)


def table(section, key):
    """(the headers, the rows of values) of a lookup table."""
    head, rows = value(section, key).split("::")
    return ([[float(item) for item in part.split(",")] for part in head.split(":")],
            [[float(item) for item in part.split(",")] for part in rows.split(":")])


def along(xs, ys, x):
    """Straight between the points of a curve, level beyond its ends."""
    if x <= xs[0]:
        return ys[0]
    for x0, x1, y0, y1 in zip(xs, xs[1:], ys, ys[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return ys[-1]


def read(section, key, *at):
    """A table's value, straight between its points: the first headers pick rows, the last one the place in a row."""
    heads, rows = table(section, key)
    if len(heads) == 1:
        return along(heads[0], rows[0], at[0])
    if len(heads) == 3:  # weight : ISA deviation (one value here) : height
        heads = [heads[0], heads[2]]
        at = (at[0], at[2])
    return along(heads[0], [along(heads[1], row, at[1]) for row in rows], at[0])


def knots(ias, mach, feet):
    height = feet * air.FT
    return min(air.true_speed(ias * air.KT, height), mach * air.sound(height)) / air.KT


def trip(miles, feet, pounds):
    """(fuel in lb, time in min) of a trip as the file's climb, cruise and descent tables give it."""
    density = float(value("ENGINE_PERFORMANCE", "fuel_density_table"))
    climb, cruise, descent = "CLIMB_PERFORMANCE.0", "CRUISE_PERFORMANCE.0", "DESCENT_PERFORMANCE.0"
    up = read(climb, "time_to_climb_table_by_initial_weight_and_altitude", pounds, feet) / 3600
    up_fuel = read(climb, "fuel_to_climb_table_by_initial_weight_and_altitude", pounds, feet)
    down = feet / -float(value(descent, "average_descent_rate")) / 60
    down_fuel = read(descent, "fuel_to_descent_table_by_cruise_altitude", feet)
    # the ground covered: at the speed half-way up and half-way down
    far = up * knots(float(value(climb, "IAS_above_transition")), float(value(climb, "Mach")), feet / 2)
    near = down * knots(float(value(descent, "IAS_above_transition")), float(value(descent, "Mach")), feet / 2)
    speed = read(cruise, "cruise_TAS_table_by_weight_and_ISA_dev_and_altitude", pounds, 0, feet)
    level = (miles - far - near) / speed
    burn = read(cruise, "cruise_fuel_consumption_table_by_weight_and_ISA_dev_and_altitude", pounds, 0, feet)
    return (up_fuel + level * burn + down_fuel) * density, (up + level + down) * 60


class Planner(unittest.TestCase):
    def test_the_manuals_trips_within_5_percent(self):
        wanted = datasheet.load()["values"]["planner.trips"]["value"]
        for miles, feet, pounds, minutes in zip(*(wanted[key] for key in ("nm", "ft", "lb", "min")), strict=True):
            with self.subTest(miles=miles):
                fuel, time = trip(miles, feet, 28000)
                self.assertAlmostEqual(fuel / pounds, 1, delta=0.05)
                self.assertAlmostEqual(time / minutes, 1, delta=0.05)

    def test_trips_that_no_value_was_made_from_come_within_7_percent(self):
        # AOM volume 1, PDF page 328, at 28,000 lb: what the descent's fuel was not taken from
        for miles, feet, pounds in ((300, 17000, 1560), (400, 21000, 1870), (500, 25000, 2140), (800, 29000, 3040)):
            with self.subTest(miles=miles):
                self.assertAlmostEqual(trip(miles, feet, 28000)[0] / pounds, 1, delta=0.07)

    def test_each_table_has_as_many_values_as_its_headers_ask_for(self):
        tables = [(section.name, entry.key) for section in PARSED.sections for entry in section.entries
                  if "::" in entry.value]
        self.assertGreaterEqual(len(tables), 11)
        for section, key in tables:
            with self.subTest(table="%s %s" % (section, key)):
                heads, rows = table(section, key)
                sizes = [len(head) for head in heads]
                wanted = 1
                for size in sizes[:-1]:
                    wanted *= size
                self.assertEqual([len(row) for row in rows], [sizes[-1]] * wanted)
                self.assertTrue(all(head == sorted(set(head)) for head in heads), heads)

    def test_the_fuel_and_the_ceiling(self):
        self.assertEqual(value("ENGINE_PERFORMANCE", "fuel_density_table"), "6.643")
        self.assertEqual(table("AIRCRAFT_LIMITS", "cruise_max_altitude_table_by_weight_and_ISA_dev")[1], [[31000]])

    def test_the_wing_lifts_more_at_a_higher_angle_of_attack(self):
        heads, rows = table("AIRCRAFT_CONFIGURATION.0", "CL_table_by_Mach_and_AoA")
        self.assertEqual(heads[1][0], -5)
        self.assertLess(rows[0][0], rows[0][1])
        drag = table("AIRCRAFT_CONFIGURATION.0", "CD_table_by_Mach_and_AoA")
        self.assertEqual(drag[0], heads)
        self.assertGreater(min(min(row) for row in drag[1]), 0)

    def test_what_the_sims_console_asked_for(self):
        self.assertEqual(value("AIRCRAFT_CONFIGURATION.0", "configuration_name"), "Clean")
        self.assertLess(float(value("DESCENT_PERFORMANCE.0", "average_descent_rate")), 0)
        heads, rows = table("TAKEOFF_PERFORMANCE", "takeoff_total_distance_table_by_weight_and_OAT_and_altitude")
        self.assertEqual((heads, rows), ([[30843], [15], [0]], [[3576]]))

    def test_the_landing_distance_of_the_manual_in_feet(self):
        heads, rows = table("LANDING_PERFORMANCE", "landing_total_distance_table_by_weight_and_OAT_and_altitude")
        self.assertEqual(heads, [[22046, 26455, 28660, 29983], [15], [0, 4000]])
        self.assertEqual(rows[0], [2001, 2116])


if __name__ == "__main__":
    unittest.main()

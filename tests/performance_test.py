"""The performance check (tools/check_performance.py and tools/performance/): the atmosphere against textbook values,
the force balance against sums done by hand on a made-up aircraft, the readers, the check itself, and at last the real
config files: no figure is off that data/performance-targets.json does not list, and none on its list is right."""
import contextlib
import io
import math
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import check_performance  # noqa: E402
import datasheet  # noqa: E402
from performance import air, aircraft, figures, flight, seen  # noqa: E402

# Wing 50 m2 of aspect ratio 10, a plain parabola for the drag, and two engines of 1,000 kW at 1,200 rpm.
FLIGHT = """
[AIRPLANE_GEOMETRY]
wing_area = 538.1955
wing_span = 73.3611
oswald_efficiency_factor = 0.8
[AERODYNAMICS]
lift_coef_aoa_table = -0.4:-1, 0:0, 0.3:1.5, 0.5:1
lift_coef_flaps = 0.5
drag_coef_zero_lift = 0.02
drag_coef_flaps = 0.06
drag_coef_gear = 0.03
drag_coef_zero_lift_mach_tab = 0:0, 0.5:0, 0.7:0.02
lift_coef_at_drag_zero = 0
lift_coef_at_drag_zero_flaps = 0
[FLAPS.0]
lift_scalar = 2
drag_scalar = 2
flaps-position.0 = 0, -1, 1, 1, 1
flaps-position.1 = 28.6478898, 150, 1, 1, 1
"""
ENGINES = """
[GENERALENGINEDATA]
Engine.0 = 0, -10, 0
Engine.1 = 0, 10, 0
[TURBINEENGINEDATA]
density_on_torque_table = 0:0, 0.0023769:1
[TURBOPROP_ENGINE]
maximum_torque = 5869.36
n1_to_shaft_torque_table = 0:0, 100:1, 110:1.1
[PROPELLER]
propeller_diameter = 11.48294
"""
ASSUMED = {"blades_static": 1.0, "blades_best": 1.0, "blades_best_from": 0.8, "psfc": 0.5}
FULL_FLAPS = 28.6478898  # deg: half a rad, so that with a scalar of 2 all of the flaps' lift and drag acts
MASS = 10000.0


def made_up(changes=(), **assumed):
    configs = [cfg.parse(FLIGHT, "flight_model.cfg"), cfg.parse(ENGINES, "engines.cfg")]
    for change in changes:
        check_performance.put(configs, change)
    return aircraft.Aircraft(*configs, dict(ASSUMED, **assumed))


class Near(unittest.TestCase):
    def near(self, found, wanted, percent=0.1):
        self.assertLessEqual(abs(found - wanted), abs(wanted) * percent / 100, "%s, wanted %s" % (found, wanted))


class Air(Near):
    def test_the_standard_atmosphere(self):
        # height in m: K, Pa, kg/m3, m/s, from the tables of ISO 2533
        for height, wanted in {0: (288.15, 101325, 1.2250, 340.29), 5000: (255.65, 54020, 0.73612, 320.53),
                               11000: (216.65, 22632, 0.36392, 295.07),
                               15000: (216.65, 12045, 0.19367, 295.07)}.items():
            found = (air.temperature(height), air.pressure(height), air.density(height), air.sound(height))
            for value, right in zip(found, wanted):
                self.near(value, right, 0.05)

    def test_the_speeds_read_on_the_real_aircraft(self):
        # the 1995 flight test wrote down indicated speed, Mach number and true airspeed together
        for height, name in ((20000, "20000ft"), (31000, "31000ft")):
            read, mach, true = (datasheet.get("performance.cruise_%s_%s" % (name, kind))
                                for kind in ("ias", "mach", "tas"))
            found = air.true_speed(read * air.KT, height * air.FT)
            self.near(found / air.KT, true, 1)
            self.near(found / air.sound(height * air.FT), mach, 2)

    def test_true_and_calibrated_speed_are_each_others_reverse(self):
        self.near(air.true_speed(100, 0), 100, 1e-6)
        for height in (0, 6000, 12000):
            self.near(air.calibrated_speed(air.true_speed(100, height), height), 100, 1e-6)


class Reader(Near):
    def test_a_curve_is_straight_between_its_points_and_level_beyond(self):
        curve = [(1, 10), (3, 20), (4, 0)]
        self.assertEqual([aircraft.along(curve, x) for x in (0, 1, 2, 3.5, 9)], [10, 10, 15, 10, 0])

    def test_lift_and_drag(self):
        one = made_up()
        self.near(one.ratio, 10)
        self.near(one.most_lift(), 1.5)
        self.near(one.most_lift(FULL_FLAPS), 2.0)
        self.near(one.drag_at(1.0), 0.02 + 1 / (math.pi * 10 * 0.8))
        self.near(one.drag_at(0, 0.6), 0.02 + 0.01)
        self.near(one.drag_at(0, 0, FULL_FLAPS, True), 0.02 + 0.06 + 0.03)

    def test_the_scalars_for_tuning_count(self):
        one = made_up()
        one.flight.sections.append(cfg.parse("[FLIGHT_TUNING]\nparasite_drag_scalar = 2\ninduced_drag_scalar = 3\n"
                                             "cruise_lift_scalar = 1.1").sections[0])
        self.near(one.drag_at(1.0), 0.04 + 3 / (math.pi * 10 * 0.8))
        self.near(one.most_lift(), 1.65)

    def test_power_follows_the_files_tables(self):
        one = made_up()
        self.near(one.power(0, 1200), 1e6)
        self.near(one.power(0, 600), 0.5e6)
        self.near(one.power(0, 1200, 0.7), 0.7e6)
        self.near(one.power(6000, 1200), 1e6 * air.density(6000) / air.RHO0)
        limited = made_up(["TURBOPROP_ENGINE/torque_automatic_limit=2934.68"])
        self.near(limited.power(0, 1200), 0.5e6)
        stronger = made_up(["TURBOPROP_ENGINE/power_scalar=1.2"])
        self.near(stronger.torque(0, 1200), 1.2 * one.torque(0, 1200))
        self.near(stronger.power(0, 1200), 1e6)  # the crew holds the torque at 100 %
        self.near(made_up(["TURBINEENGINEDATA/RPM_on_TP_torque_table=0:0, 1200:0.9"]).power(0, 1200), 0.9e6)

    def test_without_a_table_the_sdks_default_holds(self):
        one = made_up()
        section = one.engines.section("TURBINEENGINEDATA")
        section.entries.clear()
        self.near(one.power(20000 * air.FT, 1200), 0.97e6)

    def test_fuel_flow(self):
        self.near(made_up().fuel_flow(aircraft.HP * 1000, 0), 500 * air.LB)
        old = made_up(["TURBINEENGINEDATA/use_old_fuelflow_simvar=1", "GENERALENGINEDATA/fuel_flow_scalar=2"])
        self.near(old.fuel_flow(aircraft.HP * 1000, 0), 2 * 550 * air.LB)

    def test_what_it_cannot_read_is_an_error(self):
        with self.assertRaisesRegex(ValueError, "prop_uselegacytables"):
            made_up(["PROPELLER/prop_uselegacytables=1"])
        with self.assertRaisesRegex(ValueError, "no position of 15 deg"):
            made_up().most_lift(15)
        one = made_up()
        one.flight.section("AERODYNAMICS").entries.clear()
        with self.assertRaisesRegex(ValueError, r"flight_model.cfg: \[AERODYNAMICS\] has no drag_coef_zero_lift"):
            one.need("AERODYNAMICS", "drag_coef_zero_lift")


class Balance(Near):
    def test_the_propeller_of_momentum_theory(self):
        one = made_up()
        self.near(one.thrust(1e6, 0, 0, 1200), (2 * air.RHO0 * one.disc * 1e12) ** (1 / 3))
        for speed in (30, 80, 200):
            pull = one.thrust(1e6, speed, 0, 1200)
            # it speeds the air up by twice what it does at the disc: pull = density x disc x (v + w) x 2 w
            added = 1e6 / pull - speed
            self.near(pull, air.RHO0 * one.disc * (speed + added) * 2 * added)
        self.assertEqual(one.thrust(0, 50, 0, 1200), 0)

    def test_the_blades_losses(self):
        one = made_up(blades_static=0.5, blades_best=0.9)
        fast = 0.8 * 20 * one.diameter
        self.near(one.blades(0, 1200), 0.5)
        self.near(one.blades(fast / 2, 1200), 0.7)
        self.near(one.blades(2 * fast, 1200), 0.9)

    def test_stall_speed(self):
        self.near(flight.stall_speed(made_up(), MASS), math.sqrt(2 * MASS * 9.80665 / (1.225 * 50 * 1.5)))
        self.near(flight.stall_speed(made_up(), MASS, FULL_FLAPS), math.sqrt(2 * MASS * 9.80665 / (1.225 * 50 * 2)))

    def test_least_drag(self):
        # half of the drag is then from the lift: CL = sqrt(CD0 x pi x ratio x e)
        lift = math.sqrt(0.02 * math.pi * 10 * 0.8)
        speed = math.sqrt(2 * MASS * 9.80665 / (1.225 * 50 * lift))
        self.near(flight.least_drag_speed(made_up(), MASS), speed, 1)
        self.near(flight.drag(made_up(), MASS, speed, 0), MASS * 9.80665 * 2 * 0.02 / lift)

    def test_level_flight_and_the_power_for_it(self):
        one = made_up()
        speed = flight.level_speed(one, MASS, 3000, 0.6e6, 1200)
        self.near(2 * one.thrust(0.6e6, speed, 3000, 1200), flight.drag(one, MASS, speed, 3000))
        self.near(flight.power_needed(one, MASS, speed, 3000, 1200), 0.6e6)

    def test_climb_is_the_power_left_over(self):
        one, speed = made_up(), 80
        pull, holds = one.thrust(1e6, speed, 0, 1200), flight.drag(one, MASS, speed, 0)
        self.near(flight.climb_rate(one, MASS, 0, speed, 1e6, 1200), (2 * pull - holds) * speed / (MASS * 9.80665))
        self.near(flight.climb_rate(one, MASS, 0, speed, 1e6, 1200, 1), (pull - holds) * speed / (MASS * 9.80665))
        steady = flight.climb_rate(one, MASS, 0, speed, 1e6, 1200)
        quicker = flight.climb_rate(one, MASS, 0, speed, 1e6, 1200, schedule=lambda height: speed + height / 100)
        self.near(quicker, steady / (1 + speed / 9.80665 / 100))

    def test_ceiling_and_climb(self):
        one = made_up()
        top = flight.ceiling(one, MASS, 1200, 1.0)
        self.near(flight.best_climb(one, MASS, top, one.power(top, 1200), 1200), 100 * air.FT_MIN, 5)
        done = flight.climb(one, MASS, 1000, lambda height: 80, 1200, 1.0)
        first, last = done["rows"][0][1], done["rows"][-1][1]
        self.assertTrue(1000 / first < done["seconds"] < 1000 / last)
        self.near(done["way"], 80 * done["seconds"])
        self.near(done["fuel"], 2 * one.fuel_flow(0.95e6, 0) * done["seconds"] / 3600, 5)
        with self.assertRaisesRegex(ValueError, "the climb ends at"):
            flight.climb(one, 5 * MASS, 9000, lambda height: 100, 1200, 1.0)

    def test_take_off(self):
        rest = (made_up(), MASS, FULL_FLAPS, 1200, (45, 48, 50), 0.02, 2.0)
        both, one = flight.take_off(*rest), flight.take_off(*rest, fails=True)
        self.assertGreater(one, both)
        # from the mean pull at 0.7 of the speed: distance = speed^2 x mass / (2 x force)
        pull = 2 * rest[0].thrust(1e6, 0.7 * 48, 0, 1200)
        self.assertGreater(both, 48 ** 2 * MASS / 2 / pull)
        self.assertEqual(flight.take_off(rest[0], 20 * MASS, *rest[2:]), math.inf)


class Check(Near):
    def row(self, name, off, tolerance=10):
        figure = {"name": name, "tolerance": tolerance, "says": name, "unit": "kt", "at": ""}
        inside = None if off is None else abs(off) <= tolerance
        return {"figure": figure, "target": 100, "ours": 0, "off": off, "inside": inside}

    def test_it_fails_when_a_figure_goes_out_or_the_list_is_out_of_date(self):
        known = {"speed": {"issue": 8, "reason": "x"}}
        problems = check_performance.problems
        self.assertEqual(problems([self.row("speed", 12), self.row("range", -9)], known), [])
        self.assertEqual(problems([self.row("speed", 12), self.row("range", -11)], known),
                         ["range is -11 % off and the tolerance is 10 %"])
        self.assertEqual(problems([self.row("speed", 9)], known),
                         ["speed is inside its tolerance now: take it off known_off in performance-targets.json"])
        self.assertEqual(problems([self.row("speed", None)], known), ["known_off names speed, which has no target"])
        self.assertEqual(problems([], known), ["known_off names speed, which has no target"])

    def test_a_figure_that_is_off_is_seen_in_the_table(self):
        rows = [self.row("a", 12), self.row("b", 12), self.row("c", 1), self.row("d", None)]
        said = [line[4] for line in check_performance.cells(rows, {"a": {"issue": 8}})]
        self.assertEqual(said, ["OFF, known: #8", "OFF", "ok", "no target"])

    def test_a_change_is_tried_without_a_file(self):
        targets = check_performance.load()
        one = check_performance.read(targets, ["AERODYNAMICS/drag_coef_zero_lift=0.05"])
        self.assertEqual(one.need("AERODYNAMICS", "drag_coef_zero_lift"), 0.05)
        for wrong in ("drag_coef_zero_lift=0.05", "NOWHERE/key=1", "AERODYNAMICS/key"):
            with self.assertRaisesRegex(ValueError, "is not SECTION/key=value"):
                check_performance.read(targets, [wrong])

    def test_the_command(self):
        def said(*args):
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                code = check_performance.main(list(args))
            return code, out.getvalue()
        code, text = said()
        self.assertEqual(code, 0, text)
        self.assertIn("This is not the simulator", text)
        code, text = said("--markdown", "AERODYNAMICS/drag_coef_zero_lift=0.05")
        self.assertEqual(code, 0)
        self.assertIn("With AERODYNAMICS/drag_coef_zero_lift=0.05", text)
        self.assertIn("| Figure | Published | Ours |", text)
        self.assertEqual(said("nonsense")[0], 2)


class RealFiles(Near):
    targets, sheet = check_performance.load(), datasheet.load()

    def test_no_figure_is_off_that_is_not_listed_and_none_listed_is_right(self):
        rows = check_performance.compare(check_performance.read(self.targets), self.targets, self.sheet)
        self.assertEqual(check_performance.problems(rows, self.targets["known_off"]), [])

    def test_the_targets_file_is_whole(self):
        names = [figure["name"] for figure in self.targets["figures"]]
        self.assertEqual(len(names), len(set(names)))
        for figure in self.targets["figures"]:
            self.assertTrue(callable(getattr(figures, figure["name"], None)), figure["name"])
            self.assertTrue(figure["says"] and figure["at"] and figure["unit"], figure["name"])
            self.assertEqual(figure["target"] is None, figure["tolerance"] is None, figure["name"])
            if figure["target"]:
                self.assertGreater(check_performance.published(figure, self.sheet), 0)
        for name, entry in self.targets["known_off"].items():
            self.assertTrue(entry["issue"] and entry["reason"], name)
        for name, entry in self.targets["assumptions"].items():
            self.assertTrue(entry["unit"] and entry["how"], name)
        for entry in self.targets["sim"]["figures"]:
            self.assertTrue(callable(getattr(seen, entry["name"], None)), entry["name"])

    def test_tolerances_are_those_agreed_in_the_issue(self):
        # the later ones, of the comment of 2026-12-30: distances worked out with guessed braking, and a ceiling that
        # only has to leave 100 to 500 ft/min
        later = {"landing_12000kg": 15, "landing_13600kg": 15, "one_engine_ceiling_12000kg": 66.7,
                 "one_engine_ceiling_14000kg": 66.7}
        for figure in self.targets["figures"]:
            if figure["target"]:
                wanted = later.get(figure["name"], 5 if figure["unit"] == "kt" else 10)
                self.assertEqual(figure["tolerance"], wanted, figure["name"])


if __name__ == "__main__":
    unittest.main()

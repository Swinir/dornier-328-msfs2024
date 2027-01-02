"""The input that tools/avl_model.py writes for AVL, and the sums of tools/run_avl.py. AVL itself is not run here: the
CI does not have it."""
import math
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import avl_model  # noqa: E402
import datasheet  # noqa: E402
import run_avl  # noqa: E402


def g(name, unit=None):
    return datasheet.get(name, unit)


def lines(text):
    return [line.split() for line in text.splitlines() if line.strip() and not line.startswith(("#", "!"))]


def surfaces(text):
    """name: (is it mirrored, its sections as (x, y, z, chord, incidence), the names of its controls)."""
    found, rows = {}, lines(text)
    for at, row in enumerate(rows):
        if row[0] == "SURFACE":
            name = rows[at + 1][0]
            found[name] = [False, [], set()]
        elif row[0] == "BODY":
            name = None
        elif row[0] == "YDUPLICATE":
            if name:
                found[name][0] = True
        elif row[0] == "SECTION":
            found[name][1].append(tuple(float(value) for value in rows[at + 1][:5]))
        elif row[0] == "CONTROL":
            found[name][2].add(rows[at + 1][0])
    return found


def area(surface):
    """Of the planform, both sides of a mirrored one: the chord along the span, which is y, or z for the fin."""
    mirrored, sections, _ = surface
    total = sum((a[3] + b[3]) / 2 * math.hypot(b[1] - a[1], b[2] - a[2]) for a, b in zip(sections, sections[1:]))
    return total * (2 if mirrored else 1)


def close(test, found, wanted, percent=1.0):
    test.assertLessEqual(abs(found - wanted), abs(wanted) * percent / 100, "%s, not %s" % (found, wanted))


class Input(unittest.TestCase):
    def setUp(self):
        self.text = avl_model.geometry(g)
        self.surfaces = surfaces(self.text)

    def test_the_reference_is_the_wing_and_the_centre_of_gravity(self):
        rows = lines(self.text)
        self.assertEqual([float(value) for value in rows[3]], [40.0, 2.037, 20.976])
        close(self, float(rows[4][0]), 9.378 + 0.25 * 2.037, 0.01)

    def test_areas_and_spans_are_the_data_sheets(self):
        wing, tail, fin = (self.surfaces[name] for name in ("wing", "tailplane", "fin"))
        close(self, area(wing), g("geometry.wing_area"), 0.1)
        close(self, area(tail), g("geometry.horizontal_tail_area"), 1.0)
        close(self, area(fin), g("geometry.vertical_tail_area"), 1.0)
        close(self, 2 * wing[1][-1][1], g("geometry.wingspan"), 0.01)
        close(self, 2 * tail[1][-1][1], g("geometry.horizontal_tail_span"), 0.01)
        close(self, fin[1][-1][2], avl_model.ground(g) + g("geometry.height"), 0.1)

    def test_the_wing_has_its_incidence_and_twist(self):
        sections = self.surfaces["wing"][1]
        self.assertEqual(sections[0][4], 2.0)
        self.assertEqual(sections[-1][4], 0.0)

    def test_the_controls_are_where_they_belong(self):
        self.assertEqual(self.surfaces["wing"][2], {"aileron"})
        self.assertEqual(self.surfaces["tailplane"][2], {"elevator"})
        self.assertEqual(self.surfaces["fin"][2], {"rudder"})

    def test_the_aileron_takes_the_share_of_the_wing_that_the_config_says(self):
        hinge = avl_model.aileron_hinge(g)
        sections = [s for s in self.surfaces["wing"][1] if s[1] >= 0.7 * g("geometry.wingspan") / 2 - 0.001]
        aft = (1 - hinge) * area((True, sections, set()))
        close(self, aft, 0.05 * g("geometry.wing_area"), 0.5)

    def test_the_body_can_be_left_out(self):
        self.assertIn("BODY", [row[0] for row in lines(self.text)])
        self.assertNotIn("BODY", [row[0] for row in lines(avl_model.geometry(g, body=False))])

    def test_the_body_is_as_long_and_high_as_measured(self):
        points = [tuple(map(float, row)) for row in lines(avl_model.body_profile(g))[1:]]
        xs, zs = [p[0] for p in points], [p[1] for p in points]
        close(self, max(xs) - min(xs), 20.97, 0.1)
        close(self, max(zs) - min(zs), 0.95 + 1.47, 1.0)
        self.assertEqual(points[0][0], points[-1][0])  # from the tail over the top to the nose and back underneath

    def test_the_mass_file_holds_the_asked_mass(self):
        text = avl_model.mass(g, 12000)
        row = next(row for row in lines(text) if row[0].replace(".", "").isdigit())
        self.assertEqual(float(row[0]), 12000)
        close(self, float(row[1]), 9.378 + 0.25 * 2.037, 0.01)


# In the shape AVL writes them, with made-up numbers.
WRITTEN = """
  Alpha =   2.00000     pb/2V =  -0.00000     p'b/2V =  -0.00000
  CLtot =   0.50000
  CDind =   0.0078000     CDff =  0.0080000    | Trefftz
  CLff  =   0.50000         e =    0.9000      | Plane
 z' force CL |    CLa =   5.100000    CLb =  -0.000000
 x' mom.  Cl'|    Cla =   0.000000    Clb =  -0.120000
 y  mom.  Cm |    Cma =  -1.500000    Cmb =   0.000000
 z' mom.  Cn'|    Cna =  -0.000000    Cnb =   0.100000
 x' mom.  Cl'|    Clp =  -0.500000    Clq =  -0.000000    Clr =   0.120000
 z' force CL |   CLd01 =   0.000000   CLd02 =   0.008000
 x' mom.  Cl'|   Cld01 =  -0.004000   Cld02 =   0.000000   Cld03 =   0.000000
 z' mom.  Cn'|   Cnd01 =  -0.000000   Cnd02 =  -0.000000   Cnd03 =  -0.001500
 Neutral point  Xnp =  10.500000
"""


class Output(unittest.TestCase):
    def test_the_derivatives_are_read_by_the_names_of_the_controls(self):
        found = run_avl.read_derivatives(WRITTEN)
        self.assertEqual((found["CLa"], found["Clp"], found["Xnp"], found["e"]), (5.1, -0.5, 10.5, 0.9))
        self.assertEqual((found["Cld_aileron"], found["CLd_elevator"], found["Cnd_rudder"]), (-0.004, 0.008, -0.0015))

    def test_a_derivative_that_is_missing_is_named(self):
        with self.assertRaisesRegex(ValueError, "Clp"):
            run_avl.read_derivatives(WRITTEN.replace("Clp =", "C?? ="))

    def test_the_static_margin_is_from_the_neutral_point(self):
        close(self, run_avl.static_margin(10.5, 9.378 + 0.2 * 2.037, g), (10.5 - 9.7854) / 2.037)

    def test_the_roll_time(self):
        # pb/2V = 0.004 x 27.5 / 0.5 = 0.22, so p = 0.22 x 2 x 100 / 20.976 rad/s
        seconds = run_avl.roll_time(-0.004, -0.5, 27.5, speed=100, span=20.976, degrees=60)
        close(self, seconds, math.radians(60) / (0.22 * 200 / 20.976))

    def test_the_sideslip_of_full_rudder(self):
        close(self, run_avl.sideslip(-0.0015, 0.1, 20), 0.0015 * 20 / 0.1 * 180 / math.pi)

    def test_the_speed_at_which_the_rudder_holds_one_engine(self):
        # q S b Cn = N with Cn = 0.0015 x 20 = 0.03
        speed = run_avl.balance_speed(40000, -0.0015, 20, area=40.0, span=20.976)
        close(self, 1.225 / 2 * speed ** 2 * 40 * 20.976 * 0.03, 40000)

    def test_the_thrust_that_falls_with_speed_is_taken_at_the_speed_found(self):
        speed = run_avl.engine_out_speed(lambda v: 50000 - 200 * v, 4.0, -0.0015, 20, area=40.0, span=20.976)
        close(self, 1.225 / 2 * speed ** 2 * 40 * 20.976 * 0.03, (50000 - 200 * speed) * 4.0, 0.1)

    def test_the_wing_of_known_answer_is_elliptical(self):
        wing = surfaces(run_avl.elliptical(11.0))["wing"]
        span = 2 * wing[1][-1][1]
        close(self, span ** 2 / area(wing), 11.0, 0.5)
        close(self, run_avl.lifting_line(11.0), 2 * math.pi * 11 / 13, 0.01)


if __name__ == "__main__":
    unittest.main()

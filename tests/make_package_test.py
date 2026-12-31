"""tools/make_package.py fills the config files' templates from the data sheet, and says where a number is from.

The last class holds the written files to the model: both must put the aircraft in the same place."""
import contextlib
import io
import json
import pathlib
import posixpath
import re
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402
import package_cameras  # noqa: E402
import package_checklists  # noqa: E402
import package_performance  # noqa: E402
import package_values  # noqa: E402
from model import reader  # noqa: E402

FT = 0.3048
SHEET = {"sources": {}, "values": {
    "weights.empty": {"value": 1000, "unit": "kg", "source": "book", "confidence": "secondary"},
    "engine.count": {"value": 2, "unit": "count", "source": "book", "confidence": "secondary"},
    "engine.ratio": {"value": 15.4, "unit": "ratio", "source": "book", "confidence": "estimate", "how": "a guess"}}}
VALUES = {"half": (0.5, ["weights.empty"], None), "guess": (3.0, [], "a guess")}


class Fill(unittest.TestCase):
    def fill(self, line):
        return make_package.fill(line, SHEET, VALUES)

    def test_a_value_in_the_unit_and_with_the_decimals_asked_for(self):
        self.assertEqual(self.fill("empty_weight = {weights.empty lb .0f} ; lb"),
                         "empty_weight = 2205 ; lb [weights.empty]")

    def test_a_value_in_its_own_unit(self):
        self.assertEqual(self.fill("engines = {engine.count}"), "engines = 2 ; [engine.count]")

    def test_an_estimate_of_the_data_sheet_says_so(self):
        self.assertEqual(self.fill("ratio = {engine.ratio}"), "ratio = 15.4 ; [engine.ratio (an estimate)]")

    def test_a_value_worked_out(self):
        self.assertEqual(self.fill("x = {=half .2f}"), "x = 0.50 ; [weights.empty]")

    def test_an_estimate_says_how_it_was_made(self):
        self.assertEqual(self.fill("x = {=guess .1f} ; ft"), "x = 3.0 ; ft, estimate: a guess")

    def test_a_line_without_a_number_to_fill_in_stays(self):
        self.assertEqual(self.fill('title = "Dornier" ; a name'), 'title = "Dornier" ; a name')

    def test_what_cannot_be_filled_in_is_an_error(self):
        for line in ("x = {=nothing}", "x = {weights.nothing}", "x = {weights.empty kg 0}", "x = {"):
            with self.assertRaises((KeyError, ValueError), msg=line):
                self.fill(line)


class Files(unittest.TestCase):
    def test_every_guess_of_the_values_says_that_it_is_one(self):
        for name, (value, used, how) in make_package.worked_out(datasheet.load()).items():
            self.assertTrue(used or how, name + " neither comes from the data sheet nor says how it was made")

    def test_every_file_names_the_tool_that_wrote_it(self):
        made = {package_cameras.NAME: "tools/package_cameras.py",  # without a template
                package_checklists.LIBRARY: "tools/package_checklists.py",
                package_checklists.NORMAL: "tools/package_checklists.py",
                package_performance.NAME: "tools/package_performance.py"}
        for name, text in make_package.files().items():
            source = made.get(name, "tools/package/" + name)
            self.assertIn("Written by tools/make_package.py from " + source, text)

    def test_the_eyes_are_where_the_cockpit_was_built_round_them(self):
        places = (ROOT / "tools/blender/panels/places.py").read_text(encoding="utf-8")
        x, y, z = (float(value) for value in re.search(r"^EYE = \((.*?)\)", places, re.M)[1].split(","))
        self.assertEqual(package_cameras.EYE, (-x, -y, z))
        eyes = re.search(r"eyepoint = (.*?) ;", package_cameras.text())[1]
        for value, metres in zip(eyes.split(","), (-3.98, -0.455, 3.056), strict=True):  # behind, left of, above the datum
            self.assertAlmostEqual(float(value) * FT, metres, delta=0.002)

    def test_a_camera_looks_at_its_target(self):
        look = package_cameras.direction
        self.assertEqual(look((0, 5, 1), (0, 2, 1)), (0, 0))            # towards the nose
        self.assertEqual([round(value) for value in look((0, 5, 1), (3, 5, 1))], [0, 90])   # to the right
        self.assertEqual([round(value) for value in look((0, 5, 1), (0, 4, 0))], [-45, 0])  # down

    def test_the_sounds_are_borrowed_by_path_and_none_is_copied(self):
        config = cfg.read(make_package.AIRCRAFT / "common/config/aircraft.cfg")
        # put behind the path of a preset's own sound folder, it leads to the King Air's, as heard in the sim
        path = config.get("FLTSIM.0", "sound")
        self.assertTrue(path.startswith("\\..\\"))
        for preset in (make_package.AIRCRAFT / "presets").glob("*/*"):
            here = preset.relative_to(make_package.AIRCRAFT.parent).as_posix()
            self.assertEqual(posixpath.normpath(here + "/sound" + path.replace("\\", "/")),
                             "asobo_kingair350/common/sound")
        self.assertEqual([path.name for path in (ROOT / "project").rglob("*")
                          if path.suffix.lower() in (".pck", ".bnk", ".wem")], [])

    def test_check_says_what_is_out_of_date_and_writes_nothing(self):
        with tempfile.TemporaryDirectory(dir=ROOT / "tests") as temp, contextlib.redirect_stdout(io.StringIO()) as said:
            aircraft = pathlib.Path(temp)
            self.assertEqual(make_package.main(["--check"], aircraft), 1)
            self.assertEqual(list(aircraft.iterdir()), [])
            self.assertEqual(make_package.main([], aircraft), 0)
            self.assertEqual(make_package.main(["--check"], aircraft), 0)
            (aircraft / "common/config/engines.cfg").write_text("changed by hand", encoding="utf-8")
            self.assertEqual(make_package.main(["--check"], aircraft), 1)
        self.assertIn("common/config/engines.cfg: out of date", said.getvalue())


class TheModelAgrees(unittest.TestCase):
    """The flight model and the 3D model put the nose, the tail and the ground in the same places, within 2 cm."""

    @classmethod
    def setUpClass(cls):
        folder = make_package.AIRCRAFT / "common"
        cls.flight = cfg.read(folder / "config/flight_model.cfg", "flight_model.cfg")
        document = json.loads((folder / "model/Do328_LOD00.gltf").read_text(encoding="utf-8"))
        corners = [corner for triangle in reader.triangles(document, (folder / "model/Do328_LOD00.bin").read_bytes())
                   for corner in triangle]
        cls.low, cls.high = ([side(corner[axis] for corner in corners) for axis in range(3)] for side in (min, max))
        cls.datum = cls.flight.numbers("WEIGHT_AND_BALANCE", "reference_datum_position")

    def point(self, number):
        """(z, x, y) in metres from the model's origin of a contact point, and its travel at rest."""
        text = self.flight.hashmap("CONTACT_POINTS", "point.%d" % number)["Properties"]
        numbers = [float(part) for part in text.split(",")]
        return [(numbers[1 + axis] + self.datum[axis]) * FT for axis in range(3)], numbers[8] * FT

    def test_the_nose_and_the_tail(self):
        self.assertAlmostEqual(self.point(3)[0][0], self.high[2], delta=0.02)
        self.assertAlmostEqual(self.point(4)[0][0], self.low[2], delta=0.02)

    def test_the_wheels_stand_on_the_ground_when_the_legs_have_given(self):
        """The placeholder stands level, the aircraft of the photos lower at the nose: tests/legs_test.py."""
        for number, nearer in enumerate((package_values.NOSE_DOWN, 0, 0)):
            place, travel = self.point(number)
            self.assertAlmostEqual(place[2] + travel - nearer, self.low[1], delta=0.02)


# The simulator drops its whole lift model when these keys of its old flight model are not there (seen in 1.9.37.0).
OLD_KEYS = """
    lift_coef_pitch_rate lift_coef_daoa lift_coef_delta_elevator lift_coef_horizontal_incidence side_force_roll_rate
    side_force_yaw_rate side_force_delta_rudder pitch_moment_horizontal_incidence pitch_moment_delta_trim
    pitch_moment_pitch_damping pitch_moment_aoa_0 pitch_moment_daoa pitch_moment_flaps pitch_moment_gear
    pitch_moment_spoilers pitch_moment_delta_elevator_propwash pitch_moment_pitch_propwash roll_moment_slip_angle
    roll_moment_roll_damping roll_moment_yaw_rate roll_moment_spoilers roll_moment_delta_aileron
    roll_moment_delta_rudder roll_moment_delta_aileron_trim_scalar yaw_moment_slip_angle yaw_moment_roll
    yaw_moment_yaw_damping yaw_moment_yaw_propwash yaw_moment_delta_aileron yaw_moment_delta_rudder
    yaw_moment_delta_rudder_propwash yaw_moment_delta_rudder_trim_scalar lift_coef_mach_table
    lift_coef_delta_elevator_mach_table lift_coef_daoa_mach_table lift_coef_pitch_rate_mach_table
    lift_coef_horizontal_incidence_mach_table side_force_slip_angle_mach_table side_force_delta_rudder_mach_table
    side_force_yaw_rate_mach_table side_force_roll_rate_mach_table pitch_moment_aoa_table
    pitch_moment_delta_elevator_aoa_table pitch_moment_horizontal_incidence_aoa_table pitch_moment_daoa_aoa_table
    pitch_moment_pitch_alpha_table pitch_moment_delta_elevator_mach_table pitch_moment_daoa_mach_table
    pitch_moment_pitch_rate_mach_table pitch_moment_horizontal_incidence_mach_table pitch_moment_aoa_0_mach_table
    roll_moment_aoa_table roll_moment_slip_angle_aoa_table roll_moment_roll_rate_aoa_table
    roll_moment_delta_aileron_aoa_table roll_moment_slip_angle_mach_table roll_moment_delta_rudder_mach_table
    roll_moment_delta_aileron_mach_table roll_moment_yaw_rate_mach_table roll_moment_roll_rate_mach_table
    yaw_moment_aoa_table yaw_moment_slip_angle_aoa_table yaw_moment_yaw_rate_aoa_table
    yaw_moment_delta_rudder_aoa_table yaw_moment_slip_angle_mach_table yaw_moment_delta_rudder_mach_table
    yaw_moment_delta_aileron_mach_table yaw_moment_yaw_rate_mach_table yaw_moment_roll_rate_mach_table
    aileron_load_factor_effectiveness_table lift_coef_air_spoilers
"""


class WhatTheSimulatorNeeds(unittest.TestCase):
    """The aircraft flew only once these keys were in the file. They must be there, and must say nothing."""

    def test_the_keys_of_the_old_flight_model_are_there_and_neutral(self):
        flight = cfg.read(make_package.AIRCRAFT / "common/config/flight_model.cfg", "flight_model.cfg")
        for key in OLD_KEYS.split():
            with self.subTest(key=key):
                self.assertIn(flight.get("AERODYNAMICS", key), ("0", "0:0", "0:1"))


if __name__ == "__main__":
    unittest.main()

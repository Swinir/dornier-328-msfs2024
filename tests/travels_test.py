"""The control surfaces of the 3D model move as far as the data sheet says. Its parts are made in Blender, so the
travels are read from the sources in tools/blender/, and which end is which from data/model-behaviours.json."""
import ast
import json
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import datasheet  # noqa: E402

BLENDER = ROOT / "tools/blender"


def tree(file):
    return ast.parse((BLENDER / file).read_text(encoding="utf-8"))


def number(file, name):
    """What a file gives a name at its top, or one of several names in a line."""
    for line in tree(file).body:
        if isinstance(line, ast.Assign):
            names = [one.id for one in ast.walk(line.targets[0]) if isinstance(one, ast.Name)]
            if name in names:
                value = ast.literal_eval(line.value)
                return value[names.index(name)] if len(names) > 1 else value
    raise KeyError(name)


def asked(file):
    """The keys of the data sheet that a file reads."""
    return {call.args[0].value for call in ast.walk(tree(file)) if isinstance(call, ast.Call)
            and getattr(call.func, "id", "") == "get" and isinstance(call.args[0], ast.Constant)}


class Travels(unittest.TestCase):
    def test_ailerons(self):
        self.assertEqual([number("wing/ailerons.py", name) for name in ("UP", "DOWN")],
                         [datasheet.get("controls.aileron_" + way) for way in ("up", "down")])

    def test_elevator_and_rudder_take_theirs_from_the_data_sheet(self):
        self.assertLessEqual({"controls.elevator_up", "controls.elevator_down"}, asked("tail/elevator.py"))
        self.assertLessEqual({"controls.rudder_left", "controls.rudder_right"}, asked("tail/rudder.py"))

    def test_flaps_stand_at_each_place_of_the_lever(self):
        stops = [0] + [datasheet.get("controls.flaps_position_%d" % place) for place in (1, 2, 3)]
        self.assertEqual([list(turn) for turn in number("wing/flaps.py", "TURNS")],
                         [[100 * stop / stops[-1], stop] for stop in stops])

    def test_roll_spoiler(self):
        self.assertEqual(number("wing/spoilers.py", "OPEN")["ROLL"], datasheet.get("controls.roll_spoiler_max"))

    def test_nose_wheel(self):
        self.assertEqual(number("gear/nose_leg.py", "STEER"), datasheet.get("gear.nose_steering_tiller", "deg"))

    def test_elevator_tabs_go_down_as_far_as_the_trim_and_up_a_third_of_it(self):
        """The clip goes the same way up as down; its row of the behaviours takes only the part that there is."""
        travel = number("tail/elevator.py", "TAB_TRAVEL")
        up, down = (datasheet.get("controls.elevator_trim_" + way) for way in ("up", "down"))
        code = json.loads((ROOT / "data/model-behaviours.json").read_text(encoding="utf-8"))
        parts = code["animations"]["ELEVATOR_TRIM"]["code"].split()
        most, least = (50 / float(parts[parts.index(word) + 1]) for word in ("max", "min"))
        self.assertAlmostEqual(travel * most / 25, up)
        self.assertAlmostEqual(travel * least / 25, down, delta=0.01)


if __name__ == "__main__":
    unittest.main()

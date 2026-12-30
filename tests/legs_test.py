"""The wheels of the 3D model stand where flight_model.cfg has the ground: its legs, in tools/blender/gear/sizes.py."""
import ast
import json
import math
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIZES = (ROOT / "tools/blender/gear/sizes.py").read_text(encoding="utf-8")  # needs Blender's numpy to be imported
CONFIG = ROOT / "project/PackageSources/SimObjects/Airplanes/Do328-110/common/config/flight_model.cfg"
FT = 0.3048


def size(name):
    """The numbers that the file gives a name, or several names in one line."""
    for line in ast.parse(SIZES).body:
        if isinstance(line, ast.Assign):
            names = [one.id for one in ast.walk(line.targets[0]) if isinstance(one, ast.Name)]
            if name in names:
                value = ast.literal_eval(line.value)
                return value[names.index(name)] if len(names) > 1 else value
    raise KeyError(name)


def point(number):
    row = re.search(r"^point\.%d = .*?#Properties: ([^;]*)" % number, CONFIG.read_text(encoding="utf-8"), re.M)
    return [float(value) for value in row.group(1).split(",")]


def low(arm):
    """How far the main wheels stand below the arm's pivot; its length is from the axle's place in the file."""
    return math.hypot(0.440, 0.061) * math.sin(math.radians(arm))


class LegsTest(unittest.TestCase):
    def setUp(self):
        self.nose = (-size("NOSE_HANGING"), size("NOSE_PRESSED") - size("NOSE_HANGING"))
        self.main = (low(size("ARM_HANGING")) - low(size("ARM_PARKED")),
                     low(size("ARM_HANGING")) - low(size("ARM_PRESSED")))

    def test_legs_give_as_much_at_rest(self):
        self.assertAlmostEqual(point(0)[8] * FT, self.nose[0], delta=0.005)
        for side in (1, 2):
            self.assertAlmostEqual(point(side)[8] * FT, self.main[0], delta=0.005)

    def test_ground_slopes_as_under_the_model(self):
        """The axles' heights and those above the ground, all from photos, are in the same file."""
        nose, main = (point(number)[3] + point(number)[8] for number in (0, 1))
        self.assertAlmostEqual((nose - main) * FT, (-1.903 - 0.222) - (-1.917 - 0.270), delta=0.006)

    def test_animation_goes_as_far_as_the_spring(self):
        rows = json.loads((ROOT / "data/model-behaviours.json").read_text(encoding="utf-8"))["animations"]
        for number, name, travel in ((0, "GEAR_NOSE", self.nose), (1, "GEAR_LEFT", self.main),
                                     (2, "GEAR_RIGHT", self.main)):
            factor = float(re.search(r"max ([\d.]+) \*", rows[name]["code"]).group(1))
            self.assertAlmostEqual(factor, point(number)[8] * point(number)[9] * FT / travel[1], delta=0.03)


if __name__ == "__main__":
    unittest.main()

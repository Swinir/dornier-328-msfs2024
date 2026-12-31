"""The lamps of the guidance panel: what they read of our own flight guidance, and of the simulator until that runs."""
import ast
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from model import behaviours, controls  # noqa: E402

RUNS = "L:DO328_FGC_RUNS"


def modes():
    """The names of the panel's buttons, read without Blender."""
    tree = ast.parse((ROOT / "tools/blender/panels/guidance.py").read_text(encoding="utf-8"))
    row = next(one for one in tree.body if isinstance(one, ast.Assign) and one.targets[0].id == "MODES")
    return [name for name, _, _ in ast.literal_eval(row.value)]


def lit(code, values):
    """The result of the simulator's reverse Polish notation, for the few words that these codes use."""
    stack = []

    def run(words):
        while words:
            word = words.pop(0)
            if word == "if{":
                yes, no = block(words), []
                if words and words[0] == "els{":
                    words.pop(0)
                    no = block(words)
                run(yes if stack.pop() else no)
            elif word.startswith("("):
                stack.append(values.get(word[1:-1].split(",")[0], 0))
            elif word == "!":
                stack.append(int(not stack.pop()))
            elif word in ("==", "!="):
                second, first = stack.pop(), stack.pop()
                stack.append(int((first == second) == (word == "==")))
            else:
                stack.append(float(word))

    def block(words):
        end = words.index("}")
        inner, words[:end + 1] = words[:end], []
        return inner

    run(re.findall(r"\([^)]*\)|\S+", code))
    (result,) = stack
    return bool(result)


class Lamps(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        found = behaviours.lights(behaviours.load(), controls.load())
        cls.codes = {name: code for name, code in found.items() if re.match("LAMP_(AP|YD|CPL)_", name)}

    def shining(self, **values):
        given = {"L:DO328_" + name: value for name, value in values.items()}
        return {name.removeprefix("LAMP_") for name, code in self.codes.items() if lit(code, {RUNS: 1, **given})}

    def test_every_lamp_of_the_panel_has_a_row(self):
        wanted = {"LAMP_AP_" + name for name in modes()}
        wanted |= {"LAMP_%s_%s" % (name, side) for name in ("AP", "YD", "CPL") for side in "LR"}
        self.assertEqual(set(self.codes), wanted)

    def test_the_arrows(self):
        left = {"CPL_L"}
        self.assertEqual(self.shining(), left)
        self.assertEqual(self.shining(FGC_AP=1, FGC_YD=1), left | {"AP_L", "AP_R", "YD_L", "YD_R"})
        self.assertEqual(self.shining(FGC_AP=2, FGC_YD=1), left | {"YD_L", "YD_R"}, "a pilot holds TCS")
        self.assertEqual(self.shining(FGC_COUPLED=1), {"CPL_R"})
        self.assertEqual(self.shining(FGC_COUPLED=2), {"CPL_L", "CPL_R"})

    def test_the_bars_of_the_modes(self):
        for name in modes():
            variable = {"BANK": "FGC_LOW_BANK", "STBY": "FGC_STANDBY"}.get(name, "FGC_LAMP_" + name)
            self.assertEqual(self.shining(**{variable: 1}), {"CPL_L", "AP_" + name})

    def test_the_simulator_s_autopilot_counts_until_ours_runs(self):
        for name, variable in (("AP_L", "AUTOPILOT MASTER"), ("YD_R", "AUTOPILOT YAW DAMPER"),
                               ("AP_HDG", "AUTOPILOT HEADING LOCK"), ("AP_FLCH", "AUTOPILOT FLIGHT LEVEL CHANGE")):
            for runs in (0, 1):
                values = {RUNS: runs, "A:" + variable: 1}
                self.assertEqual(lit(self.codes["LAMP_" + name], values), not runs, name)
        self.assertTrue(lit(self.codes["LAMP_CPL_R"], {"L:DO328_CPL": 1}))
        self.assertFalse(lit(self.codes["LAMP_CPL_L"], {"L:DO328_CPL": 1}))


if __name__ == "__main__":
    unittest.main()

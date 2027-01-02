"""The autopilot's buttons and knobs: what a push or a click leaves in our variables and sends to the sim.

The code of data/cockpit-controls.json is run here by a small reader of the sim's reverse Polish notation that knows
only the words these rows use. What the sim itself does with it is for a flight to show.
"""
import html
import json
import math
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from model import controls  # noqa: E402

TWO = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b, "/": lambda a, b: a / b,
       "<=": lambda a, b: a <= b, ">": lambda a, b: a > b, "==": lambda a, b: a == b,
       "max": max, "min": min, "and": lambda a, b: bool(a) and bool(b)}
ONE = {"!": lambda a: not a, "dnor": lambda a: a % 360, "flr": math.floor, "ceil": math.ceil}


class Sim:
    """The variables, all 0 until set, and the events that were sent."""

    def __init__(self, **variables):
        self.variables, self.events = dict(variables), []

    def get(self, name):
        return self.variables.get(name, 0)

    def run(self, code, *stack):
        words, stack = re.findall(r"\([^)]*\)|\S+", code), list(stack)
        self.block(iter(words), stack, True)
        return stack

    def block(self, words, stack, live):
        took = False
        for word in words:
            if word == "}":
                return
            if word == "if{":
                took = bool(stack.pop()) if live else False
                self.block(words, stack, live and took)
            elif word == "els{":
                self.block(words, stack, live and not took)
            elif not live:
                continue
            elif word.startswith("(>K:"):
                self.events.append((word[4:-1], stack.pop()))
            elif word.startswith("(>L:"):
                self.variables[word[4:-1]] = stack.pop()
            elif word.startswith("("):
                stack.append(self.get(word[3:-1].split(",")[0]))
            elif word == "d":
                stack.append(stack[-1])
            elif word in TWO:
                right, left = stack.pop(), stack.pop()
                stack.append(TWO[word](left, right))
            elif word in ONE:
                stack.append(ONE[word](stack.pop()))
            else:
                stack.append(float(word))


TABLE = controls.load()
RUNS = "DO328_FGC_RUNS"   # 1 once the module's guidance flies the aircraft; until then the sim's autopilot does
BUTTONS = {"AP_HDG": "AP_PANEL_HEADING_HOLD", "AP_NAV": "AP_NAV1_HOLD", "AP_APP": "AP_APR_HOLD",
           "AP_BC": "AP_BC_HOLD", "AP_BANK": "AP_MAX_BANK_SET", "AP_STBY": "FLIGHT_LEVEL_CHANGE_OFF", "AP_FLCH": "FLIGHT_LEVEL_CHANGE",
           "AP_VS": "AP_PANEL_VS_HOLD", "AP_ALT": "AP_ALT_HOLD", "AP_VNAV": None, "AP_ENGAGE": "AP_MASTER",
           "YD_ENGAGE": "YAW_DAMPER_TOGGLE", "CPL": None}
MODES = ("AP_HDG", "AP_NAV", "AP_APP", "AP_BC", "AP_FLCH", "AP_VS", "AP_ALT")   # bring the flight director with them
OFF = ["AP_HDG_HOLD_OFF", "AP_NAV1_HOLD_OFF", "AP_APR_HOLD_OFF", "AP_BC_HOLD_OFF", "AP_ALT_HOLD_OFF", "AP_VS_OFF"]


def push(name, sim):
    """What a push of a button does."""
    row = TABLE["sim"][name]
    code = "(L:DO328_%s) ! (>L:DO328_%s) " % (name, name) + row["after"] if "toggle" in row else row["set"]
    sim.run(code)


def click(name, clicks, sim):
    """One step of an endless knob: the sim adds it to what `get` says and hands the sum to `set`."""
    row = TABLE["sim"][name]
    value, = sim.run(row.get("get", "(%s)" % row["variable"]))
    sim.run(row["set"], value + clicks * row.get("step", 1))


class ButtonsTest(unittest.TestCase):
    def test_a_push_counts_up_and_the_sim_s_autopilot_hears_it_only_until_ours_runs(self):
        for name, event in BUTTONS.items():
            before = ["TOGGLE_FLIGHT_DIRECTOR"] if name in MODES else OFF if name == "AP_STBY" else []
            with self.subTest(name):
                sim = Sim()
                push(name, sim)
                push(name, sim)
                self.assertEqual(sim.get("DO328_%s_PRESSED" % name), 2)
                self.assertEqual([sent for sent, _ in sim.events], (before + [event]) * 2 if event else [])
                sim = Sim(**{RUNS: 1})
                push(name, sim)
                self.assertEqual((sim.get("DO328_%s_PRESSED" % name), sim.events), (1, []))

    def test_a_mode_leaves_the_flight_director_on(self):
        sim = Sim(**{"AUTOPILOT FLIGHT DIRECTOR ACTIVE": 1})
        push("AP_HDG", sim)
        self.assertEqual([name for name, _ in sim.events], ["AP_PANEL_HEADING_HOLD"])

    def test_bank_changes_between_the_two_limits(self):
        for now in (0, 1):
            sim = Sim(**{"AUTOPILOT MAX BANK ID": now})
            push("AP_BANK", sim)
            self.assertEqual(sim.events, [("AP_MAX_BANK_SET", 1 - now)])

    def test_cpl_still_changes_the_coupled_side(self):
        sim = Sim()
        push("CPL", sim)
        self.assertEqual(sim.get("DO328_CPL"), 1)

    def test_both_wheels_count_one_disconnect_and_take_the_sim_s_autopilot_off(self):
        sim = Sim()
        push("AP_DISC_L", sim)
        push("AP_DISC_R", sim)
        self.assertEqual(sim.get("DO328_AP_DISC_PRESSED"), 2)
        self.assertEqual([name for name, _ in sim.events], ["AUTOPILOT_OFF"] * 2)
        sim = Sim(**{RUNS: 1})
        push("AP_DISC_L", sim)
        self.assertEqual(sim.events, [])

    def test_both_levers_count_one_go_around(self):
        sim = Sim()
        push("GA_L", sim)
        push("GA_R", sim)
        self.assertEqual(sim.get("DO328_GA_PRESSED"), 2)

    def test_the_trim_switch_on_a_wheel_trims_unless_its_breaker_is_out(self):
        for name in ("TRIM_L", "TRIM_R"):
            for position, events in ((0, ["ELEV_TRIM_UP"]), (1, []), (2, ["ELEV_TRIM_DN"])):
                sim = Sim()
                sim.run(TABLE["sim"][name]["set"], position)
                self.assertEqual(sim.get("DO328_" + name), position)
                self.assertEqual([sent for sent, _ in sim.events], events)
                sim = Sim(DO328_BREAKER_B09=1)
                sim.run(TABLE["sim"][name]["set"], position)
                self.assertEqual(sim.events, [])


class KnobsTest(unittest.TestCase):
    def test_each_side_has_its_own_heading_bug(self):
        sim = Sim(**{RUNS: 1, "DO328_HDG_BUG_L": 359, "DO328_HDG_BUG_R": 90})
        click("HDG_L", 1, sim)
        click("HDG_R", -1, sim)
        self.assertEqual((sim.get("DO328_HDG_BUG_L"), sim.get("DO328_HDG_BUG_R"), sim.events), (0, 89, []))

    def test_until_ours_runs_a_knob_steps_the_sim_s_bug_and_keeps_it(self):
        sim = Sim(**{"AUTOPILOT HEADING LOCK DIR": 120, "DO328_HDG_BUG_L": 5})
        click("HDG_L", 1, sim)
        self.assertEqual((sim.get("DO328_HDG_BUG_L"), sim.events), (121, [("HEADING_BUG_SET", 121)]))

    def test_a_push_sets_that_side_s_bug_to_the_heading(self):
        sim = Sim(**{RUNS: 1, "HEADING INDICATOR": 271, "DO328_HDG_BUG_L": 10})
        sim.run(TABLE["sim"]["HDG_R_PUSH"]["set"])
        self.assertEqual((sim.get("DO328_HDG_BUG_R"), sim.get("DO328_HDG_BUG_L"), sim.events), (271, 10, []))
        sim = Sim(**{"HEADING INDICATOR": 33})
        sim.run(TABLE["sim"]["HDG_L_PUSH"]["set"])
        self.assertEqual(sim.events, [("HEADING_BUG_SET", 33)])

    def altitude(self, start, clicks, left=0, right=0):
        sim = Sim(**{RUNS: 1, "DO328_ALT_SELECT": start, "DO328_MDA_SET_L": left, "DO328_MDA_SET_R": right})
        click("ALT_SELECT", clicks, sim)
        self.assertEqual(sim.events, [])
        return sim.get("DO328_ALT_SELECT")

    def test_the_altitude_steps_100_ft_without_a_minimum(self):
        self.assertEqual((self.altitude(5000, 1), self.altitude(5000, -1), self.altitude(0, -1)), (5100, 4900, 0))

    def test_it_steps_10_ft_up_to_1000_ft_above_a_set_minimum_descent_altitude(self):
        self.assertEqual((self.altitude(1200, 1, left=540), self.altitude(1540, -1, right=540)), (1210, 1530))
        self.assertEqual(self.altitude(1530, 1, left=540), 1540)

    def test_above_that_it_steps_to_the_next_whole_hundred(self):
        self.assertEqual(self.altitude(1540, 1, left=540), 1600)
        self.assertEqual(self.altitude(1700, -1, left=540), 1600)
        self.assertEqual(self.altitude(1600, -1, left=540), 1500)
        self.assertEqual(self.altitude(1540, -1, left=400), 1500)

    def test_the_speed_and_the_altitude_reach_the_sim_until_ours_runs(self):
        sim = Sim(**{"AUTOPILOT AIRSPEED HOLD VAR": 160, "AUTOPILOT ALTITUDE LOCK VAR": 5000})
        click("IAS_SELECT", 1, sim)
        click("ALT_SELECT", 1, sim)
        self.assertEqual(sim.events, [("AP_SPD_VAR_SET", 161), ("AP_ALT_VAR_SET_ENGLISH", 5100)])
        self.assertEqual((sim.get("DO328_IAS_SELECT"), sim.get("DO328_ALT_SELECT")), (161, 5100))
        sim = Sim(**{RUNS: 1, "DO328_IAS_SELECT": 0})
        click("IAS_SELECT", -1, sim)
        self.assertEqual((sim.get("DO328_IAS_SELECT"), sim.events), (0, []))

    def test_scrolling_up_on_the_pitch_wheel_lowers_the_nose(self):
        """NOSE DN is at the wheel's top (issue 137). The variable still counts up for nose up."""
        sim = Sim(**{"AUTOPILOT VERTICAL HOLD VAR": 500})
        click("PITCH_WHEEL", 1, sim)
        self.assertEqual((sim.get("DO328_PITCH_WHEEL"), sim.events), (-1, [("AP_VS_VAR_SET_ENGLISH", 400)]))
        sim = Sim(**{RUNS: 1})
        click("PITCH_WHEEL", -1, sim)
        click("PITCH_WHEEL", -1, sim)
        self.assertEqual((sim.get("DO328_PITCH_WHEEL"), sim.events), (2, []))

    def test_a_knob_of_our_own_starts_where_the_sim_s_selector_stands(self):
        knobs = [one for one in TABLE["controls"]
                 if one["clip"] in ("CTL_HDG_L", "CTL_HDG_R", "CTL_IAS_SELECT", "CTL_ALT_SELECT")]
        lines = controls.start(knobs, TABLE["sim"])
        code, = [html.unescape(hit[1]) for hit in map(re.compile(r'Once="True">(.*)</Update>').search, lines) if hit]
        sim = Sim(**{"AUTOPILOT HEADING LOCK DIR": 250, "AUTOPILOT AIRSPEED HOLD VAR": 170,
                     "AUTOPILOT ALTITUDE LOCK VAR": 4200})
        sim.run(code)
        self.assertEqual([sim.get("DO328_" + name) for name in ("HDG_BUG_L", "HDG_BUG_R", "IAS_SELECT", "ALT_SELECT")],
                         [250, 250, 170, 4200])


class ModelTest(unittest.TestCase):
    def test_the_wheels_and_levers_have_their_buttons(self):
        kinds = {one["clip"]: one["kind"] for one in TABLE["controls"]}
        for side in "LR":
            for name, kind in (("AP_DISC", "button"), ("TCS", "button"), ("TRIM", "switch"), ("GA", "button")):
                self.assertEqual(kinds.get("CTL_%s_%s" % (name, side)), kind, name + side)

    def test_tcs_is_1_only_while_it_is_held(self):
        text = "\n".join(controls.code(TABLE, ["CTL_TCS_L"])[1])
        self.assertIn("<ON_EVENT>1 (&gt;L:DO328_TCS_L) ", text)
        self.assertIn("<ON_RELEASE>0 (&gt;L:DO328_TCS_L)</ON_RELEASE>", text)

    def test_the_yokes_follow_the_autopilot_too(self):
        """Its servos pull on the crew's cables (AOM volume 2, PDF page 350), so its part must move the yokes."""
        rows = json.loads((ROOT / "data/model-behaviours.json").read_text(encoding="utf-8"))["animations"]
        flown = {"YOKE X POSITION WITH AP": 50, "YOKE Y POSITION WITH AP": 40}
        for name, level, now in (("CTL_YOKE_ROLL", 50, 75), ("CTL_YOKE_PITCH", 50, 30)):
            self.assertEqual(Sim().run(rows[name]["code"]), [level], name)
            self.assertEqual(Sim(**flown).run(rows[name]["code"]), [now], name)


if __name__ == "__main__":
    unittest.main()

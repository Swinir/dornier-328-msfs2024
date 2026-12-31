"""The cockpit's sounds: each alarm of the module has a file that sound.xml plays, and the controls click."""
import array
import math
import pathlib
import re
import sys
import unittest
import wave
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import make_sounds  # noqa: E402
from model import controls  # noqa: E402

PRESET = ROOT / "project/PackageSources/SimObjects/Airplanes/Do328-110/presets/swinir/passenger/sound"
CLICKS = {"SWITCH": "do328_click_switch", "BUTTON": "do328_click_button", "KNOB": "do328_click_knob"}


# asked for by systems/sim/src/calls.rs, but nobody has made or recorded them yet: docs/ARCHITECTURE.md
UNRECORDED = {"DO328_SOUND_CALL_CHIME", "DO328_SOUND_CABIN_CHIME", "DO328_SOUND_GROUND_CALL"}


def published():
    """The sound variables that systems/sim/src writes."""
    names = set()
    for path in (ROOT / "systems/sim/src").rglob("*.rs"):
        if not path.name.startswith("tests"):
            names.update(re.findall(r'"(SOUND_[A-Z_]+)"', path.read_text(encoding="utf-8")))
    return {"DO328_" + name for name in names}


def sounds():
    return ET.parse(PRESET / "sound.xml").getroot().findall("SimVarSounds/Sound")


def samples(path):
    with wave.open(str(path)) as file:
        data = array.array("h", file.readframes(file.getnframes()))
        if sys.byteorder == "big":
            data.byteswap()
        return data[::file.getnchannels()], file.getframerate(), file.getsampwidth()


def strength(data, rate, hertz, start, seconds=0.1):
    """How loud the tone of `hertz` is in the `seconds` from `start` on, as the height of its wave."""
    part = data[round(start * rate):round((start + seconds) * rate)]
    turns = [2 * math.pi * hertz * number / rate for number in range(len(part))]
    return 2 / len(part) * math.hypot(sum(v * math.sin(t) for v, t in zip(part, turns)),
                                      sum(v * math.cos(t) for v, t in zip(part, turns)))


class Alarms(unittest.TestCase):
    def test_the_single_chime_is_one_fading_beep_of_809_hz(self):
        data, rate, _ = samples(PRESET / "do328_single_chime.wav")
        first = strength(data, rate, 809, 0.02)
        self.assertGreater(first, 5000)
        self.assertGreater(strength(data, rate, 3 * 809, 0.02), 0.7 * first)
        self.assertLess(strength(data, rate, 809, 0.45), 0.7 * first)

    def test_the_triple_chime_is_three_pairs_of_beeps_of_912_hz(self):
        data, rate, _ = samples(PRESET / "do328_triple_chime.wav")
        for start in (0.0, 0.47, 1.255, 1.725, 2.51, 2.98):
            first = strength(data, rate, 912, start + 0.02)
            self.assertGreater(first, 5000, start)
            self.assertGreater(strength(data, rate, 3 * 912, start + 0.02), 0.7 * first, start)
            self.assertLess(strength(data, rate, 912, start + 0.35), 0.7 * first, start)
        for start in (0.95, 2.20):
            self.assertLess(max(map(abs, data[round(start * rate):round((start + 0.29) * rate)])), 200, start)

    def test_every_alarm_of_the_module_is_played_once(self):
        played = [sound.get("LocalVar") for sound in sounds() if "CLICK" not in sound.get("LocalVar")]
        self.assertLessEqual(UNRECORDED, published())
        self.assertEqual(sorted(played), sorted(published() - UNRECORDED))
        self.assertGreaterEqual(len(played), 8)

    def test_each_entry_plays_a_wav_file_of_its_own_in_a_slot_of_the_sim(self):
        for sound in sounds():
            self.assertEqual(sound.get("WwiseData"), "false")
            self.assertRegex(sound.get("WwiseEvent"), r"^custom_(warning_cockpit_)?sound_(0[1-9]|1[0-2])$")
            self.assertTrue((PRESET / (sound.get("FileName") + ".wav")).is_file(), sound.get("FileName"))
        slots = [sound.get("WwiseEvent") for sound in sounds()]
        self.assertEqual(len(slots), len(set(slots)))

    def test_what_lasts_is_looped_while_its_variable_is_1_and_a_chime_is_played_once(self):
        for sound in sounds():
            if "CLICK" in sound.get("LocalVar"):
                self.assertEqual((sound.get("Continuous"), sound.find("Range")), ("false", None))
                continue
            self.assertEqual(sound.find("Range").get("LowerBound"), "0.5")
            self.assertEqual(sound.get("Continuous"), "false" if "CHIME" in sound.get("LocalVar") else "true")

    def test_the_chimes_fit_the_time_that_the_module_gives_them(self):
        text = (ROOT / "systems/core/src/warnings/sounds.rs").read_text(encoding="utf-8")
        for name, constant in (("do328_triple_chime", "TRIPLE"), ("do328_single_chime", "SINGLE")):
            data, rate, _ = samples(PRESET / (name + ".wav"))
            self.assertAlmostEqual(len(data) / rate, float(re.search("const %s: f64 = ([0-9.]+);" % constant, text)[1]),
                                   delta=0.01)

    def test_the_files_are_what_the_tool_writes(self):
        for name, data in make_sounds.alarms().items():
            written, rate, width = samples(PRESET / (name + ".wav"))
            self.assertEqual((rate, width, len(written)), (make_sounds.RATE, 2, len(data)), name)
            self.assertLessEqual(max(abs(a - b) for a, b in zip(written, data)), 1, name)

    def test_no_alarm_is_silent_clipped_or_clicks_where_it_loops(self):
        for name, data in make_sounds.alarms().items():
            rms = math.sqrt(sum(value * value for value in data) / len(data))
            self.assertGreater(rms, 1500, name)
            self.assertLess(max(map(abs, data)), 32000, name)
            self.assertLess(abs(data[0] - data[-1]), 2000, name)

    def test_every_sound_file_of_the_project_is_ours_or_listed_with_its_licence(self):
        licence = (PRESET / "LICENSE.txt").read_text(encoding="utf-8")
        ours = set(make_sounds.alarms())
        for path in (ROOT / "project").rglob("*"):
            if path.suffix.lower() in (".wav", ".pck", ".bnk", ".wem"):
                self.assertTrue(path.stem in ours or path.name in licence, path.name)


class Clicks(unittest.TestCase):
    def test_a_click_turns_over_its_sounds_variable(self):
        table = controls.load()
        for kind, sound in (("switch", "SWITCH"), ("button", "BUTTON"), ("guard", "SWITCH"), ("endless", "KNOB")):
            control = next(one for one in table["controls"]
                           if one["kind"] == kind and not (kind == "endless" and one["positions"]))
            text = "\n".join(controls.component(control, table["sim"]) + controls.settings(control, table["sim"]))
            self.assertIn("(L:DO328_CLICK_%s) ! (&gt;L:DO328_CLICK_%s)" % (sound, sound), text, control["clip"])

    def test_what_moves_smoothly_is_silent(self):
        table = controls.load()
        for control in table["controls"]:
            if control["kind"] == "lever" or (control["kind"] == "knob" and not control["positions"]):
                text = "\n".join(controls.settings(control, table["sim"]))
                self.assertNotIn("DO328_CLICK", text, control["clip"])

    def test_each_click_has_its_sound(self):
        played = {sound.get("LocalVar"): sound.get("FileName") for sound in sounds()}
        for kind, name in CLICKS.items():
            self.assertEqual(played["DO328_CLICK_" + kind], name)
            data, rate, width = samples(PRESET / (name + ".wav"))
            self.assertEqual(width, 2)
            loud = next(at for at, value in enumerate(data) if abs(value) > max(map(abs, data)) * 0.05)
            self.assertLess(loud / rate, 0.01, name + " starts late")


if __name__ == "__main__":
    unittest.main()

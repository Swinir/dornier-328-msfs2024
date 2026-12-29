"""tools/cfg.py reads the simulator's .cfg format: what it accepts, what it gives back and what it reports.

The fixtures are our own short texts. The odd cases repeat forms seen in the SDK's sample aircraft."""
import pathlib
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402

PLAIN = """\
; a comment on its own line
// and one in the other style
[VERSION]
major = 1
minor = 0

[General]
atc_model = "TT:ATCCOM.AC_MODEL_D328.0.text" ; a comment after a value
icao_engine_count = 2 // a comment in the other style
Category = "airplane"
empty =
wing_span=68.83

[FLTSIM.0]
title = "Swinir Do 328-110"
targeted_specializations = COF-PCC, FEF-PLN

[FLTSIM.1]
title = "Swinir Do 328-110 cargo"
"""


class Reading(unittest.TestCase):
    def setUp(self):
        self.config = cfg.parse(PLAIN, "aircraft.cfg")

    def test_a_plain_file_has_no_problems(self):
        self.assertEqual(self.config.problems, [])

    def test_sections_keep_their_order_spelling_and_line(self):
        self.assertEqual([section.name for section in self.config.sections],
                         ["VERSION", "General", "FLTSIM.0", "FLTSIM.1"])
        self.assertEqual(self.config.section("general").line, 7)

    def test_names_are_compared_without_regard_to_case(self):
        self.assertEqual(self.config.get("GENERAL", "category"), "airplane")
        self.assertEqual(self.config.get("general", "CATEGORY"), "airplane")
        self.assertTrue(self.config.has("fltsim.0"))
        self.assertTrue(self.config.has("fltsim.0", "TITLE"))
        self.assertEqual(self.config.section("general").entry("category").key, "Category")

    def test_what_is_not_there(self):
        self.assertIsNone(self.config.section("ENGINE"))
        self.assertIsNone(self.config.get("GENERAL", "nothing"))
        self.assertEqual(self.config.get("ENGINE", "nothing", "a default"), "a default")
        self.assertIsNone(self.config.number("GENERAL", "nothing"))
        self.assertEqual(self.config.list("GENERAL", "nothing"), [])
        self.assertFalse(self.config.has("GENERAL", "nothing"))
        self.assertFalse(self.config.has("ENGINE"))

    def test_comments_and_quotes_are_taken_off_a_value(self):
        self.assertEqual(self.config.get("General", "atc_model"), "TT:ATCCOM.AC_MODEL_D328.0.text")
        self.assertEqual(self.config.get("General", "icao_engine_count"), "2")
        self.assertEqual(self.config.get("General", "empty"), "")
        self.assertEqual(self.config.section("General").entry("atc_model").value,
                         '"TT:ATCCOM.AC_MODEL_D328.0.text"')

    def test_numbers(self):
        self.assertEqual(self.config.number("General", "icao_engine_count"), 2)
        self.assertIsInstance(self.config.number("General", "icao_engine_count"), int)
        self.assertEqual(self.config.number("General", "wing_span"), 68.83)
        with self.assertRaises(ValueError) as error:
            self.config.number("General", "Category")
        self.assertIn("aircraft.cfg:10: [General] Category", str(error.exception))

    def test_lines_are_kept(self):
        self.assertEqual(self.config.line("General", "icao_engine_count"), 9)
        self.assertEqual(self.config.line("FLTSIM.1", "title"), 19)
        self.assertIsNone(self.config.line("General", "nothing"))

    def test_lists(self):
        self.assertEqual(self.config.list("FLTSIM.0", "targeted_specializations"), ["COF-PCC", "FEF-PLN"])
        self.assertEqual(self.config.list("General", "empty"), [])

    def test_numbered_sections(self):
        found = self.config.numbered_sections("fltsim")
        self.assertEqual([(number, section.name) for number, section in found], [(0, "FLTSIM.0"), (1, "FLTSIM.1")])


VALUES = """\
[CONTACT_POINTS]
point.10 = 1, -3.5, 0, -6.1
point.0 = 1, 20.5, 0, -6.2, 1600
point.1 = 1, -3.5, -5.3, -6.1
pointless = 4
max_number_of_points = 3

[WEIGHT_AND_BALANCE]
reference_datum_position = 12.5, 0, -1.25
station_load.0 = 170, 18.0, -1.5, 2.0, "Pilot, left seat", 1
station_load.1 = 170, 18.0, 1.5, 2.0, TT:STATION.COPILOT, 2

[PROPELLER]
prop_efficiency_table = 0:1.0, 0.5:0.9 ,1:-0.25
legacy_table = 0:0:0.9, 10:2:9.2

[LIGHTS]
lightdef.0 = Type:1 #Index:0 #LocalPosition:-1.1,-0.65,14 #EffectFile:LIGHT_Beacon
lightdef.1 = Type: 3 # Index: 1 # Title:

[VCockpit01]
htmlgauge00 = Swinir/Do328/PFD.html?Index=1, 0, 0, 1024, 768
htmlgauge01 = Swinir/Do328/MFD.html, 0, 0, 1024, 768
"""


class Values(unittest.TestCase):
    def setUp(self):
        self.config = cfg.parse(VALUES, "values.cfg")
        self.assertEqual(self.config.problems, [])

    def test_numbered_entries_come_in_the_order_of_their_numbers(self):
        points = self.config.numbered("contact_points", "POINT")
        self.assertEqual([number for number, _ in points], [0, 1, 10])
        self.assertEqual(points[0][1], "1, 20.5, 0, -6.2, 1600")
        self.assertEqual(self.config.numbered("CONTACT_POINTS", "nothing"), [])
        self.assertEqual(self.config.numbered("NOTHING", "point"), [])

    def test_numbered_entries_without_a_dot(self):
        gauges = self.config.numbered("VCockpit01", "htmlgauge")
        self.assertEqual([number for number, _ in gauges], [0, 1])
        self.assertEqual([number for number, _ in self.config.numbered_sections("VCockpit")], [1])

    def test_a_list_of_numbers(self):
        self.assertEqual(self.config.numbers("WEIGHT_AND_BALANCE", "reference_datum_position"), [12.5, 0, -1.25])
        self.assertEqual(self.config.numbers("WEIGHT_AND_BALANCE", "nothing"), [])
        with self.assertRaises(ValueError):
            self.config.numbers("WEIGHT_AND_BALANCE", "station_load.0")

    def test_a_comma_inside_quotes_does_not_split(self):
        self.assertEqual(self.config.list("WEIGHT_AND_BALANCE", "station_load.0"),
                         ["170", "18.0", "-1.5", "2.0", "Pilot, left seat", "1"])
        self.assertEqual(self.config.list("WEIGHT_AND_BALANCE", "station_load.1")[4], "TT:STATION.COPILOT")

    def test_tables(self):
        self.assertEqual(self.config.table("PROPELLER", "prop_efficiency_table"), [(0, 1.0), (0.5, 0.9), (1, -0.25)])
        self.assertEqual(self.config.table("PROPELLER", "legacy_table"), [(0, 0, 0.9), (10, 2, 9.2)])
        self.assertEqual(self.config.table("PROPELLER", "nothing"), [])
        with self.assertRaises(ValueError) as error:
            self.config.table("LIGHTS", "lightdef.0")
        self.assertIn("values.cfg:18: [LIGHTS] lightdef.0", str(error.exception))

    def test_hash_maps(self):
        self.assertEqual(self.config.hashmap("LIGHTS", "lightdef.0"),
                         {"Type": "1", "Index": "0", "LocalPosition": "-1.1,-0.65,14", "EffectFile": "LIGHT_Beacon"})
        self.assertEqual(self.config.hashmap("LIGHTS", "lightdef.1"), {"Type": "3", "Index": "1", "Title": ""})
        self.assertEqual(self.config.hashmap("LIGHTS", "nothing"), {})


class OddCases(unittest.TestCase):
    """Forms the SDK's sample aircraft uses, each written here in our own words."""

    def one(self, line):
        config = cfg.parse("[S]\n" + line + "\n", "odd.cfg")
        self.assertEqual(config.problems, [])
        return config

    def test_a_comment_after_a_section_name(self):
        config = cfg.parse("[OBJ_EA1_FUSELAGE.0]; the left nacelle\nlength = 4\n", "odd.cfg")
        self.assertEqual(config.problems, [])
        self.assertEqual(config.number("obj_ea1_fuselage.0", "length"), 4)

    def test_a_quote_inside_a_comment_is_not_a_quote(self):
        config = self.one('attachment = "Parts\\Nose\\model\\nose.xml" ; was "Parts/Old.xml" ; or ../Other"')
        self.assertEqual(config.get("S", "attachment"), "Parts\\Nose\\model\\nose.xml")

    def test_comment_signs_inside_quotes_stay(self):
        config = self.one('param.0 = "registration_colour;#cccccc // not a comment" ; a comment')
        self.assertEqual(config.get("S", "param.0"), "registration_colour;#cccccc // not a comment")

    def test_a_hash_is_not_a_comment(self):
        config = self.one("interactionfile.0 = FilePath: Presets\\Seat\\Belt "
                          "# Param: FASTEN:Belt_On , UNFASTEN:Belt_Off")
        self.assertEqual(config.hashmap("S", "interactionFile.0"),
                         {"FilePath": "Presets\\Seat\\Belt", "Param": "FASTEN:Belt_On , UNFASTEN:Belt_Off"})

    def test_quotes_in_the_middle_of_a_value(self):
        config = self.one('editable_color.0 = color: 10, 20, 30 # materials: "nose:PAINT_01", "tail:PAINT_01"')
        found = config.hashmap("S", "editable_color.0")
        self.assertEqual(found["color"], "10, 20, 30")
        self.assertEqual(cfg.split(found["materials"]), ['"nose:PAINT_01"', '"tail:PAINT_01"'])
        self.assertEqual(config.get("S", "editable_color.0"),
                         'color: 10, 20, 30 # materials: "nose:PAINT_01", "tail:PAINT_01"')

    def test_a_hash_inside_quotes_does_not_split(self):
        config = self.one('param.0 = "registration_colour,#cccccc"')
        self.assertEqual(config.list("S", "param.0"), ["registration_colour,#cccccc"])
        self.assertEqual(cfg.split('colour:"#cccccc" #size:2', "#"), ['colour:"#cccccc"', "size:2"])

    def test_backslashes_and_apostrophes_are_plain_characters(self):
        config = self.one('behavior_parameter.1 = "CIRCUIT_ID,\'PFD\'_n"\nroot = "SimObjects\\Airplanes\\Do328-110\\"')
        self.assertEqual(config.get("S", "behavior_parameter.1"), "CIRCUIT_ID,'PFD'_n")
        self.assertEqual(config.get("S", "root"), "SimObjects\\Airplanes\\Do328-110\\")

    def test_an_equals_sign_in_a_value_or_a_comment(self):
        config = self.one("engine_type = 5 ; 0=Piston, 5=Turboprop\n"
                          "painting00 = Reg/Reg.html?font_color=[colour], 0, 0")
        self.assertEqual(config.number("S", "engine_type"), 5)
        self.assertEqual(config.list("S", "painting00")[0], "Reg/Reg.html?font_color=[colour]")

    def test_spaces_in_names_and_around_everything(self):
        config = cfg.parse("  [REFERENCE SPEEDS]  \n\tflaps_up_stall_speed\t=\t 95 \n[ Padded ]\n", "odd.cfg")
        self.assertEqual(config.problems, [])
        self.assertEqual(config.number("reference speeds", "flaps_up_stall_speed"), 95)
        self.assertTrue(config.has("padded"))

    def test_windows_line_ends(self):
        config = cfg.parse("[VERSION]\r\nmajor = 1\r\n\r\n[models]\r\nnormal=\r\n", "odd.cfg")
        self.assertEqual(config.problems, [])
        self.assertEqual(config.number("VERSION", "major"), 1)
        self.assertEqual(config.get("models", "normal"), "")
        self.assertEqual(config.line("models", "normal"), 5)

    def test_numbers_as_the_sim_writes_them(self):
        config = self.one("a = 04.5\nb = -.5\nc = 1e-3\nd = +7\ne = \"12\"")
        self.assertEqual([config.number("S", key) for key in "abcde"], [4.5, -0.5, 0.001, 7, 12])


class Problems(unittest.TestCase):
    def problems(self, text):
        return cfg.parse(text, "bad.cfg").problems

    def test_a_section_twice(self):
        config = cfg.parse("[GENERAL]\na = 1\n[FUEL]\n[general]\nb = 2\n", "bad.cfg")
        self.assertEqual(config.problems, ["bad.cfg:4: section [general] is already on line 1"])
        self.assertEqual(len(config.sections), 3)
        self.assertEqual(config.get("GENERAL", "a"), "1")

    def test_a_key_twice(self):
        config = cfg.parse("[GENERAL]\nTitle = one\nb = 2\ntitle = two\n", "bad.cfg")
        self.assertEqual(config.problems, ["bad.cfg:4: [GENERAL] title is already on line 2"])
        self.assertEqual(config.get("GENERAL", "title"), "one")

    def test_the_same_key_in_two_sections_is_fine(self):
        self.assertEqual(self.problems("[A]\nx = 1\n[B]\nx = 2\n"), [])

    def test_a_line_that_is_nothing(self):
        self.assertEqual(self.problems("[A]\njust words\n"),
                         ["bad.cfg:2: [A] 'just words' is not a [section], a key = value or a comment"])

    def test_a_key_before_any_section(self):
        self.assertEqual(self.problems("major = 1\n[A]\n"), ["bad.cfg:1: major is before the first [section]"])

    def test_a_quote_left_open(self):
        self.assertEqual(self.problems('[A]\ntitle = "Do 328 ; the name\n'),
                         ["bad.cfg:2: [A] title: a quote is not closed"])

    def test_a_broken_section_line(self):
        self.assertEqual(self.problems("[A\nx = 1\n"), ["bad.cfg:1: '[A' is not a [section]"])
        self.assertEqual(self.problems("[A] x = 1\n"), ["bad.cfg:1: '[A] x = 1' is not a [section]"])
        self.assertEqual(self.problems("[]\n"), ["bad.cfg:1: '[]' is not a [section]"])

    def test_a_value_without_a_key(self):
        self.assertEqual(self.problems("[A]\n= 4\n"), ["bad.cfg:2: [A] '= 4' has no key"])


class Files(unittest.TestCase):
    def read(self, data, name=None):
        with tempfile.TemporaryDirectory() as temp:
            path = pathlib.Path(temp) / "engines.cfg"
            path.write_bytes(data)
            return cfg.read(path, name)

    def test_a_file_is_read_and_named(self):
        config = self.read("[VERSION]\nmajor = 1 ; d\u00e9faut\n[VERSION]\n".encode("utf-8"), "project/engines.cfg")
        self.assertEqual(config.number("VERSION", "major"), 1)
        self.assertEqual(config.problems, ["project/engines.cfg:3: section [VERSION] is already on line 1"])

    def test_the_name_is_the_path_when_none_is_given(self):
        self.assertTrue(self.read(b"[A]\n").name.endswith("engines.cfg"))

    def test_a_byte_order_mark_is_a_problem(self):
        config = self.read(b"\xef\xbb\xbf[VERSION]\nmajor = 1\n", "engines.cfg")
        self.assertEqual(config.number("VERSION", "major"), 1)
        self.assertEqual(config.problems,
                         ["engines.cfg:1: starts with a byte order mark: save it as UTF-8 without one"])

    def test_bytes_that_are_not_utf8_are_a_problem(self):
        config = self.read(b"[VERSION]\nmajor = 1 ; d\xe9faut\n", "engines.cfg")
        self.assertEqual(config.number("VERSION", "major"), 1)
        self.assertEqual(config.problems, ["engines.cfg:2: is not UTF-8"])


class Pieces(unittest.TestCase):
    def test_split(self):
        self.assertEqual(cfg.split("a, b ,c"), ["a", "b", "c"])
        self.assertEqual(cfg.split(""), [])
        self.assertEqual(cfg.split("a,,b,"), ["a", "", "b", ""])
        self.assertEqual(cfg.split('"a,b", c'), ['"a,b"', "c"])

    def test_unquote(self):
        self.assertEqual(cfg.unquote('"Do 328"'), "Do 328")
        self.assertEqual(cfg.unquote('"a", "b"'), '"a", "b"')
        self.assertEqual(cfg.unquote('"'), '"')
        self.assertEqual(cfg.unquote("plain"), "plain")

    def test_number(self):
        self.assertEqual(cfg.number("12"), 12)
        self.assertEqual(cfg.number(" 12.50 "), 12.5)
        for text in ("", "true", "1,2", "nan", "inf", "0x10", "1_000"):
            with self.assertRaises(ValueError, msg=text):
                cfg.number(text)


if __name__ == "__main__":
    unittest.main()

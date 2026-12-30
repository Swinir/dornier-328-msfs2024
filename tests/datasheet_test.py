"""The data sheet (data/do328-110.json) is well formed, its reader converts units, and docs/AIRCRAFT.md is what
tools/make_aircraft_doc.py writes from it now."""
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import datasheet  # noqa: E402
import make_aircraft_doc  # noqa: E402

GOOD = {"sources": {"book": {"title": "A book", "url": "https://example.org"}},
        "values": {"geometry.wingspan": {"value": 20.0, "unit": "m", "source": "book", "confidence": "secondary"}}}


class Shape(unittest.TestCase):
    def test_the_data_sheet_is_well_formed(self):
        self.assertEqual(datasheet.problems(datasheet.load()), [])

    def test_a_good_sheet_has_no_problems(self):
        self.assertEqual(datasheet.problems(GOOD), [])

    def test_each_fault_is_named(self):
        def broken(**changes):
            entry = dict(GOOD["values"]["geometry.wingspan"], **changes)
            return " ".join(datasheet.problems({"sources": GOOD["sources"], "values": {"geometry.wingspan": entry}}))
        self.assertIn("not listed", broken(source="nowhere"))
        self.assertIn("confidence must be", broken(confidence="sure"))
        self.assertIn("does not say how", broken(confidence="estimate"))
        self.assertEqual(broken(confidence="estimate", how="scaled from a drawing"), "")
        self.assertIn("'also' entry", broken(also=[{"value": 1}]))
        self.assertIn("group.item", " ".join(datasheet.problems(
            {"sources": GOOD["sources"], "values": {"wingspan": GOOD["values"]["geometry.wingspan"]}})))

    def test_operators_and_references_are_complete(self):
        sheet = datasheet.load()
        for operator in sheet["operators"]:
            self.assertEqual(sorted(operator), ["country", "name", "note", "source", "years"])
            self.assertIn(operator["source"], sheet["sources"])
        for reference in sheet["references"]:
            self.assertTrue(reference["what"] and reference["url"].startswith("https://"), reference)

    def test_what_is_known_of_the_jet_alone_says_so(self):
        sheet = datasheet.load()
        jets = {name: entry for name, entry in sheet["values"].items() if entry.get("source") == "training-22-jet"}
        self.assertGreater(len(jets), 10)
        for name, entry in jets.items():
            self.assertEqual(entry["confidence"], "secondary", name)
            self.assertIn("jet only", entry["note"].lower(), name)

    def test_the_autopilots_limits_agree_with_each_other(self):
        def get(name, unit):
            return datasheet.get("autopilot." + name, unit)
        self.assertLess(get("bank_heading_low", "deg"), get("bank_heading", "deg"))
        self.assertLess(get("bank_heading", "deg"), get("bank_max", "deg"))
        self.assertLess(get("heading_hold_bank", "deg"), get("roll_hold_bank_min", "deg"))
        self.assertAlmostEqual(get("min_height_ils", "ft"), 80, places=6)
        self.assertAlmostEqual(get("depth_below_mda_max", "ft"), 50, places=6)
        self.assertAlmostEqual(get("min_height_other", "ft"), 500, places=6)
        self.assertGreater(get("min_height_ils_one_attitude", "ft"), get("min_height_ils", "ft"))
        self.assertGreater(get("min_height_other_one_attitude", "ft"), get("min_height_other", "ft"))


class Reading(unittest.TestCase):
    def test_units_convert(self):
        self.assertAlmostEqual(datasheet.get("geometry.wingspan", "ft", GOOD), 65.6168, places=3)
        self.assertEqual(datasheet.get("geometry.wingspan", sheet=GOOD), 20.0)
        self.assertAlmostEqual(datasheet.convert(1000, "kg", "lb"), 2204.62, places=2)
        self.assertAlmostEqual(datasheet.convert(620, "km/h", "kt"), 334.77, places=2)

    def test_what_is_not_there_is_an_error(self):
        with self.assertRaises(KeyError):
            datasheet.get("geometry.tail", sheet=GOOD)
        with self.assertRaises(ValueError):
            datasheet.get("geometry.wingspan", "kg", GOOD)


class Page(unittest.TestCase):
    def test_the_page_is_up_to_date(self):
        self.assertEqual(make_aircraft_doc.main(["--check"]), 0, "run python tools/make_aircraft_doc.py")

    def test_a_row_shows_both_units_and_the_other_sources(self):
        entry = dict(GOOD["values"]["geometry.wingspan"], also=[{"value": 21.0, "source": "book"}])
        row = make_aircraft_doc.row("geometry.wingspan", entry, GOOD["sources"])
        self.assertIn("20 m (65.6 ft)", row)
        self.assertIn("21 m according to `book`.", row)
        self.assertIn("| `book` |", row)

    def test_text_has_no_unit_and_cannot_break_the_table(self):
        entry = dict(GOOD["values"]["geometry.wingspan"], value="High | wing", unit="text", note="a | b")
        row = make_aircraft_doc.row("geometry.wing", entry, GOOD["sources"])
        self.assertIn("| High / wing | secondary |", row)
        self.assertIn("| a / b |", row)
        self.assertEqual(row.count("|"), 6)

    def test_operators_and_references_are_listed(self):
        sheet = dict(GOOD, references=[{"what": "A drawing", "url": "https://example.org/a_(b).svg"}], operators=[
            {"name": "An airline", "country": "Chile", "years": "1999", "note": "Two | three.", "source": "book"}])
        text = make_aircraft_doc.page(sheet)
        self.assertIn("| An airline | Chile | 1999 | Two / three. | `book` |", text)
        self.assertIn("- [A drawing](<https://example.org/a_(b).svg>)", text)


class SpeedCard(unittest.TestCase):
    def test_the_cockpit_s_card_shows_limits_of_the_data_sheet_in_its_units(self):
        """The card says KIAS and M; its script only runs in Blender, so its text is read here."""
        script = (ROOT / "tools" / "blender" / "cockpit" / "cards.py").read_text(encoding="utf-8")
        names = re.findall(r'fact\("([^"]+)"\)', script)
        self.assertGreater(len(names), 8)
        for name in names:
            entry = datasheet.load()["values"][name]
            self.assertIn(entry["unit"], ("kt", "mach"), name)
            self.assertEqual(entry["value"] < 1, entry["unit"] == "mach", name)


if __name__ == "__main__":
    unittest.main()

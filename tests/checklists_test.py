"""data/checklists.json holds together with the cockpit's controls, and becomes the sim's checklist files.

tools/check_checklists.py says what is wrong with the data, tools/package_checklists.py writes the files. What the
EFB does with them only the sim can show."""
import pathlib
import sys
import unittest
import xml.etree.ElementTree

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import check_checklists  # noqa: E402
import make_package  # noqa: E402
import package_checklists  # noqa: E402
from model import behaviours, controls  # noqa: E402

CONTROLS = {"about": "", "controls": [
    {"clip": "CTL_SELECTOR", "kind": "knob", "positions": [["START", 0.0], ["OFF", 50.0], ["VENT", 100.0]]},
    {"clip": "CTL_POWER", "kind": "lever", "positions": [["REV", 0.0], ["GI", 24.0], ["MAX", 100.0]]},
    {"clip": "CTL_TIE", "kind": "button", "positions": []},
    {"clip": "CTL_TEST", "kind": "button", "positions": []},
    {"clip": "CTL_TRIM", "kind": "endless", "positions": []}],
    "sim": {"POWER": {"variable": "L:DO328_POWER", "set": "(>L:DO328_POWER)", "type": "PERCENT"},
            "TIE": {"toggle": ["LEVEL"], "else": ["BAR"]}}}


def data(*items, step="PREFLIGHT_GATE", views=("SELECTOR", "POWER", "TIE", "TEST", "TRIM")):
    return {"about": "", "views": {name: "Overhead" for name in views},
            "pages": [{"step": step, "page": "First page", "items": list(items)}]}


def item(*test, **more):
    return dict({"item": "Item", "state": "STATE", "test": [list(one) for one in test]}, **more)


def found(*items, **more):
    return "\n".join(check_checklists.problems(data(*items, **more), CONTROLS))


class Check(unittest.TestCase):
    def test_the_projects_lists_have_no_problem(self):
        self.assertEqual(check_checklists.problems(), [])

    def test_a_good_page_has_none(self):
        good = found(item(("SELECTOR", 2)), item(("POWER", "GI")), item(("TIE", 1)),
                     item(("A:LIGHT NAV, bool", 1)), item(("L:DO328_VOLTS, volts", {"above": 22})), item())
        self.assertEqual(good, "")

    def test_a_control_that_the_cockpit_does_not_have(self):
        self.assertIn("NOPE", found(item(("NOPE", 1))))
        self.assertIn("NOPE", found(item(show=["NOPE"])))

    def test_a_value_that_is_no_position(self):
        for test in (("SELECTOR", 3), ("SELECTOR", "OFF"), ("POWER", "IDLE"), ("POWER", 1), ("TIE", 2)):
            self.assertIn(test[0], found(item(test)), test)

    def test_a_control_with_no_state_to_read(self):
        self.assertIn("TEST", found(item(("TEST", 1))))
        self.assertIn("TRIM", found(item(("TRIM", 1))))
        self.assertEqual(found(item(show=["TEST", "TRIM"])), "")

    def test_a_variable_is_named_with_its_unit_and_held_to_a_number_or_a_range(self):
        self.assertIn("LIGHT NAV", found(item(("A:LIGHT NAV", 1))))
        self.assertIn("LIGHT NAV", found(item(("A:LIGHT NAV, bool", "ON"))))
        self.assertIn("LIGHT NAV", found(item(("A:LIGHT NAV, bool", {"between": [1]}))))

    def test_an_empty_page_an_unknown_step_and_a_missing_word(self):
        self.assertIn("First page", found())
        self.assertIn("PREFLIGHT", found(item(), step="PREFLIGHT"))
        self.assertIn("state", found({"item": "Item"}))
        self.assertIn("level", found(item(level="pro")))

    def test_each_control_to_point_at_has_a_camera(self):
        self.assertIn("SELECTOR", found(item(("SELECTOR", 1)), views=()))
        text = "\n".join(check_checklists.problems(
            dict(data(item(("SELECTOR", 1))), views={"SELECTOR": "Nowhere"}), CONTROLS))
        self.assertIn("Nowhere", text)


HEAD = ('<?xml version="1.0" encoding="UTF-8"?>\n<!-- Written by tools/make_package.py from '
        "tools/package_checklists.py and data/checklists.json. Do not edit by hand. -->\n")
LIBRARY = HEAD + """<SimBase.Document Type="CheckpointLibrary" version="1,0">
  <Checklist.CheckpointLibrary>
    <Checkpoint Id="DO328_01_01">
      <CheckpointDesc SubjectTT="Selector &amp; tie" ExpectationTT="OFF"/>
      <Instrument Id="DO328_SELECTOR"/>
      <Instrument Id="DO328_TIE"/>
      <Test>
        <TestValue>
          <Val Code="(L:DO328_SELECTOR) 1 == (L:DO328_TIE) 0 == and"/>
        </TestValue>
      </Test>
    </Checkpoint>
    <Checkpoint Id="DO328_01_02">
      <CheckpointDesc SubjectTT="Power lever" ExpectationTT="GI"/>
      <Instrument Id="DO328_POWER"/>
      <Test>
        <TestValue>
          <Val Code="(L:DO328_POWER) 24 - abs 3 &lt; (L:DO328_VOLTS, volts) 22 &gt; and"/>
        </TestValue>
      </Test>
    </Checkpoint>
    <Checkpoint Id="DO328_01_03">
      <CheckpointDesc SubjectTT="Trim" ExpectationTT="CENTRED"/>
      <Test>
        <TestValue>
          <Val Code="(A:RUDDER TRIM PCT, percent) -2 &gt;= (A:RUDDER TRIM PCT, percent) 2 &lt;= and"/>
        </TestValue>
      </Test>
    </Checkpoint>
    <Checkpoint Id="DO328_01_04">
      <CheckpointDesc SubjectTT="Doors" ExpectationTT="CLOSED"/>
    </Checkpoint>
  </Checklist.CheckpointLibrary>
</SimBase.Document>
"""
STEP = """    <Step ChecklistStepId="PREFLIGHT_GATE">
      <Page SubjectTT="First page">
        <Checkpoint ReferenceId="DO328_01_01">
          <ForceCamera name="Overhead"/>
        </Checkpoint>
        <Checkpoint ReferenceId="DO328_01_02" LevelOfDetail="PRO">
          <ForceCamera name="Levers"/>
        </Checkpoint>
        <Checkpoint ReferenceId="DO328_01_03"/>
        <Checkpoint ReferenceId="DO328_01_04"/>
      </Page>
    </Step>
    <Step ChecklistStepId="PREFLIGHT_PUSHBACK"/>
"""


class Files(unittest.TestCase):
    def test_one_page_as_the_sim_gets_it(self):
        page = data(
            {"item": "Selector & tie", "state": "OFF", "test": [["SELECTOR", 1], ["TIE", 0]]},
            {"item": "Power lever", "state": "GI", "level": "expert",
             "test": [["POWER", "GI"], ["L:DO328_VOLTS, volts", {"above": 22}]]},
            {"item": "Trim", "state": "CENTRED", "test": [["A:RUDDER TRIM PCT, percent", {"between": [-2, 2]}]]},
            {"item": "Doors", "state": "CLOSED"})
        page["views"]["POWER"] = "Levers"
        written = package_checklists.files(page, CONTROLS)
        self.assertEqual(written[package_checklists.LIBRARY], LIBRARY)
        self.assertIn(STEP, written[package_checklists.NORMAL])
        self.assertIn('<IncludeCheckpointLibrary FileName="Library.xml"/>', written[package_checklists.NORMAL])

    def test_faulty_data_writes_nothing(self):
        with self.assertRaisesRegex(ValueError, "NOPE"):
            package_checklists.files(data(item(("NOPE", 1))), CONTROLS)

    def test_the_projects_files(self):
        written = make_package.files()
        library, normal = (xml.etree.ElementTree.fromstring(written[name].encode("utf-8"))
                           for name in (package_checklists.LIBRARY, package_checklists.NORMAL))
        ids = [one.get("Id") for one in library.iter("Checkpoint")]
        self.assertEqual(ids, [one.get("ReferenceId") for one in normal.iter("Checkpoint")])
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual([step.get("ChecklistStepId") for step in normal.iter("Step")],
                         list(check_checklists.STEPS))
        self.assertTrue(all(page.findall("Checkpoint") for page in normal.iter("Page")))

    def test_each_part_that_lights_up_is_in_the_models_code(self):
        table, moved = controls.load(), behaviours.load()["animations"]
        clips = [one["clip"] for one in table["controls"]]
        parts = {line.strip() for line in controls.code(table, clips, moved)[1] if "PART_ID" in line}
        library = xml.etree.ElementTree.fromstring(make_package.files()[package_checklists.LIBRARY].encode("utf-8"))
        asked = {one.get("Id") for one in library.iter("Instrument")}
        self.assertGreater(len(asked), 100)
        self.assertEqual([name for name in sorted(asked) if "<PART_ID>%s</PART_ID>" % name not in parts], [])


if __name__ == "__main__":
    unittest.main()

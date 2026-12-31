"""The aircraft's checklists for the EFB: common/Checklist/, which tools/make_package.py writes from
data/checklists.json.

Library.xml holds one checkpoint for each item: its words, the controls that light up and what must hold.
Normal.xml puts them on pages in the flight's steps and says where to look. The texts are written as they are: the sim translates what begins with TT:
only. An item without a test is one the pilot looks at; by the documentation the sim counts it as done, except in
manual mode. Whether the EFB ticks anything by itself is not known, nor whether it lights up more than one control of
an item: the documentation does not say.

The form is the documentation's:
https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/checklists/checklist-xml-properties/
"""
from xml.sax.saxutils import quoteattr

import check_checklists
from model import controls

LIBRARY, NORMAL = "common/Checklist/Library.xml", "common/Checklist/Normal.xml"
HEAD = ('<?xml version="1.0" encoding="UTF-8"?>\n<!-- Written by tools/make_package.py from '
        "tools/package_checklists.py and data/checklists.json. Do not edit by hand. -->")
# Percent of a smooth lever's travel that still counts as on the mark, estimate. It is less than what lies between any
# two marks of a lever: the closest, NORM T/O and MAX, are 3.5 apart.
NEAR = 3


def condition(name, value, table):
    """The sim's code that is true when the control or variable has the value."""
    if check_checklists.is_variable(name):
        read = "(%s)" % name
    else:
        control = next(one for one in table["controls"] if controls.name_of(one) == name)
        read = controls.driven(control, table["sim"])[0]
        row = table["sim"].get(name, {})
        places = [label for label, _ in control["positions"]]
        if "type" in row:
            return "%s %g - abs %d <" % (read, control["positions"][places.index(value)][1], NEAR)
        value = row["values"][value] if "values" in row else value
    if not isinstance(value, dict):
        return "%s %g ==" % (read, value)
    if "between" in value:
        low, high = value["between"]
        return "%s %g >= %s %g <= and" % (read, low, read, high)
    (word, limit), = value.items()
    return "%s %g %s" % (read, limit, {"above": ">", "below": "<"}[word])


def code(tests, table):
    """All the conditions of an item as one."""
    parts = [condition(name, value, table) for name, value in tests]
    return " ".join(parts[:1] + ["%s and" % part for part in parts[1:]])


def checkpoint(ident, item, table):
    lines = ['    <Checkpoint Id="%s">' % ident,
             "      <CheckpointDesc SubjectTT=%s ExpectationTT=%s/>" % (quoteattr(item["item"]),
                                                                        quoteattr(item["state"]))]
    lines += ["      <Instrument Id=%s/>" % quoteattr(controls.part(name)) for name in check_checklists.pointed(item)]
    if "test" in item:
        lines += ["      <Test>", "        <TestValue>",
                  "          <Val Code=%s/>" % quoteattr(code(item["test"], table)),
                  "        </TestValue>", "      </Test>"]
    return lines + ["    </Checkpoint>"]


def reference(ident, item, views):
    start = '        <Checkpoint ReferenceId="%s"%s' % (
        ident, ' LevelOfDetail="PRO"' if item.get("level") == "expert" else "")
    shown = check_checklists.pointed(item)
    if not shown:
        return [start + "/>"]
    return [start + ">", "          <ForceCamera name=%s/>" % quoteattr(views[shown[0]]), "        </Checkpoint>"]


def document(kind, element, lines):
    return "\n".join([HEAD, '<SimBase.Document Type="%s" version="1,0">' % kind, "  <%s>" % element]
                     + lines + ["  </%s>" % element, "</SimBase.Document>", ""])


def files(data=None, table=None):
    """path under the aircraft's folder -> text."""
    data, table = data or check_checklists.load(), table or controls.load()
    found = check_checklists.problems(data, table)
    if found:
        raise ValueError("data/checklists.json: " + "; ".join(found))
    library, steps = [], {step: [] for step in check_checklists.STEPS}
    for number, page in enumerate(data["pages"], 1):
        lines = steps[page["step"]]
        lines.append("      <Page SubjectTT=%s>" % quoteattr(page["page"]))
        for at, item in enumerate(page["items"], 1):
            ident = "DO328_%02d_%02d" % (number, at)
            library += checkpoint(ident, item, table)
            lines += reference(ident, item, data["views"])
        lines.append("      </Page>")
    normal = ['    <IncludeCheckpointLibrary FileName="Library.xml"/>']
    for step, lines in steps.items():  # the tutorial: every step is there, with or without pages
        start = '    <Step ChecklistStepId="%s"' % step
        normal += [start + ">"] + lines + ["    </Step>"] if lines else [start + "/>"]
    return {LIBRARY: document("CheckpointLibrary", "Checklist.CheckpointLibrary", library),
            NORMAL: document("Checklist", "Checklist.Checklist", normal)}

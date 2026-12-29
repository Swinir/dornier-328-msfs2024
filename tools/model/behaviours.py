"""Writes the behaviour code of one part of the aircraft: what the simulator moves, lights and hides.

The table is data/model-behaviours.json, one row per animation. Only what the part's nearest model holds is written, so
that the XML and the glTF files cannot drift apart. Standard library only.
"""
import json
import pathlib
import re

import datasheet

from . import controls

TABLE = pathlib.Path(__file__).resolve().parents[2] / "data" / "model-behaviours.json"
WRITTEN_BY = "Written by tools/model/modular.py from data/model-behaviours.json and data/cockpit-controls.json." \
             " Do not edit by hand."


def load(path=TABLE):
    return json.loads(path.read_text(encoding="utf-8"))


def filled(code):
    """The code with the numbers of the data sheet in place of {name unit}."""
    return re.sub(r"\{(\S+) (\S+)\}", lambda hit: "%g" % datasheet.get(hit.group(1), hit.group(2)), code)


def animation(name, row):
    lines = ['\t\t\t<UseTemplate Name="ASOBO_GT_Anim_Template">', controls.tag("ANIM_NAME", name, 4),
             controls.tag("ANIM_CODE", controls.escaped(filled(row["code"])), 4), controls.tag("ANIM_LENGTH", 100, 4)]
    if "lag" in row:
        lines.append(controls.tag("ANIM_LAG", row["lag"], 4))
    if row.get("wrap"):
        lines.append(controls.tag("ANIM_WRAP", "True", 4))
    return lines + ["\t\t\t</UseTemplate>"]


def lamp_row(table, node):
    """The row for a lamp's node: the first whose word is in its name. A lamp on the panels has a variable of our own,
    as a control has that the sim does not know."""
    if node.startswith("PANELS_"):
        return {"code": "(L:DO328_%s)" % node.removeprefix("PANELS_")}
    return next((row for row in table["lamps"] if row["node"] in node), None)


def groups(table, clips, lamps, nodes):
    """The components as {name: lines}."""
    found = {}
    for name in sorted(clips):
        row = table["animations"].get(name)
        if row:
            found.setdefault(row["group"], []).extend(animation(name, row))
    for node in sorted(lamps):
        row = lamp_row(table, node)
        if row:
            found.setdefault("LAMPS", []).extend([
                '\t\t\t<UseTemplate Name="ASOBO_GT_Component_Emissive_Template">', controls.tag("NODE_ID", node, 4),
                controls.tag("EMISSIVE_CODE", controls.escaped(row["code"]), 4), "\t\t\t</UseTemplate>"])
    for row in table["propellers"]:
        if row["slow"] in nodes and row["fast"] in nodes:
            found.setdefault("PROPELLER_VISIBILITY", []).extend([
                '\t\t\t<UseTemplate Name="ASOBO_ET_ENGINE_Propeller_Model_Swap_RPM_Template">',
                controls.tag("ENG_ID", row["engine"], 4), controls.tag("NODE_VISIBLE_AT_HIGH_RPM", row["fast"], 4),
                controls.tag("NODE_VISIBLE_AT_LOW_RPM", row["slow"], 4), "\t\t\t</UseTemplate>"])
    return found


def code(side, clips, lamps=(), nodes=(), table=None, cockpit=None):
    """The <CompileBehaviors> block as lines. `side` is exterior or interior: it decides which templates are read."""
    table, cockpit = table or load(), cockpit or controls.load()
    found = groups(table, clips, lamps, nodes)
    functions, clicked = controls.code(cockpit, clips, table["animations"])
    if clicked:
        found["CONTROLS"] = clicked
    if not found:
        return []
    files = ("Index.xml", "DefaultConfig.xml", "InteriorDefs.xml" if side == "interior" else "ExteriorDefs.xml")
    lines = ['\t<CompileBehaviors version="2">']
    lines += ['\t\t<Include ModelBehaviorFile="ASOBO_EX1\\%s"/>' % file for file in files]
    lines += functions
    lines += ['\t\t<Component ID="CONFIG">', '\t\t\t<Parameters Type="Override">',
              '\t\t\t\t<UseParametersFn Name="ASOBO_Configure_Global_Parameters"/>', "\t\t\t</Parameters>",
              "\t\t</Component>"]
    for name in sorted(found):
        lines += ['\t\t<Component ID="%s">' % name] + found[name] + ["\t\t</Component>"]
    return lines + ["\t</CompileBehaviors>"]


def loose_ends(clips, lamps, table=None, cockpit=None):
    """Animations and lamps that nothing drives, as sentences."""
    table, cockpit = table or load(), cockpit or controls.load()
    known = set(table["animations"]) | {control["clip"] for control in cockpit["controls"]}
    return ["animation %s: no row in data/model-behaviours.json or data/cockpit-controls.json" % name
            for name in sorted(set(clips) - known)] + \
           ["lamp %s: no row in data/model-behaviours.json fits its name" % node for node in sorted(lamps)
            if lamp_row(table, node) is None]

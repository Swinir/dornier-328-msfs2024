"""Writes the behaviour code of one part of the aircraft: what the simulator moves, lights and hides.

The table is data/model-behaviours.json, one row per animation. Only what the part's nearest model holds is written, so
that the XML and the glTF files cannot drift apart. Standard library only.
"""
import json
import pathlib
import re

import datasheet

from . import controls, part_lights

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


def lights(table, cockpit):
    """The code of each light on the panels that something is known of, by its name: LAMP_<NAME>, or <BUTTON>_<WORD>
    for a word of a button or light. What `toggle` and `else` in the list of controls say is added to the table's."""
    found = dict(table["lights"]["codes"])
    for name, row in cockpit["sim"].items():
        for words, code in ((row.get("toggle", ()), "(L:DO328_%s)"), (row.get("else", ()), "(L:DO328_%s) !")):
            for word in words:
                found.setdefault("%s_%s" % (name, word), code % name)
    return found


def light_of(node):
    """The name of a light on the panels, or None when the node is something else."""
    return node.removeprefix("PANELS_").removeprefix("LEGEND_") if re.match("PANELS_(LEGEND|LAMP)_", node) else None


def lamp_code(table, cockpit, node):
    """The code of a node that shines: "" for lettering that never does, None when no row fits its name. A light that
    no row knows has a variable of our own, as a control has that the sim does not know."""
    light, power = light_of(node), table["power"]["code"]
    if light:
        return table["lights"]["around"] % {
            "code": lights(table, cockpit).get(light, "(L:DO328_%s)" % light),
            "power": "1" if light in table["lights"]["from_plug"] else
            power % table["power"]["own"].get(light, "WARN_PANEL" if light.startswith("WARN_") else "DIMMER")}
    for row in table["lettering"]["knobs"]:
        if re.match(row["nodes"], node):
            return row["knob"] and table["lettering"]["code"] % {
                "knob": row["knob"], "power": power % row.get("power", "DIMMER")}
    return next((row["code"] for row in table["lamps"] if row["node"] in node), None)


def clicked(name, row, nodes):
    """What a click does to a part that a row of `animations` moves: `click` names its nodes, the words of the tooltip
    and the code. As in the documentation's templates for doors, one template takes the click and another moves."""
    lines, click = [], row.get("click", {"nodes": ()})
    for number, node in enumerate([node for node in click["nodes"] if node in nodes], 1):
        own = "DO328_%s_%d" % (name, number)
        lines += ['\t\t\t<Component ID="%s">' % own,
                  '\t\t\t\t<UseTemplate Name="ASOBO_CT_Simple_Interaction_Template">',
                  controls.tag("NODE_ID", node, 5), controls.tag("ANIM_NAME", name, 5),
                  controls.tag("IE_NAME", own, 5),
                  controls.tag("ON_EVENT", controls.escaped(click["code"]), 5), *controls.tooltip(click["label"]),
                  "\t\t\t\t</UseTemplate>", "\t\t\t</Component>"]
    return lines


def dimmed(number, code):
    """Sends a light's percentage to its potentiometer again and again, for lights that no knob dims."""
    return ['\t\t\t<Component ID="DO328_POTENTIOMETER_%d">' % number, '\t\t\t\t<Update Frequency="%d">%s</Update>' % (
        part_lights.UPDATES, controls.escaped("%s %d (>K:2:LIGHT_POTENTIOMETER_SET)" % (code, number))),
        "\t\t\t</Component>"]


def groups(table, clips, lamps, nodes, cockpit):
    """The components as {name: lines}."""
    found = {}
    for name in sorted(clips):
        row = table["animations"].get(name)
        if row:
            found.setdefault(row["group"], []).extend(animation(name, row) + clicked(name, row, nodes))
    for node in sorted(lamps):
        shining = lamp_code(table, cockpit, node)
        if shining:
            found.setdefault("LAMPS", []).extend([
                '\t\t\t<UseTemplate Name="ASOBO_GT_Component_Emissive_Template">', controls.tag("NODE_ID", node, 4),
                controls.tag("EMISSIVE_CODE", controls.escaped(filled(shining)), 4),
                "\t\t\t</UseTemplate>"])
    for number, code in part_lights.dimming(table, nodes):
        found.setdefault("LAMPS", []).extend(dimmed(number, code))
    dirty = ({"group": "DIRT", "nodes": ".*" + table["dirt"]["nodes"], "code": table["dirt"]["code"]},)
    for row in (*dirty, *table["hidden"]["rows"]):
        for node in sorted(node for node in nodes if re.fullmatch(row["nodes"], node)):
            found.setdefault(row.get("group", "HIDDEN"), []).extend([
                '\t\t\t<UseTemplate Name="ASOBO_GT_Component_Visibility_Template">', controls.tag("NODE_ID", node, 4),
                controls.tag("VISIBILITY_CODE", controls.escaped(row["code"]), 4), "\t\t\t</UseTemplate>"])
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
    found = groups(table, clips, lamps, nodes, cockpit)
    functions, used = controls.code(cockpit, clips, table["animations"])
    if used:
        found["CONTROLS"] = used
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
    """Animations and lamps that nothing drives, as sentences. A row for something that is not there does no harm."""
    table, cockpit = table or load(), cockpit or controls.load()
    known = set(table["animations"]) | {control["clip"] for control in cockpit["controls"]}
    return ["animation %s: no row in data/model-behaviours.json or data/cockpit-controls.json" % name
            for name in sorted(set(clips) - known)] + \
           ["lamp %s: no row in data/model-behaviours.json fits its name" % node for node in sorted(lamps)
            if lamp_code(table, cockpit, node) is None]

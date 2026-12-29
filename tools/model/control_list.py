"""Turns the lists of controls that the parts' Blender scripts write into the list of data/cockpit-controls.json.

A script writes for each control: `clip`, `object`, `kind`, `label`, `positions` {name: percent of the clip}. The table
keeps the positions as [name, percent] from the least percent to the greatest, and calls a knob without an end
`endless`. Standard library only.
"""
import json

FIELDS = ("clip", "object", "kind", "label", "positions")   # and `rest` where a control does not rest at 0 percent
NO_CONTROLS = ("light", "needle")                    # in the scripts' lists, but nothing to click
ENDLESS, SMOOTH = "one full turn", ("OFF or lowest", "highest")  # the scripts' words for controls without positions
MOMENTARY = [["OUT", 0], ["IN", 100]]                # a push button: in only while it is pressed


def places(positions):
    """[[name, percent]] in order. The cockpit's script writes {percent: what it is} instead of {name: percent}."""
    if positions and all(str(key).isdigit() and isinstance(value, str) for key, value in positions.items()):
        positions = {name: int(percent) for percent, name in positions.items()}
    return sorted(([name, round(percent + 0.0, 1)] for name, percent in positions.items()), key=lambda row: row[1])


def adopted(listed, driven_elsewhere=()):
    """The controls to click as the table wants them. Lamps and pointers are left out, and what the table of model
    behaviours moves, such as the yoke."""
    found = []
    for one in listed:
        if one["kind"] in NO_CONTROLS or one["clip"] in driven_elsewhere:
            continue
        control = {field: one[field] for field in FIELDS}
        control["positions"] = places(one["positions"])
        names = [name for name, _ in control["positions"]]
        if any(name.startswith(ENDLESS) for name in names):
            control.update(positions=[], kind="endless")
        elif names == list(SMOOTH) or control["positions"] == MOMENTARY:
            control["positions"] = []
        if isinstance(one.get("rest"), (int, float)) and one["rest"]:
            control["rest"] = round(one["rest"] + 0.0, 1)
        found.append(control)
    return found


def text(table):
    """The table as the file has it: one line for each control and for each row of `sim`."""
    def line(value):
        return json.dumps(value, ensure_ascii=False)
    controls = ",\n".join("    " + line(one) for one in table["controls"])
    sim = ",\n".join("    %s: %s" % (line(name), line(row)) for name, row in table["sim"].items())
    return '{\n  "about": %s,\n  "controls": [%s],\n  "sim": {\n%s\n  }\n}\n' % (
        line(table["about"]), "\n" + controls + "\n  " if controls else "", sim)

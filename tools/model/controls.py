"""Writes the behaviour code of the cockpit's controls: what a click, a drag or the mouse wheel does to each.

data/cockpit-controls.json lists the controls and, in `sim`, what those do that the simulator knows. A control without
such a row keeps its place in a variable of our own, L:DO328_<NAME>, for the systems' code to read. The sim's ASOBO_EX1
templates do the clicking, the sound and the movement; the form is that of the documentation's page "Interaction
Configurations".

Rows of `sim` with `toggle` are lit buttons that only our own systems know: each push turns L:DO328_<NAME> over, which
is 1 while the words in `toggle` are lit and 0 while those in `else` are (behaviours.py lights them); `after` runs then.
A row with `springs` is a switch that goes back to that position when the mouse lets it go.
"""
import json
import pathlib
import re

TABLE = pathlib.Path(__file__).resolve().parents[2] / "data" / "cockpit-controls.json"
TEMPLATES = {"switch": "Switch", "guard": "Switch", "lever": "Lever", "button": "Button", "endless": "Knob_Infinite",
             "knob": "Knob_Finite"}  # kind -> the sim's template; one with positions: see component()
FIELDS, MAY = {"clip", "object", "kind", "label", "positions"}, {"rest"}
CLICKS = {"switch": "SWITCH", "guard": "SWITCH", "button": "BUTTON", "knob": "KNOB", "endless": "KNOB"}  # its sound
SHORTEST = 0.3  # seconds that a spring-loaded switch stays put after a mere click: a page at 5 pictures a second sees it


def load(path=TABLE):
    return json.loads(path.read_text(encoding="utf-8"))


def name_of(control):
    """The control's name without CTL_."""
    return control["clip"].removeprefix("CTL_")


def part(name):
    """What the sim calls the control when it is to light up, as the checklist asks for it: the templates' PART_ID."""
    return "DO328_" + name


def problems(table):
    """What is wrong with the list of controls, as sentences."""
    found, seen = [], set()
    for control in table["controls"]:
        what = "control %s" % control.get("clip")
        if set(control) - MAY != FIELDS:
            found.append("%s: has the fields %s, wanted %s" % (what, sorted(control), sorted(FIELDS)))
            continue
        if not re.fullmatch(r"CTL_[A-Z0-9_]+", control["clip"]):
            found.append("%s: a name is CTL_ and capitals, digits and _" % what)
        if control["kind"] not in TEMPLATES:
            found.append("%s: its kind %s is not one of %s" % (what, control["kind"], ", ".join(TEMPLATES)))
        if control["clip"] in seen:
            found.append("%s: is there twice" % what)
        seen.add(control["clip"])
    found += ["sim: CTL_%s is no control" % name for name in table["sim"] if "CTL_" + name not in seen and seen]
    places = {name_of(one): [name for name, _ in one["positions"]] for one in table["controls"] if "clip" in one}
    found += ["sim: %s springs back to %s, which is no position of it" % (name, row["springs"])
              for name, row in table["sim"].items() if "springs" in row and row["springs"] not in places.get(name, ())]
    return found + ["sim: %s has neither a variable and a set nor a toggle" % name for name, row in table["sim"].items()
                    if "toggle" not in row and not {"variable", "set"} <= set(row)]


def tag(name, value, depth):
    return "\t" * depth + "<%s>%s</%s>" % (name, value, name)


def escaped(code):
    """The sim's code as text of an XML file."""
    return code.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def states(control, sim=()):
    """The names of a control's positions as the templates want them: letters, digits and _, each once. A lever whose
    row in `sim` has a `type` moves smoothly; its positions are only marks."""
    if "type" in (sim[name_of(control)] if name_of(control) in sim else ()):
        return []
    found = []
    for at, (label, _) in enumerate(control["positions"]):
        name = re.sub(r"[^A-Z0-9]+", "_", str(label).upper()).strip("_") or "POS"
        found.append(name if name not in found else "%s_%d" % (name, at))
    return found


def driven(control, sim):
    """(code that reads the control's value, code that sets it, what to watch) in the sim or in our own variable."""
    name = name_of(control)
    own = "DO328_" + name
    if "toggle" in sim.get(name, ()):
        after = sim[name].get("after", "")
        return "(L:%s)" % own, ("(L:%s) ! (>L:%s) " % (own, own) + after).strip(), (
            "ASOBO_Watch_LocalVar_Helper", "LOCAL_VAR", own)
    if name in sim:
        row = sim[name]
        kind, variable = row["variable"][0], row["variable"][2:].split(",")[0]
        watch = ("ASOBO_Watch_LocalVar_Helper", "LOCAL_VAR") if kind == "L" else ("ASOBO_Watch_Simvar_Helper", "SIMVAR")
        return row.get("get", "(%s)" % row["variable"]), row["set"], (*watch, variable)
    return "(L:%s)" % own, "(>L:%s)" % own, ("ASOBO_Watch_LocalVar_Helper", "LOCAL_VAR", own)


def clicking(control, put, smooth=False):
    """The code that sets the control, and turns over its sound's variable. Levers and what moves smoothly are silent."""
    kind = None if smooth else CLICKS.get(control["kind"])
    return "%s (L:DO328_CLICK_%s) ! (>L:DO328_CLICK_%s)" % (put, kind, kind) if kind else put


def watching(watch):
    template, name, value = watch
    return ['\t\t\t\t<UseParametersFn Name="%s">' % template, tag(name, value, 5), "\t\t\t\t</UseParametersFn>"]


def springs(control, places, back):
    """What sends a spring-loaded switch back to its position `back`: the sim's template does it when the mouse lets go."""
    if back is None:
        return []
    target = places[[label for label, _ in control["positions"]].index(back)]
    return [line for place in places if place != target for line in (
        tag("POS_%s_MOMENTARY_RELEASE_TARGET" % place, target, 4),
        tag("POS_%s_MOMENTARY_MIN_DURATION" % place, SHORTEST, 4))]


def settings(control, sim):
    """The two functions that say which positions a control has, how to read them and how to set them."""
    get, put, watch = driven(control, sim)
    name, places = name_of(control), states(control, sim)
    lines = []
    if places:
        lines += ['\t\t<ParametersFn Name="DO328_%s_Settings">' % name, "\t\t\t<ReturnParameters>",
                  '\t\t\t\t<UseParametersFn Name="ASOBO_Auto_Define_Positions_And_Tooltips_Helper">']
        for at, (place, (_, percent)) in enumerate(zip(places, control["positions"])):
            lines += [tag("POS_%d" % at, place, 5), tag("POS_%d_ANIM_PERCENT" % at, "%g" % percent, 5)]
        lines += ["\t\t\t\t</UseParametersFn>", "\t\t\t</ReturnParameters>", "\t\t</ParametersFn>"]
    lines += ['\t\t<ParametersFn Name="DO328_%s_Config">' % name, "\t\t\t<ReturnParameters>"]
    if places:
        lines.append('\t\t\t\t<UseParametersFn Name="ASOBO_Auto_Define_XStates_Variant_Helper"/>')
        values = sim.get(name, {}).get("values", range(len(places)))
        for place, value in zip(places, values):
            lines.append(tag("POS_%s_CHECK" % place, "%s %s ==" % (escaped(get), value), 4))
            lines.append(tag("POS_%s_CODE" % place, "%s %s" % (value, escaped(clicking(control, put))), 4))
        lines += springs(control, places, sim.get(name, {}).get("springs"))
    else:
        row = sim.get(name, {})
        smooth = "NUMBER" if control["kind"] == "endless" else "PERCENT"
        step = row.get("step", 1 if control["kind"] == "endless" else None)     # avionics/ counts such steps of 1
        lines += [tag("IE_INCREMENT", step, 4)] if step else []
        slides = control["kind"] != "endless"  # a knob with no positions turns as far as it is dragged
        lines += [tag("VALUE_TYPE", row.get("type", smooth), 4), tag("IE_GET_STATE", escaped(get), 4),
                  tag("IE_SET_STATE", escaped(clicking(control, put, slides)), 4)]
    return lines + watching(watch) + ["\t\t\t</ReturnParameters>", "\t\t</ParametersFn>"]


def tooltip(label):
    """The words that the sim shows at the mouse, as parameters of an interaction template."""
    label = re.sub(r"[^A-Za-z0-9 /.+-]", " ", label).strip()
    return ['\t\t\t\t\t<SaveParameters ID="Interaction_Parameters">', tag("TOOLTIPS_TITLE", "'%s'" % label, 6),
            tag("TOOLTIPS_TITLE_IS_DYNAMIC", "True", 6), "\t\t\t\t\t</SaveParameters>"]


def component(control, sim, guard=None):
    """The control itself: the sim's template for its kind, with a cover over it when it has a guard."""
    name, places = name_of(control), states(control, sim)
    template = TEMPLATES[control["kind"]]
    if places and control["kind"] in ("knob", "button"):  # a button that stays in or out, such as a circuit breaker
        template = "Knob" if control["kind"] == "knob" else "Switch"
    lines = ['\t\t\t<Component ID="DO328_%s">' % name, '\t\t\t\t<UseTemplate Name="ASOBO_CT_%s_Template">' % template,
             tag("NODE_ID", control["object"], 5), tag("ANIM_NAME", control["clip"], 5),
             tag("IE_NAME", "DO328_" + name, 5), tag("PART_ID", part(name), 5)]
    if control["kind"] == "button" and not places:
        _, put, _ = driven(control, sim)
        once = {"once", "toggle"} & set(sim.get(name, ()))  # what turns something over is sent when pressed only
        lines.append(tag("ON_EVENT", escaped(clicking(control, put if once else "1 " + put)), 5))
        let_go = sim.get(name, {}).get("release", None if once else "0 " + put)
        if let_go:
            lines.append(tag("ON_RELEASE", escaped(let_go), 5))
    else:
        if places:
            lines.append(tag("GET_SETTINGS", "DO328_%s_Settings" % name, 5))
        lines.append(tag("GET_SETTINGS_CONFIG", "DO328_%s_Config" % name, 5))
    if guard:
        lines += ['\t\t\t\t\t<UseParametersFn Name="ASOBO_Add_Cover_Helper">',
                  '\t\t\t\t\t\t<SaveParameters ID="Append_With_Cover">', tag("NODE_ID", guard["object"], 7),
                  tag("ANIM_NAME", guard["clip"], 7), tag("PART_ID", part(name_of(guard)), 7),
                  "\t\t\t\t\t\t</SaveParameters>", "\t\t\t\t\t</UseParametersFn>"]
    return lines + tooltip(control["label"]) + ["\t\t\t\t</UseTemplate>", "\t\t\t</Component>"]


def start(controls, sim):
    """The code that puts our own variables where the controls stand when the aircraft is loaded: at `start` of their
    row, code that asks the sim, or at their `rest`. With `send` that value goes through `set`, so that the sim hears of
    it too. Rows with `placed` are left to the systems' module, which knows how the flight begins
    (systems/sim/src/places.rs). A variable of the first control remembers that it has run."""
    found = []
    for control in controls:
        name, row, rest = name_of(control), sim.get(name_of(control), {}), control.get("rest")
        if row.get("placed"):
            continue
        if "start" in row:
            found.append("%s %s" % (row["start"], row["set"] if row.get("send") else "(>L:DO328_%s)" % name))
        elif rest and "get" not in row and row.get("variable", "L:")[0] == "L":
            percents = [percent for _, percent in control["positions"]]
            value = percents.index(rest) if rest in percents and states(control, sim) else rest
            found.append("%g (>L:DO328_%s)" % (value, name))
    if not found:
        return []
    done = "L:DO328_STARTED_" + name_of(controls[0])
    whole = "(%s) ! if{ 1 (>%s) %s }" % (done, done, " ".join(found))
    return ['\t\t\t<Component ID="DO328_START">', '\t\t\t\t<Update Once="True">%s</Update>' % escaped(whole),
            "\t\t\t</Component>"]


def code(table, clips, driven_elsewhere=()):
    """(functions, components) as lines for the controls whose animation is in the model. A guard named CTL_X_GUARD
    becomes the cover of CTL_X. What the table of model behaviours moves already, such as the yoke, is left to it."""
    here = [control for control in table["controls"]
            if control["clip"] in clips and control["clip"] not in driven_elsewhere]
    covers = {control["clip"].removesuffix("_GUARD"): control for control in here if control["kind"] == "guard"}
    covered = {name for name in covers if any(one["clip"] == name and one["kind"] != "guard" for one in here)}
    functions, components = [], []
    for control in here:
        if control["kind"] == "guard" and control["clip"].removesuffix("_GUARD") in covered:
            continue
        if control["kind"] != "button" or states(control, table["sim"]):
            functions += settings(control, table["sim"])
        guard = None if control["kind"] == "guard" else covers.get(control["clip"])
        components += component(control, table["sim"], guard)
    return functions, components + start(here, table["sim"])

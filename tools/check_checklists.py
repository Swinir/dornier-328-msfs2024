"""What is wrong with data/checklists.json. Usage: python tools/check_checklists.py

Every control it names is in data/cockpit-controls.json and can be read, every value it waits for is one that the
control can have, every control to point at has a camera, and no page is empty. tools/package_checklists.py refuses
to write the sim's files while this finds something. Whether the EFB agrees only the sim can show."""
import json
import pathlib
import re
import sys

TOOLS = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
import package_cameras  # noqa: E402
from model import controls  # noqa: E402

DATA = TOOLS.parent / "data" / "checklists.json"
STEPS = ("PREFLIGHT_GATE", "PREFLIGHT_PUSHBACK", "PREFLIGHT_TAXI_OUT", "FLIGHT_RUNWAY", "FLIGHT_TAKEOFF",
         "FLIGHT_CLIMB", "FLIGHT_CRUISE", "FLIGHT_DESCENT", "LANDING_APPROACH", "LANDING_APPROACH_VFR",
         "LANDING_APPROACH_IFR", "LANDING_FINAL", "LANDING_TOUCHDOWN", "LANDING_GROUNDROLL", "LANDING_TAXI_IN",
         "LANDING_GATE")  # the SDK's list, in the order of a flight
PANELS = [camera[0] for camera in package_cameras.CAMERAS if camera[1] == package_cameras.PANEL]
RANGES = {"above": 1, "below": 1, "between": 2}  # a variable's range -> how many numbers it has


def load(path=DATA):
    return json.loads(path.read_text(encoding="utf-8"))


def is_variable(name):
    """A simulator's (A:) or our own (L:) variable, not a control."""
    return name[:2] in ("A:", "L:")


def pointed(item):
    """The controls that an item points at."""
    return item.get("show") or [name for name, _ in item.get("test", ()) if not is_variable(name)]


def number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def variable_fault(name, value):
    if not re.fullmatch(r"[AL]:[^,()]+, [A-Za-z ]+", name):
        return "%s is not a variable with its unit, as in A:LIGHT NAV, bool" % name
    if isinstance(value, dict) and len(value) == 1:
        key, held = next(iter(value.items()))
        values = held if isinstance(held, list) else [held]
        if key in RANGES and len(values) == RANGES[key] and all(map(number, values)):
            return ""
    return "" if number(value) else "%s: %r is not a number, above, below or between" % (name, value)


def control_fault(name, value, control, row):
    if control is None:
        return "%s is no control of the cockpit" % name
    places = [label for label, _ in control["positions"]]
    if control["kind"] == "button" and not places:
        if "toggle" not in row:
            return "%s is a push button with no state to read" % name
        places = [0, 1]
    elif not places:
        return "%s has no positions to wait for" % name
    elif "type" not in row:
        places = list(range(len(places)))
    if value in places and not isinstance(value, bool):
        return ""
    return "%s: %r is not one of %s" % (name, value, ", ".join(str(place) for place in places))


def problems(data=None, table=None):
    """Every problem, as sentences."""
    data, table = data or load(), table or controls.load()
    known = {controls.name_of(control): control for control in table["controls"]}
    found = []
    for page in data["pages"]:
        what = "page %s" % page.get("page")
        if page.get("step") not in STEPS:
            found.append("%s: %s is not a step of the sim" % (what, page.get("step")))
        if not page.get("items"):
            found.append("%s: has no items" % what)
        for item in page.get("items", ()):
            here = "%s, %s" % (what, item.get("item"))
            found += ["%s: has no %s" % (here, key) for key in ("item", "state") if not item.get(key)]
            if item.get("level", "expert") != "expert":
                found.append("%s: its level is expert or left out" % here)
            for name, value in item.get("test", ()):
                fault = (variable_fault(name, value) if is_variable(name) else
                         control_fault(name, value, known.get(name), table["sim"].get(name, {})))
                found += ["%s: %s" % (here, fault)] if fault else []
            for name in pointed(item):
                if name not in known:
                    found.append("%s: %s is no control of the cockpit" % (here, name))
                elif data["views"].get(name) not in PANELS:
                    found.append("%s: %s has the camera %s, which is no panel camera"
                                 % (here, name, data["views"].get(name)))
    return found


def main():
    found = problems()
    print("\n".join(found) if found else "no problems found")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())

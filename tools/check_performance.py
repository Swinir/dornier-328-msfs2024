"""Works out from flight_model.cfg and engines.cfg what the aircraft can do, and compares it with the published figures.

    python tools/check_performance.py                # the table, and what is wrong with it; exit code 1 if anything is
    python tools/check_performance.py --markdown     # the same as a table for a pull request or an issue
    python tools/check_performance.py AERODYNAMICS/drag_coef_zero_lift=0.03    # the table if the files said this

The last form changes no file; give as many SECTION/key=value as you like. The figures, their tolerances, the ones that
are known to be off and the assumptions are in data/performance-targets.json. This is not the simulator: it shares the
simulator's inputs, not its physics. It takes about a second.
"""
import functools
import json
import pathlib
import sys

import cfg
import datasheet
from performance import air, figures, seen
from performance.aircraft import Aircraft

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = ROOT / "project/PackageSources/SimObjects/Airplanes/Do328-110/common/config"
TARGETS = ROOT / "data" / "performance-targets.json"
NOT_THE_SIM = ("This is not the simulator: it shares the simulator's inputs, not its physics.\n"
               "It catches a wrong number early; it never replaces a flight test.")
UNITS = {("m/s", "ft/min"): 1 / air.FT_MIN, ("m", "ft"): 1 / air.FT}  # data sheet's unit, wanted unit : factor
HEADS = ("Figure", "Published", "Ours", "Difference", "Verdict", "Conditions")


def load(path=TARGETS):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))


def published(figure, sheet):
    """The target in the figure's unit, or None."""
    if not figure["target"]:
        return None
    entry = sheet["values"][figure["target"]]
    value = entry["value"]
    if "point" in figure:  # out of a table: the column, then for each axis the name of its list and the place in it
        column, *places = figure["point"]
        table, value = value, value[column]
        for axis, at in places:
            value = value[table[axis].index(at)]
    if entry["unit"] == figure["unit"]:
        return value
    return value * UNITS[entry["unit"], figure["unit"]]


def is_inside(off, figure):
    """Within the tolerance, in percent. With at_least the real figure is a limit: more than it is right too."""
    return (off >= -figure["tolerance"]) if figure.get("at_least") else abs(off) <= figure["tolerance"]


def put(configs, change):
    """Puts one SECTION/key=value into the parsed file that has this section."""
    place, equals, value = change.partition("=")
    name, slash, key = place.strip().partition("/")
    config = next((config for config in configs if config.has(name)), None)
    if not (equals and slash and key and config):
        raise ValueError("%r is not SECTION/key=value with a section of flight_model.cfg or engines.cfg" % change)
    entries, entry = config.section(name).entries, config.entry(name, key)
    if entry:
        entries.remove(entry)
    entries.append(cfg.Entry(key, value.strip(), 0))


def read(targets, changes=(), folder=CONFIG):
    """The Aircraft of a folder's config files, with changes put in."""
    configs = [cfg.read(folder / name, name) for name in ("flight_model.cfg", "engines.cfg")]
    for change in changes:
        put(configs, change)
    return Aircraft(*configs, {name: entry["value"] for name, entry in targets["assumptions"].items()})


def compare(aircraft, targets, sheet):
    """One row for each figure: the figure, its target, ours, the difference in percent and whether that is inside."""
    get, rows = functools.partial(datasheet.get, sheet=sheet), []
    for figure in targets["figures"]:
        wanted = published(figure, sheet)
        ours = getattr(figures, figure["name"])(aircraft, get, aircraft.assumed)
        off = None if wanted is None else 100 * (ours / wanted - 1)
        inside = None if off is None else is_inside(off, figure)
        rows.append({"figure": figure, "target": wanted, "ours": ours, "off": off, "inside": inside})
    return rows


def problems(rows, known):
    """What fails the check: a figure outside its tolerance that is not on the list, and a list that is out of date."""
    found, state = [], {row["figure"]["name"]: row for row in rows}
    for name, row in state.items():
        if row["inside"] is False and name not in known:
            found.append("%s is %+.0f %% off and the tolerance is %g %%" % (
                name, row["off"], row["figure"]["tolerance"]))
        if row["inside"] and name in known:
            found.append("%s is inside its tolerance now: take it off known_off in %s" % (name, TARGETS.name))
    for name in known:
        if name not in state or state[name]["inside"] is None:
            found.append("known_off names %s, which has no target" % name)
    return found


def verdict(row, known):
    if row["inside"] is None:
        return "no target"
    if row["inside"]:
        return "ok"
    entry = known.get(row["figure"]["name"])
    return "OFF, known: #%d" % entry["issue"] if entry else "OFF"


def short(value, unit):
    """A number as a reader wants it: no more than three or four digits that mean something."""
    if value is None:
        return "none found"
    if isinstance(value, list):
        return "%s to %s" % (short(value[0], "").strip(), short(value[1], unit))
    return ("%.0f %s" if abs(value) >= 100 else "%.1f %s" if abs(value) >= 10 else "%.2f %s") % (value, unit)


def cells(rows, known):
    """The table's rows as text."""
    return [(row["figure"]["says"], short(row["target"], row["figure"]["unit"]),
             short(row["ours"], row["figure"]["unit"]),
             "" if row["off"] is None else "%+.1f %% (%g)" % (round(row["off"], 1) + 0.0, row["figure"]["tolerance"]),
             verdict(row, known), row["figure"]["at"]) for row in rows]


def table(heads, lines, markdown):
    if markdown:
        return "\n".join("| %s |" % " | ".join(line) for line in [heads, ["---"] * len(heads)] + lines)
    wide = [max(len(line[at]) for line in [heads] + lines) for at in range(len(heads))]
    return "\n".join("  ".join(text.ljust(size) for text, size in zip(line, wide)).rstrip()
                     for line in [heads] + lines)


def seen_table(aircraft, targets, sheet, markdown):
    get = functools.partial(datasheet.get, sheet=sheet)
    lines = [(one["says"], short(one["value"], one["unit"]),
              short(getattr(seen, one["name"])(aircraft, get), one["unit"]), one["at"])
             for one in targets["sim"]["figures"]]
    return table(("Figure", "Simulator", "Ours", "Conditions"), lines, markdown)


def main(args):
    markdown, changes = "--markdown" in args, [arg for arg in args if arg != "--markdown"]
    targets, sheet = load(), datasheet.load()
    try:
        aircraft = read(targets, changes)
        rows = compare(aircraft, targets, sheet)
    except ValueError as error:
        print(error)
        return 2
    known = targets["known_off"]
    print(NOT_THE_SIM + "".join("\nWith %s" % change for change in changes) + "\n")
    print(table(HEADS, cells(rows, known), markdown))
    print("\nThe tolerance is behind the difference. Where a published figure comes from: its target in\n"
          "%s, then that name in docs/AIRCRAFT.md." % TARGETS.relative_to(ROOT).as_posix())
    print("\nAgainst what was read in the simulator (%s):\n" % targets["sim"]["seen"])
    print(seen_table(aircraft, targets, sheet, markdown))
    if changes:
        return 0
    found = problems(rows, known)
    print("\n" + ("\n".join(found) if found else "Nothing is off that is not on the list of known ones."))
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

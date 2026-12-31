"""Writes the aircraft's config files from the templates in tools/package/ and the data sheet.
Usage: python tools/make_package.py [--check]

Each file under tools/package/ becomes the file of the same path in the aircraft's folder,
project/PackageSources/SimObjects/Airplanes/Do328-110/. Never edit those by hand: change the template, the data
sheet (data/do328-110.json), tools/package_values.py, _lights.py or _ground.py and run this again. --check writes
nothing and exits 1 when a file is out of date.

In a template, a number of the real aircraft is not typed. It is asked for:

    {weights.max_takeoff lb .0f}    the data sheet's value, in the unit and with the decimals given
    {engine.count}                  in the data sheet's own unit
    {=main_z .2f}                   a value worked out in tools/package_values.py
    {=light_nav_z .2f}              where a light stands, from tools/package_lights.py

and the line's comment then names in [brackets] the data sheet entries the line took, after "estimate:" and how
it was made when the number is one.
The cameras, the checklists and the planner's file have no template: common/config/cameras.cfg comes from the table in
tools/package_cameras.py, common/Checklist/ from data/checklists.json through tools/package_checklists.py,
and common/config/flight_performance.cfg from tools/package_performance.py.

A number typed in a template is a setting of the simulator, or an estimate whose comment says so.
"""
import pathlib
import re
import sys

TOOLS = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
import check_tables as tables  # noqa: E402
import datasheet  # noqa: E402
import package_checklists  # noqa: E402
import package_cameras  # noqa: E402
import package_performance  # noqa: E402
import package_ground  # noqa: E402
import package_lights  # noqa: E402
import package_values  # noqa: E402

TEMPLATES = TOOLS / "package"
AIRCRAFT = TOOLS.parent / "project" / tables.AIRCRAFT
ASK = re.compile(r"\{(=?)([A-Za-z0-9_.]+)(?: ([A-Za-z][A-Za-z0-9/]*))?(?: (\.\d+f))?\}")
MADE = "Written by tools/make_package.py from tools/package/%s and the data sheet. Do not edit by hand."


def short(value):
    return ("%.4f" % value).rstrip("0").rstrip(".") if isinstance(value, float) else str(value)


def unique(items):
    return list(dict.fromkeys(items))


def worked_out(sheet):
    """name -> (value, data sheet names it used, how it was estimated or None), from both tables of values."""
    found = {}
    for name, (work, how) in {**package_values.VALUES, **package_lights.VALUES, **package_ground.VALUES}.items():
        used = []

        def get(entry, unit=None):
            used.append(entry)
            return datasheet.get(entry, unit, sheet)
        found[name] = (work(get), unique(used), how)
    return found


def named(entry, sheet):
    """A data sheet name as a comment shows it: an estimate of the data sheet says that it is one."""
    return entry + (" (an estimate)" if sheet["values"][entry]["confidence"] == "estimate" else "")


def fill(line, sheet, values):
    """A template's line with its numbers, and in its comment where they come from."""
    names, hows = [], []

    def put(match):
        own, name, unit, form = match.groups()
        if own:
            if name not in values or unit:
                raise ValueError("%s: tools/package_values.py has no %s, or a unit is asked of it" % (match[0], name))
            value, used, how = values[name]
            names.extend(used)
            hows.extend(how.split("; ") if how else [])
        else:
            value = datasheet.get(name, unit, sheet)
            names.append(name)
        return ("%" + form) % value if form else short(value)
    text = ASK.sub(put, line)
    if "{" in ASK.sub("", line):
        raise ValueError("%r: not a number this tool can fill in" % line.strip())
    note = "estimate: " + "; ".join(unique(hows)) if hows else ""
    if names:
        note += (" " if note else "") + "[%s]" % ", ".join(named(name, sheet) for name in unique(names))
    if not note:
        return text
    return text + (", " if hows and ";" in text else " " if ";" in text else " ; ") + note


def render(text, name, sheet, values):
    """A whole file from its template: the line that names this tool, then the template's lines."""
    lines = text.split("\n")
    made = MADE % name
    head = "<!-- %s -->" % made if name.endswith(".xml") else "; " + made
    at = 1 if lines[0].startswith("<?xml") else 0
    filled = []
    for number, line in enumerate(lines, 1):
        try:
            filled.append(fill(line, sheet, values))
        except (KeyError, ValueError) as error:
            raise ValueError("tools/package/%s:%d: %s" % (name, number, error.args[0])) from None
    return "\n".join(filled[:at] + [head] + filled[at:])


def files(sheet=None, templates=TEMPLATES):
    """path under the aircraft's folder -> text, for every template, the cameras and the checklists."""
    sheet = sheet or datasheet.load()
    values = worked_out(sheet)
    found = {}
    for path in sorted(path for path in templates.rglob("*") if path.is_file()):
        name = path.relative_to(templates).as_posix()
        found[name] = render(path.read_text(encoding="utf-8"), name, sheet, values)
    if templates == TEMPLATES:
        found[package_cameras.NAME] = package_cameras.text(sheet)
        found.update(package_checklists.files())
        found[package_performance.NAME] = package_performance.text(
            found["common/config/flight_model.cfg"], found["common/config/engines.cfg"], sheet)
    return found


def main(args, aircraft=AIRCRAFT):
    stale = []
    for name, text in files().items():
        path = aircraft / name
        if not path.is_file() or path.read_bytes() != text.encode("utf-8"):
            stale.append(name)
            if "--check" not in args:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text, encoding="utf-8", newline="\n")
    if "--check" in args and stale:
        print("%s: out of date: run python tools/make_package.py (%s)"
              % ((aircraft / stale[0]).relative_to(TOOLS.parent).as_posix(), ", ".join(stale)))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

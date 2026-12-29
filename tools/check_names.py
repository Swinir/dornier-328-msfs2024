"""The checks on the parts that config files name: tanks, pumps, buses, contact points. tools/checks.py runs them.

A part is a key.N whose value holds Name:...; other parts then name it (#Source:LeftWing). The simulator joins
them by these names and says nothing when one is misspelt. The lists are in tools/check_tables.py.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cfg  # noqa: E402
import check_tables as tables  # noqa: E402
from check_files import problem, sections, short  # noqa: E402


def parts(section):
    """[(entry, {"name": ...})] for each entry of the section that is a named part; its keys in lower case."""
    found = []
    for entry in section.entries:
        fields = [field.partition(":") for field in cfg.split(entry.value, "#")]
        values = {key.strip().lower(): value.strip() for key, colon, value in fields if colon}
        if "name" in values:
            found.append((entry, values))
    return found


def names(project):
    """Every part has a name of its own, and every name that a part refers to is there."""
    found = []
    for config, section in sections(project, tables.AIRCRAFT + "/**/config/*.cfg", "*"):
        lines = {}
        for entry, values in parts(section):
            name = values["name"].lower()
            if name in lines:
                found.append(problem(config.name, "the name %s is already on line %d" % (values["name"], lines[name]),
                                     section.name, entry.key, entry.line))
            lines.setdefault(name, entry.line)
        for entry, values in parts(section):
            for key in tables.REFERENCES:
                for name in cfg.split(values.get(key.lower(), "")):
                    if name.strip() and name.strip().lower() not in lines:
                        found.append(problem(config.name, "%s: found %s, wanted the name of a part of this section"
                                             % (key, name.strip()), section.name, entry.key, entry.line))
    return found


def places(project):
    """(file, section, key, line, name, (z, x, y)) of everything that has a side."""
    for files, pattern, key, field, first in tables.PLACES:
        for config, section in sections(project, tables.AIRCRAFT + files, pattern):
            for entry in section.entries:
                if entry.key.lower().startswith(key.lower() + "."):
                    values = dict(parts(section)).get(entry) if field else None
                    text = (values or {}).get(field.lower(), "") if field else entry.value
                    numbers = cfg.split(text)[first:first + 3]
                    if len(numbers) == 3 and all(cfg.NUMBER.fullmatch(number.strip()) for number in numbers):
                        yield (config.name, section.name, entry.key, entry.line, (values or {}).get("name", ""),
                               tuple(float(number) for number in numbers))


def mirrored(project):
    """What is on one side is on the other too, at the same distance: the aircraft is symmetrical."""
    found, seen = [], list(places(project))
    for file, section, key, line, name, (z, x, y) in seen:
        others = [place for other, where, _, _, _, place in seen if (other, where) == (file, section)]
        if x and (z, -x, y) not in others:
            found.append(problem(file, "%s is at %s, wanted another at %s on the other side"
                                 % (name or key, ", ".join(map(short, (z, x, y))), ", ".join(map(short, (z, -x, y)))),
                                 section, key, line))
    return found

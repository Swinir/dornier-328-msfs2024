"""The check on the aircraft's cameras. tools/checks.py runs it with the others.

Without an eye point the pilot's eyes are at the datum, which is under the ground on this aircraft: so it was in the
first flight. What the documentation asks for is in tools/check_tables.py.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cfg  # noqa: E402
import check_tables as tables  # noqa: E402
from check_files import problem, sections  # noqa: E402

FILES = tables.AIRCRAFT + "/**/config/cameras.cfg"


def told(section, key):
    entry = section.entry(key)
    return cfg.unquote(entry.value) if entry else ""


def three(text):
    parts = [part.strip() for part in text.split(",")]
    return len(parts) == 3 and all(cfg.NUMBER.fullmatch(part) for part in parts)


def faults(section, seen):
    """(key, what is wrong) in one camera. `seen` holds the names of those before it: (key, name) -> its section."""
    for key in tables.CAMERA_KEYS:
        if section.entry(key) is None:
            yield key, "found none, wanted one"
        elif key.startswith("Initial") and not three(told(section, key)):
            yield key, "found %s, wanted three numbers" % told(section, key)
        elif key in ("Title", "GUID"):
            other = seen.setdefault((key, told(section, key).lower()), section.name)
            if other != section.name:
                yield key, "found the one of %s, wanted its own" % other
    kind = told(section, "Category"), told(section, "SubCategory")
    if section.name.endswith(".0") and kind != ("Cockpit", "Pilot"):
        yield "Category", "found %s and %s, wanted Cockpit and Pilot for the first camera" % kind


def cameras(project):
    """The pilot's eyes have a place, the views that a cockpit must have are there, and each camera is whole."""
    found = []
    for config, section in sections(project, FILES, "VIEWS"):
        if not three(told(section, "eyepoint")):
            found.append(problem(config.name, "found %s, wanted three numbers: without them the pilot's eyes are at "
                                 "the datum (%s)" % (told(section, "eyepoint") or "none", tables.CAMERAS), section.name,
                                 "eyepoint", section.line))
    seen, items, name = {}, set(), None
    for config, section in sections(project, FILES, "CAMERADEFINITION.*"):
        name = config.name
        items.add(told(section, "SubCategoryItem"))
        for key, wrong in faults(section, seen):
            entry = section.entry(key)
            found.append(problem(name, "%s (%s)" % (wrong, tables.CAMERAS), section.name, key,
                                 entry.line if entry else section.line))
    missing = [item for item in tables.CAMERA_ITEMS if item not in items]
    if name and missing:
        found.append(problem(name, "found no camera for %s, wanted one for each (%s)"
                             % (", ".join(missing), tables.CAMERA_GUIDE)))
    return found

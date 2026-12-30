"""Reads data/do328-110.json, the real aircraft's numbers, and converts their units.

Every tool and test takes the aircraft's numbers from here: get("geometry.wingspan", "ft").
The file's shape is checked by tests/datasheet_test.py; docs/AIRCRAFT.md is written from it by
tools/make_aircraft_doc.py.
"""
import json
import pathlib

PATH = pathlib.Path(__file__).resolve().parent.parent / "data" / "do328-110.json"
CONFIDENCES = ("type certificate", "manufacturer", "secondary", "estimate")

# unit the data sheet uses -> {unit asked for: factor}
FACTORS = {
    "m": {"ft": 1 / 0.3048, "in": 1 / 0.0254},
    "m2": {"ft2": 1 / 0.3048 ** 2},
    "kg": {"lb": 1 / 0.45359237},
    "kg/h": {"lb/h": 1 / 0.45359237},
    "L": {"gal": 1 / 3.785411784},
    "kW": {"hp": 1 / 0.745699872},
    "km/h": {"kt": 1 / 1.852},
    "kt": {"km/h": 1.852, "m/s": 1852 / 3600},
    "m/s": {"ft/min": 60 / 0.3048, "kt": 3600 / 1852},
    "kPa": {"psi": 1 / 6.894757293, "psf": 144 / 6.894757293},
    "Nm": {"ftlb": 1 / 1.3558179483},
}


def load(path=PATH):
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def convert(value, unit, wanted):
    """A value in the data sheet's unit, as the unit asked for."""
    if wanted in (None, unit):
        return value
    try:
        return value * FACTORS[unit][wanted]
    except KeyError:
        raise ValueError("no conversion from %s to %s" % (unit, wanted)) from None


def get(name, unit=None, sheet=None):
    """The value called name, in its own unit or the one asked for."""
    values = (sheet or load())["values"]
    if name not in values:
        raise KeyError("the data sheet has no %s" % name)
    entry = values[name]
    return convert(entry["value"], entry["unit"], unit)


def problems(sheet):
    """What is wrong with a data sheet's shape, as sentences. Nothing means it is well formed."""
    found = []
    sources = sheet.get("sources", {})
    for key, source in sources.items():
        if not source.get("title"):
            found.append("source %s has no title" % key)
    for name, entry in sheet.get("values", {}).items():
        for field in ("value", "unit", "source", "confidence"):
            if field not in entry:
                found.append("%s has no %s" % (name, field))
        if entry.get("confidence") not in CONFIDENCES:
            found.append("%s: confidence must be one of %s" % (name, ", ".join(CONFIDENCES)))
        if entry.get("confidence") == "estimate":
            if not entry.get("how"):
                found.append("%s is an estimate and does not say how" % name)
        elif entry.get("source") not in sources:
            found.append("%s names a source that is not listed: %s" % (name, entry.get("source")))
        if "." not in name:
            found.append("%s: a name is group.item, such as geometry.wingspan" % name)
        for other in entry.get("also", []):
            if other.get("source") not in sources or "value" not in other:
                found.append("%s: an 'also' entry needs a value and a listed source" % name)
    return found

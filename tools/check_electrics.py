"""The check on the electrics of systems.cfg. tools/checks.py runs it with the others.

The simulator does not say when a supplier or a consumer lacks a number that the documentation calls required. What it
does then is not documented: the first build of this aircraft, which lacked some, made the simulator crash while it read
this section. The numbers may be in the part itself or in a supplier.N or consumer.N that it names. The lists are in
tools/check_tables.py.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import check_tables as tables  # noqa: E402
from check_files import problem, sections  # noqa: E402
from check_names import parts  # noqa: E402

FILES = tables.AIRCRAFT + "/**/config/systems.cfg"
SUPPLIERS, CONSUMERS = ("supplier", "generator", "externalpower"), ("consumer", "circuit")


def supply_fault(values):
    """What a supplier lacks, or None. Without SType it is one of alternating current."""
    kind = values.get("stype", "AC").upper()
    if kind not in tables.SUPPLIER_KEYS:
        return "SType: found %s, wanted one of %s" % (values["stype"], ", ".join(tables.SUPPLIER_KEYS))
    missing = [key for key in tables.SUPPLIER_KEYS[kind] if not values.get(key.lower())]
    if missing:
        return "found no %s, wanted one for a supplier of the type %s" % (" and no ".join(missing), kind)
    if kind == "AC" and not any(values.get(key.lower()) for key in tables.SUPPLIER_TURNS) and \
            sum(bool(values.get(key.lower())) for key in tables.SUPPLIER_POLES) < 2:
        return "found no %s, wanted one, or two of %s" % (tables.SUPPLIER_TURNS[0], ", ".join(tables.SUPPLIER_POLES))
    return None


def load_fault(values):
    """What a consumer lacks, or None: two of the four numbers give the others."""
    if values.get("ctype", "").lower() == "battery" and not values.get("capacity"):
        return "found no Capacity, wanted one for a battery"
    there = [key for key in tables.CONSUMER_KEYS if values.get(key.lower())]
    if values.get("resistancemin") and values.get("resistancemax"):
        there.append("ResistanceMin and ResistanceMax")
    if len(there) < 2:
        return "found %s, wanted two of %s" % (there[0] if there else "nothing", ", ".join(tables.CONSUMER_KEYS))
    return None


def fault(kind, values):
    """What is wrong with one part, or None."""
    if kind in SUPPLIERS and not values.get("suppliercfg"):
        return supply_fault(values)
    if kind == "circuit":
        if not values.get("type"):
            return "found no Type, wanted one"
        if ":" in values["type"]:
            return "Type: found %s, wanted the name alone: circuits of a type count in their order" % values["type"]
    if kind in CONSUMERS and not values.get("consumercfg"):
        return load_fault(values)
    return None


def without_power(project):
    """The autopilot and each radio that is switched on but has no circuit of its type in any part of the aircraft."""
    there = {values.get("type", "").upper() for _, section in sections(project, FILES, "ELECTRICAL")
             for entry, values in parts(section) if entry.key.lower().startswith("circuit.")}
    wanted = [(config, section, entry, tables.RADIO_CIRCUITS.get(entry.key.lower().partition(".")[0]))
              for config, section in sections(project, FILES, "RADIOS") for entry in section.entries]
    wanted += [(config, section, entry, "CIRCUIT_AUTOPILOT")
               for config, section in sections(project, FILES, "AUTOPILOT") for entry in section.entries
               if entry.key.lower() == "autopilot_available" and entry.value.strip() == "1"]
    return [problem(config.name, "found no circuit of the type %s, wanted one: without it this has no power, and the "
                    "simulator does not say so (%s)" % (kind, tables.ELECTRICS), section.name, entry.key, entry.line)
            for config, section, entry, kind in wanted if kind and kind not in there]


def electrics(project):
    """Each supplier and consumer has the numbers that it needs, and only a bus is on more than one line."""
    found, buses, ends = without_power(project), set(), []
    for config, section in sections(project, FILES, "ELECTRICAL"):
        for entry, values in parts(section):
            kind = entry.key.lower().partition(".")[0]
            wrong = fault(kind, values)
            if wrong:
                found.append(problem(config.name, "%s (%s)" % (wrong, tables.ELECTRICS), section.name, entry.key,
                                     entry.line))
            if kind == "bus":
                buses.add(values.get("name", "").lower())
            if kind == "line":
                names = values.get("connection", "").partition("(")[2].rstrip(") ") or values.get("connection", "")
                ends += [(name.strip(), config, section, entry) for name in names.split(",")]
    used = set()
    for name, config, section, entry in ends:
        if name.lower() in used - buses:
            found.append(problem(config.name, "Connection: %s is on another line already, wanted one line for all but a "
                                 "bus (%s)" % (name, tables.ELECTRICS), section.name, entry.key, entry.line))
        used.add(name.lower())
    return found

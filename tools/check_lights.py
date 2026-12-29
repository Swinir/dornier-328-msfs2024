"""The check on the lights of systems.cfg. tools/checks.py runs it with the others.

A light names its circuit by `Index`, and that is a trap: it is the circuit's number among those of the light's own
type, not the N of its circuit.N. With 0, or without the key, the light joins a general group that a change to any light
circuit switches. The simulator says nothing in either case. The lists are in tools/check_tables.py.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cfg  # noqa: E402
import check_tables as tables  # noqa: E402
from check_files import problem, sections  # noqa: E402
from check_names import parts  # noqa: E402

FILES = tables.AIRCRAFT + "/**/config/systems.cfg"


def circuits(project):
    """How many circuits there are of each type, in all parts of the aircraft: the simulator merges their files."""
    count = {}
    for _, section in sections(project, FILES, "ELECTRICAL"):
        for entry, values in parts(section):
            if entry.key.lower().startswith("circuit."):
                kind = values.get("type", "").upper()
                count[kind] = count.get(kind, 0) + 1
    return count


def fault(values, count):
    """What is wrong with one light, or None."""
    missing = [key for key in tables.LIGHT_KEYS if not values.get(key.lower())]
    if missing:
        return "found no %s, wanted one (%s)" % (" and no ".join(missing), tables.SYSTEMS)
    kind = int(values["type"]) if values["type"].isdigit() else 0
    if kind == tables.AMBIENT:
        return None
    if kind not in tables.LIGHT_CIRCUITS:
        return "Type: found %s, wanted 1 to %d (%s)" % (values["type"], tables.AMBIENT, tables.SYSTEMS)
    circuit = "CIRCUIT_LIGHT_" + tables.LIGHT_CIRCUITS[kind]
    there, index = count.get(circuit, 0), values.get("index", "nothing")
    if not there:
        return "found no circuit of the type %s, wanted one for this light" % circuit
    if not index.isdigit() or not 1 <= int(index) <= there:
        return ("Index: found %s, wanted 1 to %d: it counts the circuits of the type %s and is not the number of a "
                "circuit.N; 0 or none lets every light circuit switch this light (%s)"
                % (index, there, circuit, tables.SYSTEMS))
    return None


def lights(project):
    """Each light has the keys it needs and is on a circuit of its own type that is there."""
    found, count = [], circuits(project)
    for config, section in sections(project, FILES, "LIGHTS"):
        for entry in section.entries:
            if entry.key.lower().startswith("lightdef."):
                fields = [field.partition(":") for field in cfg.split(entry.value, "#")]
                wrong = fault({key.strip().lower(): value.strip() for key, _, value in fields}, count)
                if wrong:
                    found.append(problem(config.name, wrong, section.name, entry.key, entry.line))
    return found

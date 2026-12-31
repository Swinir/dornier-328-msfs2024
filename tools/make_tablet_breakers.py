"""Writes the tablet app's list of the circuit breakers: tablet/src/pages/electrics/breakers.json.
Usage: python tools/make_tablet_breakers.py [--check]

The bus and the amperes of each come from the systems (systems/core/src/electrics/breakers.rs), its name from the 3D
panels (tools/blender/panels/breaker_names.py). --check writes nothing and exits 1 when the list is out of date.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from blender.panels import breaker_names  # noqa: E402

SYSTEMS = ROOT / "systems/core/src/electrics/breakers.rs"
FILE = ROOT / "tablet/src/pages/electrics/breakers.json"
BUSES = {"Emergency": "EMERG", "Bus1": "BUS_1", "Bus2": "BUS_2", "Essential": "ESS", "Extra1": "NON_ESS_1",
         "Extra2": "NON_ESS_2"}         # as systems/sim/src/writes.rs calls them, and there the inverters' INV_BUS_1


def variable(place):
    """The name of its variable, as breaker() in systems/sim/src/reads.rs makes it."""
    row, number = place[0], place[1:]
    if row in "ABCDE":
        return "BREAKER_%s%02d" % (row, int(number))
    return "BREAKER_%s_%s" % ("WALL_L" if row in "FGIKL" else "WALL_R" if row in "MNOPQR" else "REAR", place)


def table(source):
    """(bus, "place:amperes ...") of each bus and of each inverter, as the systems have them."""
    direct = source[source.index("const TABLE"):]
    inverted = re.search(r'const INVERTED: \[&str; 2\] = \["([^"]+)", "([^"]+)"\]', source)
    return [(BUSES[bus], places) for bus, places in re.findall(r'\(Bus::(\w+),\s*"([^"]+)"\)',
                                                              direct[:direct.index("];")], re.S)] + [
        ("INV_BUS_%d" % number, places) for number, places in enumerate(inverted.groups(), 1)]


def text():
    rows = []
    for bus, places in table(SYSTEMS.read_text(encoding="utf-8")):
        for place, size in re.findall(r"(\w+):([\d.]+)", places):
            name = breaker_names.places(place[0])[int(place[1:]) - 1][0].replace("-\n", "-").replace("\n", " ")
            rows.append(json.dumps([bus, place, name, size, variable(place)]))
    about = "Written by tools/make_tablet_breakers.py. Bus, place, name, amperes, variable."
    return '{\n"about": %s,\n"breakers": [\n%s\n]\n}\n' % (json.dumps(about), ",\n".join(rows))


def main(args):
    if FILE.is_file() and FILE.read_bytes() == text().encode():
        return 0
    if "--check" in args:
        print("%s: out of date: run python tools/make_tablet_breakers.py" % FILE.relative_to(ROOT).as_posix())
        return 1
    FILE.write_text(text(), encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

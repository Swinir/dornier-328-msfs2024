"""Writes the figures of the tablet app's load sheet: tablet/src/pages/loading.json.
Usage: python tools/make_tablet_loading.py [--check]

The empty aircraft, the stations and the tanks come from flight_model.cfg as the package has it, the limits from the
data sheet. All in pounds, feet aft of the datum, gallons, and percent of the mean chord. --check writes nothing and
exits 1 when the file is out of date.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402

FILE = ROOT / "tablet/src/pages/loading.json"
SEATS = {"Rows 1 and 2": "1_2", "Rows 3 and 4": "3_4", "Rows 5 to 8": "5_8", "Rows 9 to 11": "9_11", "Row 12": "12"}
HOLDS = {"Front baggage": "forward", "Rear baggage": "aft"}


def pounds(name):
    return round(datasheet.get("weights." + name, "lb"))


def edge(kind, points):
    """The corners of a forward limit, (pounds, percent), from the lightest aircraft to the heaviest."""
    first = datasheet.get("cg.forward_limit_%s_light" % kind)
    bend = round(datasheet.get("cg.forward_limit_%s_light_weight" % kind, "lb"))
    rows = [(pounds("min_flight"), first), (bend, first)]
    return rows + [(pounds(weight), datasheet.get("cg.forward_limit_%s_at_%s" % (kind, name)))
                   for name, weight in points]


def figures():
    flight = cfg.parse(make_package.files()["common/config/flight_model.cfg"])
    stations = []
    for number, _ in flight.numbered("WEIGHT_AND_BALANCE", "station_load"):
        weight, back, _, _, name, _ = flight.list("WEIGHT_AND_BALANCE", "station_load.%d" % number)
        row = {"station": number + 1, "name": name, "arm": -float(back)}        # the sim counts them from 1
        if name in SEATS:
            row["seats"] = datasheet.get("payload.rows_%s_seats" % SEATS[name])
        elif name in HOLDS:
            row["most"] = pounds("baggage_%s_max" % HOLDS[name])
        stations.append(row)
    tanks = []
    for number, text in flight.numbered("FUEL_SYSTEM", "Tank"):
        words = dict(part.strip().split(":", 1) for part in text.split("#"))
        tanks.append({"tank": number, "name": words["Name"], "gallons": float(words["Capacity"]),
                      "arm": -float(words["Position"].split(",")[0])})
    points = [("mzfw", "max_zero_fuel"), ("mlw", "max_landing"), ("mtow", "max_takeoff")]
    return {
        "about": "Written by tools/make_tablet_loading.py. Pounds, feet aft of the datum, gallons, percent of chord.",
        "empty": float(flight.list("WEIGHT_AND_BALANCE", "empty_weight")[0]),
        "empty_arm": -float(flight.list("WEIGHT_AND_BALANCE", "empty_weight_CG_position")[0]),
        "chord": round(datasheet.get("geometry.mac_length", "ft"), 4),
        "chord_from": round(datasheet.get("geometry.mac_leading_edge_station", "ft"), 4),
        "passenger": round(datasheet.get("payload.passenger_winter", "lb")),
        "limits": {name: pounds("max_" + name) for name in ("zero_fuel", "ramp", "takeoff", "landing")}
        | {"least": pounds("min_flight")},
        "forward": edge("takeoff_landing", points + [("max_ramp", "max_ramp")]),
        "aft": datasheet.get("cg.aft_limit_takeoff_landing"),
        "stations": stations, "tanks": tanks}


def text():
    return json.dumps(figures(), indent=1) + "\n"


def main(args):
    if FILE.is_file() and FILE.read_bytes() == text().encode():
        return 0
    if "--check" in args:
        print("%s: out of date: run python tools/make_tablet_loading.py" % FILE.relative_to(ROOT).as_posix())
        return 1
    FILE.write_text(text(), encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

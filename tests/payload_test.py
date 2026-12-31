"""The payload stations: where passengers and baggage sit, and the centre of gravity they give.

The loads are worked out from flight_model.cfg as the sim reads it: the empty aircraft, the crew, the stations and
full tanks. The limits are those for take-off and landing."""
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import make_package  # noqa: E402
from blender.cabin import places  # noqa: E402

SEATS = {"Rows 1 and 2": "1_2", "Rows 3 and 4": "3_4", "Rows 5 to 8": "5_8", "Rows 9 to 11": "9_11",
         "Row 12": "12"}
BAGGAGE = {"Front baggage": "weights.baggage_forward_max", "Rear baggage": "weights.baggage_aft_max"}


def load():
    """(the config, name -> (weight in lb, feet aft of the datum, kind))."""
    flight = cfg.parse(make_package.files()["common/config/flight_model.cfg"])
    stations = {}
    for number, _ in flight.numbered("WEIGHT_AND_BALANCE", "station_load"):
        parts = flight.list("WEIGHT_AND_BALANCE", "station_load.%d" % number)
        stations[parts[4]] = (float(parts[0]), -float(parts[1]), int(parts[5]))
    return flight, stations


class PayloadStations(unittest.TestCase):
    def setUp(self):
        self.flight, self.stations = load()

    def number(self, key):
        return float(self.flight.list("WEIGHT_AND_BALANCE", key)[0])

    def weigh(self, extra, fuel):
        """(weight in lb, centre of gravity in percent of the chord) with the pilots, these loads in lb and fuel."""
        items = [(self.number("empty_weight"), -self.number("empty_weight_CG_position"))]
        items += [(self.stations[name][0], self.stations[name][1]) for name in ("Pilot", "Copilot")]
        items += [(pounds, self.stations[name][1]) for name, pounds in extra.items()]
        items.append((datasheet.get("fuel.usable", "lb") if fuel else 0, -self._tank()))
        weight = sum(pounds for pounds, _ in items)
        arm = sum(pounds * at for pounds, at in items) / weight
        chord = datasheet.get("geometry.mac_length", "ft")
        return weight, 100 * (arm - datasheet.get("geometry.mac_leading_edge_station", "ft")) / chord

    def _tank(self):
        """Feet from the datum, forwards positive, of the tanks: they are all at one place along the fuselage."""
        return float(self.flight.get("FUEL_SYSTEM", "Tank.1").split("#Position:")[1].split(",")[0])

    def passengers(self, count):
        """This many, filling the rows from the front."""
        each, loads = datasheet.get("payload.passenger_winter", "lb"), {}
        for name, rows in SEATS.items():
            here = min(count, datasheet.get("payload.rows_%s_seats" % rows))
            loads[name], count = here * each, count - here
        return loads

    def baggage(self):
        return {name: datasheet.get(key, "lb") for name, key in BAGGAGE.items()}

    def test_the_stations_sit_where_the_data_sheet_has_them(self):
        keys = {"Jump seat": "jump_seat", "Front baggage": "baggage_front", "Rear baggage": "baggage_rear"}
        keys.update({name: "rows_" + rows for name, rows in SEATS.items()})
        self.assertEqual(int(self.number("max_number_of_stations")), len(keys) + 2)
        self.assertEqual(len(self.stations), len(keys) + 2)
        for name, key in keys.items():
            self.assertAlmostEqual(self.stations[name][1], datasheet.get("payload.%s_arm" % key, "ft"), 2, name)
            self.assertEqual(self.stations[name][0], 0, name + " starts empty")
            self.assertEqual(self.stations[name][2], 6 if name in BAGGAGE else 3, name)

    def test_there_is_a_station_seat_for_every_seat(self):
        seats = sum(datasheet.get("payload.rows_%s_seats" % rows) for rows in SEATS.values())
        self.assertEqual(seats, datasheet.get("cabin.seats"))

    def test_the_seats_of_the_model_stand_at_their_stations(self):
        """The single seats on the left begin beside the second pair. The seat plan and the doors do not agree by up to
        0.3 m (tools/blender/cabin/places.py), nor do the loading disc's angles give more."""
        seats = [(row, front) for row, front in enumerate(places.SEATS_RIGHT, 1) for _ in places.CENTRES_RIGHT]
        seats += [(row, front) for row, front in enumerate(places.SEATS_LEFT, 2)]
        seats += [(12, places.SEATS_LAST) for _ in places.CENTRES_LAST]
        nose = datasheet.get("geometry.nose_station")
        for name, rows in SEATS.items():
            first, last = int(rows.split("_")[0]), int(rows.split("_")[-1])
            middles = [front + places.SEAT_DEPTH / 2 for row, front in seats if first <= row <= last]
            self.assertEqual(len(middles), datasheet.get("payload.rows_%s_seats" % rows), name)
            arm = datasheet.get("payload.rows_%s_arm" % rows)
            self.assertAlmostEqual(nose + sum(middles) / len(middles), arm, delta=0.32, msg=name)

    def test_a_full_cabin_and_full_baggage_are_inside_the_limits_with_and_without_fuel(self):
        for fuel in (True, False):
            _, percent = self.weigh(dict(self.passengers(30), **self.baggage()), fuel)
            self.assertGreater(percent, datasheet.get("cg.forward_limit_takeoff_landing_at_max_ramp"))
            self.assertLess(percent, datasheet.get("cg.aft_limit_takeoff_landing"))

    def test_the_crew_alone_is_inside_the_limits(self):
        for fuel in (True, False):
            _, percent = self.weigh({}, fuel)
            self.assertGreater(percent, datasheet.get("cg.forward_limit_takeoff_landing_light"))
            self.assertLess(percent, datasheet.get("cg.aft_limit_takeoff_landing"))

    def test_everything_on_board_is_more_than_the_zero_fuel_weight_allows(self):
        everything = dict(self.passengers(32), **self.baggage())
        everything["Jump seat"] = datasheet.get("payload.passenger_winter", "lb")
        weight, _ = self.weigh(everything, False)
        self.assertGreater(weight, datasheet.get("weights.max_zero_fuel", "lb"))


if __name__ == "__main__":
    unittest.main()

"""The fuel tanks of flight_model.cfg: they hold what the data sheet says, and the aircraft stays inside its limits of
the centre of gravity from full tanks to empty ones."""
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tests"))
import datasheet  # noqa: E402
from payload_test import load  # noqa: E402

KINDS = {"Inner": "tank_inner_wing", "Outer": "tank_outer_wing", "Feeder": "tank_feeder"}
LITRES = 3.785411784  # in a gallon
# Weight in kg and the forward limit in percent of the chord, joined by straight lines: the type certificate's points.
FORWARD = [(datasheet.get(weight, "kg"), datasheet.get("cg.forward_limit_flight_" + limit)) for weight, limit in (
    ("cg.forward_limit_flight_light_weight", "light"), ("weights.max_zero_fuel", "at_mzfw"),
    ("weights.max_landing", "at_mlw"), ("weights.max_takeoff", "at_mtow"))]


def forward_limit(weight):
    if weight <= FORWARD[0][0]:
        return FORWARD[0][1]
    for (low, one), (high, other) in zip(FORWARD, FORWARD[1:]):
        if weight <= high:
            return one + (other - one) * (weight - low) / (high - low)
    return FORWARD[-1][1]


class Tanks(unittest.TestCase):
    def setUp(self):
        self.flight, self.stations = load()
        self.tanks = {}  # name -> (kg, feet aft of the datum, feet to the right)
        for _, text in self.flight.numbered("FUEL_SYSTEM", "Tank"):
            values = dict(part.split(":", 1) for part in text.replace(" ", "").split("#") if ":" in part)
            z, x, _ = (float(one) for one in values["Position"].split(","))
            kilos = float(values["Capacity"]) * LITRES * datasheet.get("fuel.density")
            self.tanks[values["Name"]] = kilos, -z, x

    def test_each_tank_holds_what_the_data_sheet_says(self):
        self.assertEqual(set(self.tanks), {side + kind for side in ("Left", "Right") for kind in KINDS})
        for name, (kilos, _, _) in self.tanks.items():
            kind = name.removeprefix("Left").removeprefix("Right")
            self.assertAlmostEqual(kilos, datasheet.get("fuel." + KINDS[kind], "kg"), delta=0.5, msg=name)

    def test_all_together_hold_the_usable_fuel(self):
        self.assertAlmostEqual(sum(kilos for kilos, _, _ in self.tanks.values()), datasheet.get("fuel.usable", "kg"),
                               delta=1)

    def test_left_and_right_lie_alike(self):
        for kind in KINDS:
            (left, back, out), (right, behind, side) = self.tanks["Left" + kind], self.tanks["Right" + kind]
            self.assertEqual((left, back, out), (right, behind, -side), kind)

    def test_the_centre_of_gravity_stays_inside_the_limits_from_full_to_empty(self):
        """With the crew alone, and with as much cabin load as the greatest take-off weight leaves with this fuel."""
        number = [float(self.flight.list("WEIGHT_AND_BALANCE", key)[0]) for key in
                  ("empty_weight", "empty_weight_CG_position")]
        kilo = datasheet.get("weights.empty", "lb") / datasheet.get("weights.empty", "kg")
        crew = [(self.stations[name][0] / kilo, self.stations[name][1]) for name in ("Pilot", "Copilot")]
        rows = [at for name, (_, at, kind) in self.stations.items() if kind == 3 and name != "Jump seat"]
        light = [(number[0] / kilo, -number[1])] + crew
        chord, first = (datasheet.get("geometry.mac_" + one, "ft") for one in ("length", "leading_edge_station"))
        # the inner tank runs empty first, then the outer one, then the feeder: AOM volume 2, PDF page 383
        for left_over in range(0, 101, 5):
            stays, fuel = datasheet.get("fuel.usable", "kg") * left_over / 100, []
            for kind in ("Feeder", "Outer", "Inner"):
                for side in ("Left", "Right"):
                    kilos, at, _ = self.tanks[side + kind]
                    fuel.append((min(kilos, stays / (2 if side == "Left" else 1)), at))
                    stays -= fuel[-1][0]
            here = sum(kilos for kilos, _ in light + fuel)
            room = min(datasheet.get("weights.max_takeoff", "kg") - here,
                       datasheet.get("weights.max_zero_fuel", "kg") - sum(kilos for kilos, _ in light))
            for cabin in ([], [(room / len(rows), at) for at in rows]):
                items = light + fuel + cabin
                weight = sum(kilos for kilos, _ in items)
                percent = 100 * (sum(kilos * at for kilos, at in items) / weight - first) / chord
                with self.subTest(fuel=left_over, cabin=bool(cabin), weight=round(weight)):
                    self.assertGreater(percent, forward_limit(weight))
                    self.assertLess(percent, datasheet.get("cg.aft_limit_flight"))


if __name__ == "__main__":
    unittest.main()

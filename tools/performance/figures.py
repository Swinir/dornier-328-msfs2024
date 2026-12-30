"""The figures of data/performance-targets.json: one function for each, by the same name.

Each takes the Aircraft, g (the data sheet's get) and the assumptions, and gives the figure in the unit that the targets
file names for it. The crew's speeds, propeller settings and weights are the ones of the maker's figure, from the data
sheet: a climb rate flown at 11.7 t is worked out at 11.7 t.
"""
import functools

from . import air, flight

KT, FT, FT_MIN = air.KT, air.FT, air.FT_MIN
CONTINUOUS = 1.0  # of the torque: allowed for as long as wanted below 85 % NP, engine.torque_max_continuous_at_85_np


def rpm(g, phase):
    return g("operations.propeller_rpm_" + phase)


def normal_climb(g):
    """The crew's schedule: an indicated speed, then a Mach number. Height -> true airspeed."""
    change, mach, speed = g("operations.climb_mach_altitude"), g("operations.climb_mach"), g("operations.climb_speed")
    return lambda height: air.true_speed(speed * KT, height) if height < change else mach * air.sound(height)


def stall_speed_clean(a, g, assumed):
    return flight.stall_speed(a, g("weights.max_takeoff")) / KT


def stall_speed_landing(a, g, assumed):
    return flight.stall_speed(a, g("weights.max_takeoff"), g("operations.flaps_landing")) / KT


def stall_speed_takeoff(a, g, assumed):
    return flight.stall_speed(a, g("weights.max_takeoff"), g("operations.flaps_takeoff")) / KT


def max_cruise_speed(a, g, assumed):
    height, turns = g("performance.max_cruise_speed_altitude"), rpm(g, "cruise")
    mass = assumed["max_cruise_mass"] * g("weights.max_takeoff")
    return flight.level_speed(a, mass, height, a.power(height, turns, CONTINUOUS), turns) / KT


def cruise_speed_at_flown_torque(a, g, assumed):
    height, turns = g("performance.max_cruise_speed_altitude"), rpm(g, "cruise")
    power = a.power(height, turns, g("engine.torque_cruise_20000ft") / 100)
    return flight.level_speed(a, assumed["cruise_mass"], height, power, turns) / KT


def cruise_flow(a, mass, height, indicated, turns):
    """True airspeed and kg/h of each engine at this indicated speed, or at the fastest that the engines can hold."""
    speed, most = air.true_speed(indicated * KT, height), a.power(height, turns, CONTINUOUS)
    power = flight.power_needed(a, mass, speed, height, turns)
    if power > most:
        speed, power = flight.level_speed(a, mass, height, most, turns), most
    return speed, a.fuel_flow(power, height)


def fuel_flow_20000ft(a, g, assumed):
    return cruise_flow(a, assumed["cruise_mass"], g("performance.max_cruise_speed_altitude"),
                       g("performance.cruise_20000ft_ias"), rpm(g, "cruise"))[1]


def fuel_flow_31000ft(a, g, assumed):
    return cruise_flow(a, assumed["cruise_mass"], g("limits.max_operating_altitude"),
                       g("performance.cruise_31000ft_ias"), rpm(g, "cruise"))[1]


def climb_sea_level(a, g, assumed):
    turns, speed = rpm(g, "climb"), g("operations.performance_climb_speed") * KT
    return flight.climb_rate(a, g("weights.max_takeoff"), 0, speed, a.power(0, turns, CONTINUOUS), turns,
                             schedule=lambda height: air.true_speed(speed, height)) / FT_MIN


def climb_one_engine(a, g, assumed):
    """Clean, at the heavy end of the published speeds, with the maximum continuous power at 100 % NP."""
    turns, speed = rpm(g, "takeoff"), g("performance.single_engine_climb_speed_max") * KT
    power = a.power(0, turns, g("engine.torque_max_continuous_at_100_np") / 100)
    return flight.climb_rate(a, g("weights.max_takeoff"), 0, speed, power, turns, engines=1,
                             schedule=lambda height: air.true_speed(speed, height)) / FT_MIN


@functools.cache
def test_climb(a, g):
    return flight.climb(a, g("performance.test_flight_ramp_weight"), g("limits.max_operating_altitude"),
                        normal_climb(g), rpm(g, "climb"), CONTINUOUS)


def climb_at(feet):
    def rate(a, g, assumed):
        return min(test_climb(a, g)["rows"], key=lambda row: abs(row[0] - feet * FT))[1] / FT_MIN
    return rate


climb_15000ft, climb_22000ft, climb_31000ft = climb_at(15000), climb_at(22000), climb_at(31000)


def time_to_31000ft(a, g, assumed):
    return test_climb(a, g)["seconds"] / 60


def service_ceiling(a, g, assumed):
    return flight.ceiling(a, g("weights.max_takeoff"), rpm(g, "climb"), CONTINUOUS) / FT


def field(a, g, assumed, mass, speeds):
    """The longer of: 115 % of the take-off with both engines, and one engine failing at V1 (rule 25.113)."""
    rest = (a, mass, g("operations.flaps_takeoff"), rpm(g, "takeoff"), [speed * KT for speed in speeds],
            assumed["rolling_friction"], assumed["rotation_time"])
    return max(1.15 * flight.take_off(*rest), flight.take_off(*rest, fails=True))


def take_off_distance(a, g, assumed):
    v1, vr, v2 = (g("performance.%s_test_flight" % name) for name in ("v1", "vr", "v2"))
    safe = g("performance.v2_mtow")
    return field(a, g, assumed, g("weights.max_takeoff"), (safe - v2 + v1, safe - v2 + vr, safe))


def take_off_distance_test_flight(a, g, assumed):
    return field(a, g, assumed, g("performance.test_flight_ramp_weight"),
                 [g("performance.%s_test_flight" % name) for name in ("v1", "vr", "v2")])


def flight_range(a, g, assumed):
    """Climb, cruise at the ceiling until only the reserves are left; the descent counts as cruise."""
    turns, top = rpm(g, "cruise"), g("limits.max_operating_altitude")
    mass = g("weights.max_takeoff")
    load = assumed["range_passengers"] * assumed["passenger_mass"]
    fuel = min(g("fuel.usable"), mass - g("weights.operating_empty") - load)
    empty = mass - fuel
    # the reserves, burnt at about the weight of the landing
    middle = g("performance.max_cruise_speed_altitude")
    speed, flow = cruise_flow(a, empty, middle, g("performance.cruise_20000ft_ias"), turns)
    reserve = a.count * flow * assumed["diversion"] * 1852 / speed / 3600
    speed = flight.least_drag_speed(a, empty, middle)
    holding = a.fuel_flow(flight.power_needed(a, empty, speed, middle, turns), middle)
    reserve += a.count * holding * assumed["hold"] / 60
    climb = flight.climb(a, mass, top, normal_climb(g), rpm(g, "climb"), CONTINUOUS)
    mass, way = mass - climb["fuel"], climb["way"]
    while mass > empty + reserve:
        speed, flow = cruise_flow(a, mass, top, g("performance.cruise_31000ft_ias"), turns)
        burnt = min(50.0, mass - empty - reserve)
        way += speed * 3600 * burnt / (a.count * flow)
        mass -= burnt
    return way / 1000

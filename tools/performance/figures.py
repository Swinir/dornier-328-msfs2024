"""The figures of data/performance-targets.json: one function for each, by the same name.

Each takes the Aircraft, g (the data sheet's get) and the assumptions, and gives the figure in the unit that the targets
file names for it. The crew's speeds, propeller settings and weights are the ones of the maker's figure, from the data
sheet: a climb rate flown at 11.7 t is worked out at 11.7 t.
"""
import functools
import math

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


def field(a, g, assumed, mass):
    """The longer of: 115 % of the take-off with both engines, and one engine failing at V1 (rule 25.113). V2 is the
    stall speed times the ratio of the maker's manual; V1 and VR are as far below it as in the flight test."""
    flaps = g("operations.flaps_takeoff")
    v1, vr, v2 = (g("performance.%s_test_flight" % name) * KT for name in ("v1", "vr", "v2"))
    safe = assumed["v2_stall_ratio"] * flight.stall_speed(a, mass, flaps)
    rest = (a, mass, flaps, rpm(g, "takeoff"), [safe - v2 + v1, safe - v2 + vr, safe],
            assumed["rolling_friction"], assumed["rotation_time"])
    return max(1.15 * flight.take_off(*rest), flight.take_off(*rest, fails=True))


def take_off_distance(a, g, assumed):
    return field(a, g, assumed, g("weights.max_takeoff"))


def take_off_distance_test_flight(a, g, assumed):
    return field(a, g, assumed, g("performance.test_flight_ramp_weight"))


# The maker's manual: one engine, the normal cruise, the climb, the landing.

def one_engine_speed(feet):
    """Level, clean, the other propeller feathered, 100 % NP, at the torque and weight of the manual's row."""
    def speed(a, g, assumed):
        table = g("performance.one_engine_level")
        row = table["ft"].index(feet)
        height, turns = feet * FT, rpm(g, "takeoff")
        power = a.power(height, turns, table["torque"][row] / 100)
        return flight.level_speed(a, table["kg"][row], height, power, turns, engines=1) / KT
    return speed


one_engine_speed_fl050, one_engine_speed_fl100 = one_engine_speed(5000), one_engine_speed(10000)
one_engine_speed_fl150, one_engine_speed_fl200 = one_engine_speed(15000), one_engine_speed(20000)


def one_engine_ceiling(mass):
    """The rate of climb that is left at the ceiling that the manual gives for this weight."""
    def left(a, g, assumed):
        table = g("performance.one_engine_ceiling")
        row = table["kg"].index(mass)
        height, turns, speed = table["ft"][row] * FT, rpm(g, "takeoff"), table["kt"][row] * KT
        power = a.power(height, turns, g("engine.torque_max_continuous_at_100_np") / 100)
        return flight.climb_rate(a, mass, height, air.true_speed(speed, height), power, turns, engines=1) / FT_MIN
    return left


one_engine_ceiling_12000kg, one_engine_ceiling_14000kg = one_engine_ceiling(12000), one_engine_ceiling(14000)


def takeoff_climb_one_engine(a, g, assumed):
    """The gradient in percent where the manual's weight is the most that still climbs: a hot day at a high field."""
    day = g("performance.takeoff_climb_limit_example")
    height = air.height_of_density(air.pressure(day["ft"] * FT) / (air.R * (day["degC"] + 273.15)))
    mass, turns, flaps = day["lb"] * air.LB, rpm(g, "takeoff"), g("operations.flaps_takeoff")
    speed = assumed["v2_stall_ratio"] * flight.stall_speed(a, mass, flaps, height)
    power = a.power(height, turns, day["torque"] / 100)
    return 100 * flight.climb_rate(a, mass, height, speed, power, turns, engines=1, flaps=flaps) / speed


def cruise_fuel(feet):
    """lb/h of both engines together in the normal cruise."""
    def flow(a, g, assumed):
        height, turns = feet * FT, rpm(g, "cruise")
        speed = g("performance.typical_cruise_speed") * KT
        power = flight.power_needed(a, assumed["normal_cruise_mass"], speed, height, turns)
        return a.count * a.fuel_flow(power, height) / air.LB
    return flow


cruise_fuel_fl170, cruise_fuel_fl250, cruise_fuel_fl310 = cruise_fuel(17000), cruise_fuel(25000), cruise_fuel(31000)


def climb_time(feet):
    """Minutes from sea level at the max take-off weight, by the crew's normal schedule."""
    def minutes(a, g, assumed):
        return flight.climb(a, g("weights.max_takeoff"), feet * FT, normal_climb(g), rpm(g, "climb"),
                            CONTINUOUS)["seconds"] / 60
    return minutes


climb_time_fl170, climb_time_fl310 = climb_time(17000), climb_time(31000)


def landing_at(mass):
    def distance(a, g, assumed):
        speed = g("performance.vref_flaps_32_13200kg") * KT * math.sqrt(mass / 13200)
        return flight.landing(a, mass, g("operations.flaps_landing"), speed, math.radians(assumed["approach_angle"]),
                              assumed["flare_load"], assumed["braking_delay"], assumed["braking_friction"])
    return distance


landing_12000kg, landing_13600kg = landing_at(12000), landing_at(13600)

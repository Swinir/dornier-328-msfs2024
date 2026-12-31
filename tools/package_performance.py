"""The flight planner's file: common/config/flight_performance.cfg, which tools/make_package.py writes.

The EFB and the sim's flight planner work out time and fuel from it; it has no effect on how the aircraft flies. For
aircraft without jet engines the sim takes the simple form: lookup tables for climb, cruise and descent. A table is
its headers, parted by colons, then "::" and one row for each pair of the first headers, with a value for each of
the last. Every figure comes from the data sheet, mostly its planner.* rows; lift and drag are those that
flight_model.cfg gives, by tools/performance/.

https://docs.flightsimulator.com/msfs2024/retail/content-configuration/cfg-files/flight_performance.cfg/
tests/flight_performance_test.py holds the file to the manual's trips. The sim's console names what it misses when it
loads the package. It also asks for engine tables that its tool only makes for jets; its own turboprops lack them too.
"""
import math

import cfg
import datasheet
from performance import aircraft as flying

NAME = "common/config/flight_performance.cfg"
PAGE = "https://docs.flightsimulator.com/msfs2024/retail/content-configuration/cfg-files/flight_performance.cfg/"
HEAD = "; Written by tools/make_package.py from tools/package_performance.py and the data sheet. Do not edit by hand."
ANGLES = (-5, 0, 5, 10, 15, 20)     # deg, the angles of attack of the lift and drag tables
CRUISE_WEIGHTS = (22000, 25000, 28000, 31000)   # lb
CRUISE_AT, FAST_AT = 25000, 24000   # lb, the weights that the two cruise figures belong to
# deg C, estimate: the one temperature of the landing table. The manual's curves as read for issue #10 name none.
AIR_TEMPERATURE = 15


def plain(value, decimals=1):
    """A number as the file has it: no more decimals than it needs."""
    return "%g" % (round(value, decimals) + 0.0)


def joined(values, decimals=1):
    return ", ".join(plain(value, decimals) for value in values)


def table(*headers, rows, decimals=1):
    return "%s :: %s" % (" : ".join(joined(head, 3) for head in headers),
                         " : ".join(joined(row, decimals) for row in rows))


def section(name, *pairs):
    return "\n".join(["[%s]" % name] + ["%s = %s" % pair for pair in pairs]) + "\n"


def wing(flight_model, engines, get):
    """Lift and drag clean, as flight_model.cfg gives them."""
    plane = flying.Aircraft(cfg.parse(flight_model, "flight_model.cfg"), cfg.parse(engines, "engines.cfg"), {})
    machs = (0, get("limits.mmo"), 0.7)     # the points of the file's own drag table
    lifts = [plane.lift_at(math.radians(angle)) for angle in ANGLES]
    return section("AIRCRAFT_CONFIGURATION.0", ("configuration_name", '"Clean"'),
                   ("landing_gear_state", 0), ("wing_configuration_ID", 0),
                   ("CL_table_by_Mach_and_AoA", table(machs, ANGLES, rows=[lifts] * len(machs), decimals=4)),
                   ("CD_table_by_Mach_and_AoA", table(machs, ANGLES, decimals=4, rows=[
                       [plane.drag_at(lift, mach) for lift in lifts] for mach in machs])))


def climb(figures, density):
    heights = [0] + figures["ft"]
    return section(
        "CLIMB_PERFORMANCE.0", ("profile_name", '"Normal climb"'), ("fuel_type_idx", 0),
        ("IAS_below_transition", "{speed}"), ("IAS_above_transition", "{speed}"), ("Mach", "{mach}"),
        ("time_to_climb_table_by_initial_weight_and_altitude", table(
            figures["lb"], heights, decimals=0, rows=[[0] + [60 * one for one in row] for row in figures["min"]])),
        ("fuel_to_climb_table_by_initial_weight_and_altitude", table(
            figures["lb"], heights, rows=[[0] + [one / density for one in row] for row in figures["fuel_lb"]])))


def cruise(number, title, heights, speeds, burns, at, growth, density):
    """A cruise profile from its speeds and fuel flows at the weight `at`, which grow by the weight above it."""
    def burn(pounds, height, flow):
        more = flying.along(list(zip(growth["ft"], growth["percent"])), height) / 100 * (pounds - at) / 1000
        return flow * (1 + more) / density
    return section(
        "CRUISE_PERFORMANCE.%d" % number, ("profile_name", '"%s"' % title), ("fuel_type_idx", 0),
        ("cruise_TAS_table_by_weight_and_ISA_dev_and_altitude", table(
            CRUISE_WEIGHTS, [0], heights, decimals=0, rows=[speeds] * len(CRUISE_WEIGHTS))),
        ("cruise_fuel_consumption_table_by_weight_and_ISA_dev_and_altitude", table(
            CRUISE_WEIGHTS, [0], heights,
            rows=[[burn(pounds, *pair) for pair in zip(heights, burns)] for pounds in CRUISE_WEIGHTS])))


def takeoff(pounds, metres):
    """The one take-off distance that is known: at the maximum weight, in standard air at sea level."""
    return section("TAKEOFF_PERFORMANCE", (
        "takeoff_total_distance_table_by_weight_and_OAT_and_altitude",
        table([pounds], [AIR_TEMPERATURE], [0], rows=[[metres / 0.3048]], decimals=0)))


def landing(figures):
    pounds = [kg / 0.45359237 for kg in figures["kg"]]
    rows = [[figures[place][at] / 0.3048 for place in ("sea level", "4000 ft")] for at in range(len(pounds))]
    return section("LANDING_PERFORMANCE", (
        "landing_total_distance_table_by_weight_and_OAT_and_altitude",
        table([round(one) for one in pounds], [AIR_TEMPERATURE], [0, 4000], rows=rows, decimals=0)))


def text(flight_model, engines, sheet=None):
    """The whole file, from the texts of the two config files that give lift and drag."""
    sheet = sheet or datasheet.load()

    def get(name, unit=None):
        return datasheet.get(name, unit, sheet)
    density = get("fuel.density") * 3.785411784 / 0.45359237    # lb in a US gallon, which the tables count in
    normal, descent = get("planner.cruise_normal_fuel"), get("planner.descent_fuel")
    growth = get("planner.cruise_weight_growth")
    fast = (20000, 31000)
    parts = [
        "%s\n; %s\n[VERSION]\nmajor = 1\nminor = 0\n" % (HEAD, PAGE),
        wing(flight_model, engines, get),
        section("ENGINE_PERFORMANCE", ("number_of_engines", plain(get("engine.count"))), ("engine_max_revs", 100),
                ("fuel_density_table", plain(density, 3))),
        section("AIRCRAFT_LIMITS", ("cruise_max_altitude_table_by_weight_and_ISA_dev",
                                    "0 : 0 :: %s" % plain(get("performance.service_ceiling", "ft"), 0))),
        takeoff(round(get("weights.max_takeoff", "lb")), get("performance.takeoff_distance_mtow", "m")),
        climb(get("planner.climb"), density).replace("{speed}", plain(get("operations.climb_speed"))).replace(
            "{mach}", plain(get("operations.climb_mach"), 2)),
        cruise(0, "Normal cruise", normal["ft"], [get("performance.typical_cruise_speed")] * len(normal["ft"]),
               normal["lb/h"], CRUISE_AT, growth, density),
        cruise(1, "Fast cruise", fast, [get("performance.cruise_%dft_tas" % height) for height in fast],
               [get("engine.count") * get("engine.fuel_flow_cruise_%dft" % height, "lb/h") for height in fast],
               FAST_AT, growth, density),
        section("DESCENT_PERFORMANCE.0", ("profile_name", '"3 degrees"'), ("fuel_type_idx", 0),
                ("IAS_below_transition", plain(get("operations.descent_speed_below_fl100"))),
                ("IAS_above_transition", plain(get("planner.descent_speed_above_fl100"))),
                ("Mach", plain(get("planner.descent_mach"), 2)),
                ("average_descent_rate", plain(-get("planner.descent_rate"))),
                ("fuel_to_descent_table_by_cruise_altitude", table(
                    [0] + descent["ft"], rows=[[0] + [one / density for one in descent["lb"]]]))),
        landing(get("planner.landing_distance_flaps_32")),
    ]
    return "\n".join(parts)

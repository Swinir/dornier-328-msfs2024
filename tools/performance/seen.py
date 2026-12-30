"""The figures that were read in the simulator (under "sim" in data/performance-targets.json), worked out here at the
same state. They say how far to trust the rest; two of them set an assumption, and their notes say so."""
import math

from . import air, flight
from .aircraft import FT_LB

MASS = 24000 * air.LB
POUND = air.LB * air.G  # N


def static_power(a, g):
    """W with the torque that was seen, 100 % NP."""
    return a.power(0, g("propeller.rpm_100_percent"), 0.89)


def static_thrust(a, g):
    return a.thrust(static_power(a, g), 0, 0, g("propeller.rpm_100_percent")) / POUND


def static_torque(a, g):
    full = FT_LB * a.need("TURBOPROP_ENGINE", "maximum_torque", a.engines)
    return 100 * a.torque(0, g("propeller.rpm_100_percent")) / full


def static_fuel_flow(a, g):
    return a.fuel_flow(static_power(a, g), 0) / air.LB


def lift_slope(a, g):
    """Between no angle of attack and the next point of the table."""
    following = min(angle for angle, _ in a.lift_table if angle > 0)
    return (a.lift_at(following) - a.lift_at(0)) / following


def stall_angle(a, g):
    return math.degrees(max(a.lift_table, key=lambda point: point[1])[0])


def zero_lift_angle(a, g):
    return -math.degrees(a.lift_at(0) / lift_slope(a, g))


def least_drag_speed(a, g):
    return flight.least_drag_speed(a, MASS) / air.KT


def climb_flaps_12(a, g):
    turns = g("propeller.rpm_100_percent")
    return flight.climb_rate(a, MASS, 0, 140 * air.KT, a.power(0, turns), turns, flaps=12) / air.FT_MIN

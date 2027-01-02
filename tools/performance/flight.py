"""The force balance: stall, level flight, climb and take-off of an Aircraft. SI units, masses in kg.

The aircraft is a point: no trim drag, no wind, a standard day. Lift is taken equal to the weight in climbs too, which
is less than 1 % off up to 8 degrees of climb.
"""
import math

from . import air
from .aircraft import bisect

G = air.G
SCREEN = 35 * air.FT  # the height at which a take-off ends
THRESHOLD = 50 * air.FT  # the height at which a landing begins
STEP = 0.05  # s


def lift_needed(aircraft, mass, speed, height):
    return mass * G / (air.density(height) / 2 * speed ** 2 * aircraft.area)


def stall_speed(aircraft, mass, flaps=0, height=0):
    """True airspeed at which the most lift just carries the weight, without help from the propellers."""
    return math.sqrt(2 * mass * G / (air.density(height) * aircraft.area * aircraft.most_lift(flaps)))


def drag(aircraft, mass, speed, height, flaps=0, gear=False, engines=None):
    """engines: how many pull, all of them when it is not given. With one less, the drag of the feathered propeller and
    of the rudder that holds the heading is added: an assumption, as no file has it."""
    lift = lift_needed(aircraft, mass, speed, height)
    share = aircraft.drag_at(lift, speed / air.sound(height), flaps, gear)
    if engines is not None and engines < aircraft.count:
        share += aircraft.assumed.get("one_engine_drag", 0)
    return share * air.density(height) / 2 * speed ** 2 * aircraft.area


def least_drag_speed(aircraft, mass, height=0):
    return min((stall_speed(aircraft, mass, 0, height) * (1 + part / 200) for part in range(400)),
               key=lambda speed: drag(aircraft, mass, speed, height))


def power_needed(aircraft, mass, speed, height, rpm):
    """Shaft power of each engine that holds this speed in level flight."""
    pull = drag(aircraft, mass, speed, height) / aircraft.count
    return bisect(lambda power: aircraft.thrust(power, speed, height, rpm) - pull, 0, 1e7)


def level_speed(aircraft, mass, height, power, rpm, engines=None):
    """The fastest level true airspeed with this shaft power on each engine that pulls."""
    pulling = aircraft.count if engines is None else engines

    def short(speed):
        return drag(aircraft, mass, speed, height, engines=engines) - pulling * aircraft.thrust(power, speed, height, rpm)
    return bisect(short, least_drag_speed(aircraft, mass, height), 1.1 * air.sound(height))


def climb_rate(aircraft, mass, height, speed, power, rpm, engines=None, flaps=0, gear=False, schedule=None):
    """Rate of climb in m/s. schedule(height) is the true airspeed that the crew climbs at: with it, the part of the
    climb that goes into speeding up is taken off."""
    engines = aircraft.count if engines is None else engines
    pull = engines * aircraft.thrust(power, speed, height, rpm)
    rate = (pull - drag(aircraft, mass, speed, height, flaps, gear, engines)) * speed / (mass * G)
    if schedule:
        rate /= 1 + speed / G * (schedule(height + 10) - schedule(height - 10)) / 20
    return rate


def best_climb(aircraft, mass, height, power, rpm):
    """The highest rate of climb at any steady speed."""
    slow = 1.1 * stall_speed(aircraft, mass, 0, height)
    return max(climb_rate(aircraft, mass, height, slow + knots * air.KT, power, rpm) for knots in range(0, 200, 4))


def ceiling(aircraft, mass, rpm, most, left=100 * air.FT_MIN):
    """The height at which the best rate of climb has fallen to `left` (100 ft/min: the service ceiling)."""
    return bisect(lambda height: left - best_climb(aircraft, mass, height, aircraft.power(height, rpm, most), rpm),
                  0, 20000, 14)


def climb(aircraft, mass, top, schedule, rpm, most, step=100.0):
    """A climb from sea level: seconds, kg of fuel, metres over the ground, and [(height, rate, mass)] on the way."""
    seconds = way = height = 0.0
    start, rows = mass, []
    while height < top:
        speed, power = schedule(height), aircraft.power(height, rpm, most)
        rate = climb_rate(aircraft, mass, height, speed, power, rpm, schedule=schedule)
        rows.append((height, rate, mass))
        if rate <= 0:
            raise ValueError("the climb ends at %.0f m" % height)
        took = min(step, top - height) / rate
        seconds, way, height = seconds + took, way + speed * took, height + min(step, top - height)
        mass -= aircraft.count * aircraft.fuel_flow(power, height) * took / 3600
    return {"seconds": seconds, "fuel": start - mass, "way": way, "rows": rows}


def take_off(aircraft, mass, flaps, rpm, speeds, friction, rotates, fails=False):
    """Metres from standing still to 35 ft: speeds are (V1, VR, V2). `fails`: one engine stops pulling at V1."""
    engine_out, rotation, safe = speeds
    power, rolling = aircraft.power(0, rpm), aircraft.lift_at(0, flaps)
    speed = way = 0.0
    engines, rho = aircraft.count, air.density(0)

    def gains(speed, engines):
        pressure = rho / 2 * speed ** 2 * aircraft.area
        wheels = friction * max(0.0, mass * G - pressure * rolling)
        slows = pressure * aircraft.drag_at(rolling, speed / air.sound(0), flaps, True) + wheels
        return (engines * aircraft.thrust(power, speed, 0, rpm) - slows) / mass

    while speed < rotation:
        if fails and speed >= engine_out:
            engines = aircraft.count - 1
        rate = gains(speed, engines)
        if rate < 0.01:  # it would never get to VR
            return math.inf
        way, speed = way + speed * STEP, speed + rate * STEP
    rate = climb_rate(aircraft, mass, 0, safe, power, rpm, engines, flaps, True)
    return way + rotation * rotates + (SCREEN * safe / rate if rate > 0 else math.inf)


def landing(aircraft, mass, flaps, speed, angle, load, delay, friction):
    """Metres from 50 ft to standing still, at sea level. The approach comes down at `angle` (rad) and the flare is an
    arc flown with `load` times the weight; after `delay` seconds the wheels brake with `friction`, the ground spoilers
    out, so that no lift is left. The drag of propellers at ground idle is left out: no file gives it."""
    radius = speed ** 2 / (G * (load - 1))
    way = (THRESHOLD - radius * (1 - math.cos(angle))) / math.tan(angle) + radius * math.sin(angle) + speed * delay
    step = speed / 200
    for part in range(200):
        middle = speed - (part + 0.5) * step
        holds = air.density(0) / 2 * middle ** 2 * aircraft.area * aircraft.drag_at(0, middle / air.sound(0), flaps, True)
        way += middle * step / (friction * G + holds / mass)
    return way

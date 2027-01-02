"""The standard atmosphere up to 20 km, and the speeds a pilot reads in it.

SI units throughout: m, m/s, K, Pa, kg/m3. The constants are those of ISO 2533 (the ICAO standard atmosphere).
"""
import math

T0, P0 = 288.15, 101325.0  # at sea level
G, R, GAMMA = 9.80665, 287.05287, 1.4
LAPSE, TROPOPAUSE = 0.0065, 11000.0  # K/m up to this height, then none
RHO0 = P0 / (R * T0)
KT, FT, LB = 1852 / 3600, 0.3048, 0.45359237
FT_MIN = FT / 60


def temperature(height):
    return T0 - LAPSE * min(height, TROPOPAUSE)


def pressure(height):
    below = P0 * (temperature(height) / T0) ** (G / (R * LAPSE))
    return below * math.exp(-G * max(0.0, height - TROPOPAUSE) / (R * temperature(height)))


def density(height):
    return pressure(height) / (R * temperature(height))


def height_of_density(wanted):
    """The height of the standard atmosphere that has this density: what a hot or cold day makes of a field."""
    power = G / (R * LAPSE) - 1
    above = density(TROPOPAUSE)
    if wanted >= above:
        return T0 * (1 - (wanted / RHO0) ** (1 / power)) / LAPSE
    return TROPOPAUSE - R * temperature(TROPOPAUSE) / G * math.log(wanted / above)


def sound(height):
    return math.sqrt(GAMMA * R * temperature(height))


def true_speed(calibrated, height):
    """True airspeed for a calibrated one. What a pilot reads is taken as calibrated: no error of the probes."""
    impact = P0 * ((1 + 0.2 * (calibrated / sound(0)) ** 2) ** 3.5 - 1)
    return sound(height) * math.sqrt(5 * ((impact / pressure(height) + 1) ** (2 / 7) - 1))


def calibrated_speed(true, height):
    impact = pressure(height) * ((1 + 0.2 * (true / sound(height)) ** 2) ** 3.5 - 1)
    return sound(0) * math.sqrt(5 * ((impact / P0 + 1) ** (2 / 7) - 1))

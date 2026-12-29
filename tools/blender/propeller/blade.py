"""One blade of the Hartzell HD-E6C-3B propeller (blade E13890K), as points and faces.

The blade stands along z, its pitch axis, with its section at 54 inches in the plane of rotation (blade angle 0).
x is the way it turns, y is forward. Stations and chords are in inches, as in the propeller's
manuals; the mesh is in metres. The de-icing boot, the erosion strip and the tip stripes are texture: see sheet.py.

Sources: Hartzell guide 159 (diameter, blade angles), manual 135F figure 10-18 (outline), manual 180 (root twist),
photo 001 through its solved camera (outline 6 and 3 % narrower than the drawing, thickness from 13 to 20 inches).
"""
import math

import numpy as np

INCH = 0.0254
BLADES = 6
REFERENCE = 54.0   # the station where the blade angle is defined, guide 159
FEATHER, REVERSE = 77.0, -15.1   # blade angles, guide 159
TIP = 70.85        # guide 159 gives a diameter of 142 inches; photo 001 agrees with 70.85

# station, leading edge, trailing edge from the pitch axis: manual 135F figure 10-18
OUTLINE = np.array([
    (7.00, 2.02, -2.02), (8.20, 2.05, -2.05), (9.10, 2.19, -2.22), (10.0, 2.43, -2.47), (11.0, 2.66, -2.77),
    (12.0, 2.86, -3.13), (13.0, 3.05, -3.53), (14.0, 3.23, -3.97), (15.0, 3.36, -4.41), (16.0, 3.47, -4.79),
    (17.0, 3.57, -5.10), (18.0, 3.67, -5.31), (20.0, 3.82, -5.51), (22.0, 3.94, -5.60), (25.0, 4.08, -5.68),
    (28.0, 4.16, -5.76), (32.0, 4.20, -5.82), (36.0, 4.18, -5.84), (40.0, 4.08, -5.83), (44.0, 3.95, -5.80),
    (48.0, 3.78, -5.73), (52.0, 3.57, -5.61), (55.0, 3.37, -5.49), (58.0, 3.11, -5.33), (60.0, 2.88, -5.19),
    (62.0, 2.60, -5.02), (64.0, 2.24, -4.79), (65.5, 1.93, -4.53), (67.0, 1.52, -4.13), (68.0, 1.18, -3.78),
    (69.0, 0.77, -3.38), (69.7, 0.42, -3.04), (70.2, 0.08, -2.66), (70.6, -0.31, -2.20), (70.85, -0.65, -1.85)])
AHEAD, BEHIND = 0.94, 0.97  # the drawing's leading and trailing edge against photo 001

# station, greatest thickness: to 9 in manual 135F figure 3A-45, 13 to 20 in photo 001, further out an estimate
THICKNESS = np.array([
    (7.00, 4.03), (8.20, 4.03), (9.10, 3.95), (10.0, 3.75), (11.0, 3.40), (12.0, 2.92), (13.0, 2.40), (14.0, 2.02),
    (15.0, 1.80), (16.0, 1.68), (18.0, 1.52), (22.0, 1.32), (28.0, 1.12), (36.0, 0.90), (44.0, 0.72), (52.0, 0.56),
    (60.0, 0.42), (66.0, 0.30), (69.0, 0.22), (70.85, 0.12)])
# station, share of the section that is an airfoil and not an ellipse: estimate
AIRFOIL = np.array([(8.5, 0.0), (10.0, 0.05), (13.0, 0.40), (18.0, 0.90), (22.0, 1.0), (71.0, 1.0)])
# station, lift coefficient the mean line is bent for: estimate
CAMBER = np.array([(8.5, 0.0), (12.0, 0.10), (18.0, 0.35), (30.0, 0.50), (50.0, 0.45), (71.0, 0.25)])
BLUNT = 0.05        # thickness of the trailing edge: estimate
# Nearer the hub the blade is not twisted: its root stands 35.3 degrees steeper than the 54 inch station, manual 180.
TWIST_FROM = 9.24

FINE = (8.4, 9.3, 10.2, 11.0, 11.8, 12.6, 13.5, 14.5, 15.7, 17.0, 18.6, 20.6, 23.0, 26.0, 29.5, 33.0, 36.5, 40.0,
        43.5, 47.0, 50.0, 53.0, 55.5, 58.0, 60.0, 62.0, 63.8, 65.4, 66.8, 68.0, 69.0, 69.7, 70.2, 70.55, 70.75, TIP)
PLAIN = (9.5, 12.0, 14.5, 18.0, 25.0, 36.0, 47.0, 56.0, 63.0, 67.5, 69.7, TIP)


def smooth(knots, values, at):
    """Cubic interpolation without overshoot, so that the outline has no kinks."""
    knots, values, at = (np.asarray(one, float) for one in (knots, values, at))
    gaps = np.diff(knots)
    rises = np.diff(values) / gaps
    slopes = np.zeros_like(values)
    slopes[0], slopes[-1] = rises[0], rises[-1]
    for i in range(1, len(knots) - 1):
        if rises[i - 1] * rises[i] > 0:
            a, b = 2 * gaps[i] + gaps[i - 1], gaps[i] + 2 * gaps[i - 1]
            slopes[i] = (a + b) / (a / rises[i - 1] + b / rises[i])
    i = np.clip(np.searchsorted(knots, at) - 1, 0, len(gaps) - 1)
    t = (at - knots[i]) / gaps[i]
    return ((1 + 2 * t) * (1 - t) ** 2 * values[i] + t * (1 - t) ** 2 * gaps[i] * slopes[i]
            + t * t * (3 - 2 * t) * values[i + 1] + t * t * (t - 1) * gaps[i] * slopes[i + 1])


def edges(station):
    """Leading and trailing edge at a station, inches ahead of the pitch axis."""
    return (AHEAD * float(smooth(OUTLINE[:, 0], OUTLINE[:, 1], station)),
            BEHIND * float(smooth(OUTLINE[:, 0], OUTLINE[:, 2], station)))


def twist(station):
    """Degrees by which a station stands steeper than the one at 54 inches: a screw of constant advance."""
    return math.degrees(math.atan(REFERENCE / max(station, TWIST_FROM)) - math.atan(1))


def section(station, x):
    """The section at chord shares x (0 is the leading edge): the mean line's height and half the thickness."""
    ahead, behind = edges(station)
    chord = ahead - behind
    thick = float(smooth(THICKNESS[:, 0], THICKNESS[:, 1], station))
    airfoil, lift = (np.interp(station, table[:, 0], table[:, 1]) for table in (AIRFOIL, CAMBER))
    rest = 1 - x
    front = 0.989665 * np.sqrt(x) - 0.23925 * x - 0.041 * x ** 2 - 0.5594 * x ** 3  # NACA 16 series
    rear = 0.01 + 2.325 * rest - 3.42 * rest ** 2 + 1.46 * rest ** 3
    half = thick * ((1 - airfoil) * np.sqrt(x * rest) + airfoil * np.where(x < 0.5, front, rear))
    half += airfoil * BLUNT / 2 * np.clip(2 * x - 1, 0, 1) ** 2 + 0.012 * x ** 4

    def bend(share):
        share = np.clip(share, 1e-6, 1 - 1e-6)
        return -lift * chord / (4 * math.pi) * ((1 - share) * np.log(1 - share) + share * np.log(share))
    return bend(x) - bend(ahead / chord), half


def blade(stations, steps):
    """Points in metres, faces, and for each face corner (side, station, inches ahead of the pitch axis): side is
    "front" for the bulged side that looks forward and "back" for the side that looks aft."""
    x = (1 - np.cos(np.linspace(0, 1, steps + 1) ** 1.15 * math.pi)) / 2
    points, flat = [], []
    for station in stations:
        ahead, behind = edges(station)
        mean, half = section(station, x)
        across = ahead - x * (ahead - behind)
        ring = [*zip(across[::-1], (mean + half)[::-1]), *zip(across[1:], (mean - half)[1:])]
        turn = math.radians(twist(station))
        for one, up in ring:
            points.append((INCH * (one * math.cos(turn) - up * math.sin(turn)),
                           INCH * (one * math.sin(turn) + up * math.cos(turn)), INCH * station))
            flat.append((station, one))
    around = 2 * steps + 1
    faces, places = [], []

    def add(corners, side):
        faces.append(corners)
        places.append([(side, *flat[corner]) for corner in corners])
    for row in range(len(stations) - 1):
        for k in range(around):
            low, high = row * around, (row + 1) * around
            after = (k + 1) % around
            add((low + k, high + k, high + after, low + after), "front" if k < steps else "back")
    last = (len(stations) - 1) * around
    for k in range(steps):  # the tip's end face, between the two sides
        corners = (last + k, last + around - 1 - k, last + around - 2 - k, last + k + 1)
        add(corners[:2] + corners[3:] if k == steps - 1 else corners, "front")
    return points, faces, places

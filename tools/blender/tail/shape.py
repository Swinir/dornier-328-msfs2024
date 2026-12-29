"""The tail's outlines and thicknesses.

Places are (x behind the nose, height above the cabin windows) for the fin and (x behind the nose, distance from the
middle) for the tailplane, in metres. Photo numbers are those of .local/photos/big, measured through their solved
cameras; "drawing" means the 2006 top view and the 2013 side view of the manufacturer. The tailplane has the sweep of
the drawing but lies 0.06 to 0.10 m further back, where photos 005, 009, 010, 013 and 019 show it.
"""
import math

FIN_THICKNESS = 0.118       # of the chord; front view of photo 023: 0.25 m thick at height 3.8
KINK = (17.72, 2.53)        # photos 005, 008, 010, 013, 015: the leading edge becomes steeper here
BOOT_START = (16.52, 1.69)  # photos 005, 010, 013, 015: lower end of the black boot
TIP_START = (19.29, 4.52)   # the leading edge starts to bend back
DORSAL = ((10.50, 1.166), (11.5, 1.16), (12.6, 1.156), (13.0, 1.16), (13.5, 1.205), (14.0, 1.26), (15.0, 1.372),
          (15.6, 1.475), (16.0, 1.565), BOOT_START, KINK)  # photos and drawing: its straight line ahead of 13 m
# half thickness of the dorsal fin, drawing: 0.12 m in front, 0.21 m with its foot at 16.7 m
DORSAL_HALF = ((10.5, 0.02), (10.75, 0.09), (11.2, 0.118), (15.0, 0.16), (16.5, 0.19), (17.2, 0.16), (17.72, 0.09),
               (18.2, 0.0))
DORSAL_ROUND = ((10.5, 0.06), (13.0, 0.16), (15.0, 0.30), (16.5, 0.40), (18.2, 0.40))
TRAIL = ((19.69, 0.60), (21.29, 4.87))        # rudder's trailing edge, photos 005 to 015
RUDDER_GAP = ((18.64, 0.66), (20.29, 3.98))   # where the fin's skin ends, photos 005, 013, 019
HORN_GAP = ((20.425, 4.535), (20.30, 4.845))  # the fin's rear end above the rudder's horn cut, photos 005, 013, 015
TAB_GAP = ((19.53, 0.66), (20.68, 3.61))      # photos 005, 013

LEVEL = 4.29                 # height of the tailplane's chord plane: drawing, photos 005, 013
HALF_SPAN = 3.35             # data sheet geometry.horizontal_tail_span
STAB_TRAIL = ((0.19, 20.909), (3.35, 20.725))
STAB_GAP = ((20.39, 0.0), (20.41, 3.35))            # where the tailplane's skin ends
ELEVATOR_TAB_GAP = ((20.783, 0.09), (20.638, 1.71))


def between(table, at):
    """The value at a place in a table of (place, value), in straight lines, flat outside it."""
    if at <= table[0][0]:
        return table[0][1]
    for (a, one), (b, other) in zip(table, table[1:]):
        if at <= b:
            return one + (other - one) * (at - a) / (b - a)
    return table[-1][1]


def on_line(line, height):
    """The place on a straight line of the side view at a height; the line goes on past its ends."""
    (x0, z0), (x1, z1) = line
    return x0 + (x1 - x0) * (height - z0) / (z1 - z0), height


def crossing(line, front, rear):
    """How far along the way from front to rear a line of points crosses it, from 0 to 1, or None."""
    along = (rear[0] - front[0], rear[1] - front[1])
    for one, other in zip(line, line[1:]):
        edge, off = (other[0] - one[0], other[1] - one[1]), (one[0] - front[0], one[1] - front[1])
        down = along[0] * edge[1] - along[1] * edge[0]
        share = (off[0] * edge[1] - off[1] * edge[0]) / down
        place = (off[0] * along[1] - off[1] * along[0]) / down
        if -0.001 <= place <= 1.001 and share > 0:
            return share
    return None


def smooth(points, parts=4):
    """A soft curve through the points (Catmull-Rom), as more points."""
    found = []
    for i in range(len(points) - 1):
        a, b, c, d = (points[max(0, min(len(points) - 1, i + k))] for k in (-1, 0, 1, 2))
        for step in range(parts):
            t = step / parts
            found.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t
                                      + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)))
    return found + [points[-1]]


TOP = smooth((TIP_START, (19.345, 4.59), (19.42, 4.663), (19.54, 4.732), (19.71, 4.782), (19.97, 4.828), (20.2, 4.843),
              (20.5, 4.853)))  # photos 005, 013, 015
# The tailplane's leading edge. At its root the nose bends back into the fin's side: photos 005, 013, 019, 101. With the
# trailing edge it has the chords of the operating manual's page 02-01-00/4: 1.810 m at the middle, 0.905 m at the tip.
STAB_LEAD = smooth(((0.0, 19.33), (0.06, 19.275), (0.12, 19.232), (0.20, 19.208), (0.32, 19.205), (0.55, 19.227),
                    (2.90, 19.725), (3.00, 19.746), (3.08, 19.764), (3.15, 19.787), (3.21, 19.817), (3.265, 19.855),
                    (3.305, 19.895), (3.33, 19.932), (3.35, 19.982)))


def aerofoil(share):
    """Half the thickness of a NACA four-digit section, as a part of its greatest thickness times the chord."""
    if share <= 0.0:
        return 0.0
    share = min(share, 1.0)
    return 5 * (0.2969 * math.sqrt(share) - 0.1260 * share - 0.3516 * share ** 2 + 0.2843 * share ** 3
                - 0.1036 * share ** 4)


def rounded(depth, size):
    """How much of its full thickness an edge has at a depth behind it, for an edge rounded over `size`."""
    return math.sqrt(max(0.0, 1 - (1 - max(0.0, min(1.0, depth / size))) ** 2))


def fin_lead(height):
    """The straight leading edge of the fin itself, which goes on down through the dorsal fin."""
    return on_line((KINK, TIP_START), height)[0]


def outline(x):
    """Height of the fin's upper outline at a distance behind the nose."""
    if x <= KINK[0]:
        return between(DORSAL, x)
    return KINK[1] + (x - KINK[0]) * (TIP_START[1] - KINK[1]) / (TIP_START[0] - KINK[0])


def top_lead(height):
    """The outline's distance behind the nose above the place where it bends back."""
    return between([(z, x) for x, z in TOP], height)


def fin_half(x, height):
    """Half the thickness of the fin and the rudder: the main section, joined softly to the dorsal fin."""
    lead, trail = fin_lead(height), on_line(TRAIL, height)[0]
    chord = trail - lead
    share = (x - lead) / chord
    if height > TIP_START[1]:
        rear, front = on_line(HORN_GAP, height)[0], top_lead(height)
        if x < rear:
            share = (rear - lead) / chord * max(0.0, x - front) / max(rear - front, 0.02)
    main = chord * FIN_THICKNESS * aerofoil(share)
    if x >= 18.2:
        return main
    depth = (outline(x) - height) * 0.85  # square to the edge, about
    dorsal = between(DORSAL_HALF, x) * rounded(depth, between(DORSAL_ROUND, x))
    return (main ** 4 + dorsal ** 4) ** 0.25


def rudder_half(x, height):
    """The rudder's half thickness, with its top edge rounded and its trailing edge 5 mm thick."""
    top = 4.852 + (x - 20.4) * 0.0202
    return max(0.0025, fin_half(x, height) * max(0.35, rounded(top - height, 0.025)))


def stab_lead(out):
    return between(STAB_LEAD, out)


def stab_half(x, out):
    """Half the thickness of the tailplane and the elevator: 13 % of the chord at the root (drawing), 11 % at the tip,
    rounded over the last 35 mm of the span."""
    lead, trail = stab_lead(out), between(STAB_TRAIL, out)
    part = 0.131 - 0.021 * out / HALF_SPAN
    chord = trail - lead
    return max(0.0025, chord * part * aerofoil((x - lead) / chord) * max(0.25, rounded(HALF_SPAN - out, 0.035)))

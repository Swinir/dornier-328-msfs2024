"""The propeller's texture sheet: which part lies where, from 0 to 1, u to the right and v upwards.

The simulator wants the whole propeller in one material, so one sheet holds it all: the two sides of a blade (one
drawing serves all six), the spinner unrolled, and small parts. The painter of the sheet reads the same numbers from the
file that build.py writes: `describe()`.
"""
from blender.propeller import blade, spinner

LENGTH = 65.0   # inches of blade that make up the sheet's width: from station 7 to station 72
START = 7.0
BLADE_HIGH = 0.170                      # a blade side's strip: 11.05 inches at the same scale as along the blade
AXIS = {"front": 0.105, "back": 0.250}  # v of the pitch axis in each strip
BOXES = {  # left, bottom, width, height
    "blade front": (0.0, 0.0, 1.0, BLADE_HIGH),
    "blade back": (0.0, BLADE_HIGH, 1.0, BLADE_HIGH),
    "spinner": (0.0, 0.350, 1.0, 0.440),
    "screws": (0.0, 0.800, 0.05, 0.05),
    "cuff": (0.10, 0.800, 0.60, 0.05),     # the blades' clamp collars and the pitch cylinder
    "plate": (0.72, 0.800, 0.28, 0.05),    # the back plate
    "hub": (0.0, 0.860, 1.0, 0.130),
}
BOOT = (9.35, 45.2)              # stations of the de-icing boot: manual 135F figure 10-18; 35 in long in manual 180
BOOT_WIDE = 3.35                 # inches from the leading edge, on each side: the same figure
STRIP = (45.2, 70.85, 0.75)      # the nickel erosion strip: stations, bare width on each side on photo 001
STRIPES = (64.3, 66.4, 68.5)     # white from the first, black from the second, white from the third on: photo 001


def on_blade(side, station, ahead):
    """The leading edge points up on the front strip and down on the back strip, so neither is mirrored."""
    up = ahead if side == "back" else -ahead
    return (station - START) / LENGTH, AXIS[side] + up / LENGTH


def on_spinner(turn, forward):
    """`turn` is the share of the way round, clockwise seen from behind, `forward` metres ahead of the blades."""
    left, bottom, width, height = BOXES["spinner"]
    rear, tip = spinner.PROFILE[0][0], spinner.PROFILE[-1][0]
    return left + width * turn, bottom + height * (forward - rear) / (tip - rear)


def in_box(name, across, up):
    left, bottom, width, height = BOXES[name]
    return left + width * across, bottom + height * up


def describe():
    """What a painter needs: the boxes and where the boot, the strip and the stripes lie."""
    edge = [(round(station, 2), *(round(one, 3) for one in blade.edges(station))) for station in blade.FINE]
    return {
        "about": "u to the right, v up, 0 to 1. A box is left, bottom, width, height. The blades share one drawing.",
        "boxes": BOXES,
        "blade": {
            "u": "(station - %.1f) / %.1f, station in inches from the shaft" % (START, LENGTH),
            "v front": "%.3f - ahead / %.1f, ahead = inches ahead of the pitch axis" % (AXIS["front"], LENGTH),
            "v back": "%.3f + ahead / %.1f" % (AXIS["back"], LENGTH),
            "front": "the side that looks forward (bulged)", "back": "the side that looks aft",
            "edges": {"columns": "station, leading edge, trailing edge (inches ahead of axis)", "rows": edge}},
        "paint on the blade": {
            "black": "the whole blade", "de-icing boot": {"stations": BOOT, "inches from the leading edge": BOOT_WIDE},
            "bare nickel strip": {"stations": STRIP[:2], "inches from the leading edge": STRIP[2]},
            "tip stripes": {"white": [STRIPES[0], STRIPES[1]], "black": [STRIPES[1], STRIPES[2]],
                            "white again": [STRIPES[2], blade.TIP]}},
        "spinner": {
            "u": "share of the way round, clockwise seen from behind; the six blades stand at 1/12, 3/12 and so on",
            "v": "metres ahead of the blades, %.3f at the bottom, %.3f at the top" % (
                spinner.PROFILE[0][0], spinner.PROFILE[-1][0]),
            "colour": "black, satin", "cap": "polished black, from %.3f m to the tip" % spinner.CAP,
            "screws": "bare steel heads", "cuff": "the blades' clamp collars: black",
            "plate": "the back plate: black, matt", "hub": "grey-green paint, seen only through the holes"},
    }

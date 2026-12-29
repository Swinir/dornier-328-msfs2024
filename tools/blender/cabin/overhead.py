"""What hangs under the ceiling: the bins on the right, the service duct on the left, the passenger service units under
both and the light strips.

Shapes: cross-section of the support sheet; joints and latches: photos 124 to 127; units: photos of the 328JET in
.local/parts/research/photos_inside. The number of doors is worked out from their joints,
latches and the units below them in photos of three 328-110 and -100."""
from mathutils import Matrix, Vector

from blender.cabin import section
from blender.cabin.parts import Parts
from blender.cabin.places import (BINS, FRONT, GALLEY, REAR, SEATS_LAST, SEATS_LEFT, SEATS_RIGHT, SERVICE_DUCT,
                                  WINDBREAK)

BIN_PITCH, BIN_DOORS = 1.5748, 5  # one door for two rows of seats, and a narrow piece ahead of the first
BIN_MIDDLE, DUCT_MIDDLE = (0.60, 0.75), (-0.85, 0.62)


def raised(profile, middle, by):
    """The profile moved away from a point."""
    made = []
    for x, z in profile:
        way = Vector((x - middle[0], z - middle[1])).normalized() * by
        made.append((x + way.x, z + way.y))
    return made


def bins(into):
    parts, start, end = Parts(), FRONT, GALLEY[0]
    parts.moulding(BINS, start, end, BIN_MIDDLE, "PLASTIC_WHITE")
    joints = [end - BIN_PITCH * k for k in range(1, BIN_DOORS + 1)]
    line = raised(BINS[2:], BIN_MIDDLE, 0.0015)
    for back in joints:
        parts.moulding(line, back - 0.003, back + 0.003, BIN_MIDDLE, "PLASTIC_GREY")
    for one, other in (((0.152, 0.5450), (0.142, 0.5491)), ((0.0798, 0.758), (0.0790, 0.767))):  # the doors' edges
        parts.moulding(raised((one, other), BIN_MIDDLE, 0.0015), start, end, BIN_MIDDLE, "PLASTIC_GREY")
    axes = Matrix.Rotation(-0.197, 3, "Y")
    for back in joints:  # one latch in the middle of each door
        middle = Vector((0.0950, -back - BIN_PITCH / 2, 0.650))
        parts.box(middle, (0.006, 0.124, 0.134), "PLASTIC_WHITE", axes)
        parts.box(middle + axes @ Vector((-0.003, 0, 0.030)), (0.003, 0.108, 0.056), "BARE_METAL", axes)
        parts.box(middle + axes @ Vector((-0.003, 0, -0.030)), (0.003, 0.108, 0.056), "PLASTIC_GREY", axes)
    parts.made("CABIN_BINS", into)


def duct(into):
    parts = Parts()
    parts.moulding(SERVICE_DUCT, WINDBREAK[1], REAR, DUCT_MIDDLE, "PLASTIC_WHITE")
    for back in (6.0, 7.55, 9.1, 10.65, 12.2):
        line = raised(SERVICE_DUCT, DUCT_MIDDLE, 0.0015)
        parts.moulding(line, back - 0.003, back + 0.003, DUCT_MIDDLE, "PLASTIC_GREY")
    parts.made("CABIN_SERVICE_DUCT", into)


def unit(parts, middle, back, wide, slope):
    """A passenger service unit, from front to back: the blank flap of the oxygen masks, a dark strip with the signs,
    the keys, the air outlets and a grille."""
    axes = Matrix.Rotation(slope, 3, "Y")
    middle = Vector((middle[0], -back, middle[1]))

    def at(across, ahead, below):
        return middle + axes @ Vector((across, ahead, -below))

    def flat(across, ahead, size, material, below=0.0085):
        x, y = size[0] / 2, size[1] / 2
        parts.face([at(across + a * x, ahead + b * y, below) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
                   (0, 0, -1), material)
    band = min(wide, 0.170)
    parts.lid(at(0, 0, 0.003), (wide, 0.620, 0.008), "PLASTIC_WHITE", (0, 0, 1), axes)
    parts.lid(at(0, 0.215, 0.0075), (band * 0.82, 0.160, 0.003), "PLASTIC_WHITE", (0, 0, 1), axes)
    flat(0, 0.108, (band * 0.86, 0.030), "BLACK")
    flat(0, 0.055, (band * 0.86, 0.060), "PLASTIC_GREY")  # the smoked window of the reading lamps, its red knob
    flat(0, 0.078, (0.016, 0.014), "RED", 0.0095)
    for number, material in enumerate(("TRIM_LIGHT", "ORANGE", "TRIM_LIGHT")):
        flat((number - 1) * band * 0.28, 0.004, (0.026, 0.024), material)
    flat(0, -0.070, (band * 0.90, 0.090), "TRIM_LIGHT")
    for across in (-band * 0.23, band * 0.23):
        parts.turned([(0.022, 0.0), (0.0, 0.012)], at(across, -0.070, 0.008),
                     axes @ Vector((0, 0, -1)), "PLASTIC_WHITE", 7)
    for number in range(5):
        flat(0, -0.170 - number * 0.022, (band * 0.80, 0.010), "PLASTIC_GREY")


def units(into):
    """One unit for every pair on the right and every single seat on the left, over the knees."""
    parts = Parts()
    slope = 0.132  # of the bins' underside
    for front in SEATS_RIGHT:
        x = 0.560
        z = BINS[1][1] + (BINS[1][0] - x) * 0.1333
        unit(parts, (x, z), front + 0.25, 0.36, slope)
    for front in (*SEATS_LEFT, SEATS_LAST):
        unit(parts, (-0.760, 0.430), front + 0.25, 0.170, -0.120)
    parts.made("CABIN_SERVICE_UNITS", into)


def lights(into):
    """The strips that light the ceiling over the service duct and the side walls under duct and bins, and the small
    square lamps along the middle of the ceiling (photo of a 328-100 of 2024)."""
    parts = Parts()

    def strip(start, end, line, towards):
        count = max(1, round((end - start) / 1.5))
        backs = [start + (end - start) * i / count for i in range(count + 1)]
        rows = [line(back) for back in backs]
        parts.band([(row[0][0], -back, row[0][1]) for back, row in zip(backs, rows)],
                   [(row[1][0], -back, row[1][1]) for back, row in zip(backs, rows)], towards, "LIGHT_WHITE")
    strip(WINDBREAK[1], REAR, lambda back: ((-0.549, 0.641), (-0.590, section.ceiling(back, 0.590) - 0.004)),
          (1, 0, 0.4))
    strip(WINDBREAK[1], REAR, lambda back: ((-section.half_width(back, 0.392) + 0.002, 0.392), (-0.840, 0.4205)),
          (1, 0, -1))
    strip(FRONT, GALLEY[0], lambda back: ((section.half_width(back, 0.405) - 0.002, 0.405), (0.840, 0.4385)),
          (-1, 0, -1))
    for back in (4.1, 5.9, 7.7, 9.5, 11.3, 12.6):
        parts.box((-0.240, -back, section.ceiling(back, 0.240) + 0.001), (0.080, 0.080, 0.010), "LIGHT_WHITE")
    parts.made("CABIN_LIGHTS", into)


def build(into):
    bins(into)
    duct(into)
    units(into)
    lights(into)

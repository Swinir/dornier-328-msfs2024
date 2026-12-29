"""The galley between the last double seat and the service door, seen from the service area.

From two sharp photos of a 328-110 and one of a 328-100 (.local/parts/research/photos_inside/cabin.md): boilers over
latch drawers, two metal boxes, two trolleys under red latches, a slim column of doors along the round wall and a
handset. The oven is that of one operator; sizes are read off the photos, with 0.30 m for a trolley."""
from blender.cabin import section
from blender.cabin.parts import Parts, soft
from blender.cabin.places import AISLE_FLOOR, GALLEY, GALLEY_SIDE

FOOT = AISLE_FLOOR - 0.01
WHITE, METAL, STEEL, LIGHT = "PLASTIC_WHITE", "BARE_METAL", "STEEL", "TRIM_LIGHT"
BAYS = ((0.105, 0.397), (0.420, 0.712))
COLUMN = 0.735


def shell(parts):
    (ahead, behind), side = GALLEY, GALLEY_SIDE
    top = section.ceiling(ahead, side)
    parts.wall(ahead, side, FOOT, 1.0, 1, 1, WHITE)
    parts.wall(behind, side, FOOT, 1.0, 1, -1, WHITE)
    parts.face([(side, -ahead, FOOT), (side, -behind, FOOT), (side, -behind, top), (side, -ahead, top)], (-1, 0, 0),
               WHITE)
    parts.box((0.330, -ahead + 0.012, -0.350), (0.360, 0.024, 0.220), LIGHT)  # papers, in front of row 10


def build(into):
    parts, behind = Parts(), GALLEY[1]
    shell(parts)

    def put(left, right, low, high, material, deep=0.005, foot=0.0):
        parts.lid(((left + right) / 2, -behind - foot - deep / 2, (low + high) / 2), (right - left, deep, high - low),
                  material, (0, 1, 0))

    def disc(x, z, radius, deep, foot, material, sides=8):
        parts.turned([(radius, 0.0), (radius * 0.9, deep), (0.0, deep)], (x, -behind - foot, z), (0, -1, 0), material,
                     sides)

    for (left, right), material in zip(BAYS, ("PANEL", "PANEL_BLUE")):
        middle = (left + right) / 2
        put(left, right, -1.000, -0.060, METAL, 0.003)  # the trolley: a metal edge round its door
        put(left + 0.012, right - 0.012, -0.965, -0.085, material, 0.003, 0.003)
        put(left + 0.060, right - 0.060, -0.180, -0.130, LIGHT, 0.0015, 0.006)
        put(middle - 0.050, middle + 0.050, -0.560, -0.390, STEEL, 0.002, 0.006)
        put(middle - 0.036, middle + 0.036, -0.540, -0.420, "BLACK", 0.001, 0.008)
        put(middle - 0.030, middle + 0.030, -0.490, -0.470, "CHROME", 0.012, 0.009)
        put(left, right, -0.030, 0.000, METAL, 0.006)
        for x, long in ((left + 0.050, 0.095), (right - 0.050, 0.130)):  # the red latches that hold it
            disc(x, -0.018, 0.017, 0.010, 0.006, "RED")
            put(x - 0.009, x + 0.009, -0.018 - long, -0.018, "RED", 0.008, 0.017)
        put(left, right, 0.018, 0.330, STEEL, 0.004)  # the box above it
        put(left + 0.050, right - 0.090, 0.225, 0.275, LIGHT, 0.001, 0.004)
        put(middle - 0.050, middle + 0.050, 0.100, 0.150, METAL, 0.002, 0.004)
        put(middle - 0.040, middle + 0.040, 0.118, 0.130, "PLASTIC_GREY", 0.010, 0.006)
        disc(right - 0.042, 0.190, 0.030, 0.006, 0.004, METAL, 12)
    for left, right in ((0.105, 0.290), (0.305, 0.490)):  # two drawers, the boilers over them
        middle = (left + right) / 2
        put(left, right, 0.352, 0.415, WHITE, 0.005)
        put(middle - 0.030, middle + 0.030, 0.366, 0.400, STEEL, 0.002, 0.005)
        put(left, right, 0.430, min(0.760, section.ceiling(behind, right) - 0.030), STEEL, 0.006)
        put(middle - 0.036, middle + 0.036, 0.610, 0.690, METAL, 0.004, 0.006)
        disc(middle, 0.505, 0.017, 0.040, 0.006, "CHROME")
        put(middle - 0.008, middle + 0.008, 0.465, 0.490, "CHROME", 0.014, 0.026)
        put(middle - 0.017, middle + 0.017, 0.522, 0.585, "PLASTIC_BLACK", 0.012, 0.022)
    line = [(0.512, 0.352), (0.712, 0.352), (0.712, 0.545), (0.640, 0.625), (0.512, 0.690)]
    parts.plate([(x, -behind, z) for x, z in line], (0, -0.004, 0), METAL)
    put(0.522, 0.702, 0.362, 0.530, STEEL, 0.004, 0.004)  # the oven, its switches above
    put(0.655, 0.690, 0.425, 0.460, "PLASTIC_BLACK", 0.004, 0.008)
    for x, z in ((0.550, 0.585), (0.585, 0.585), (0.620, 0.560)):
        put(x - 0.008, x + 0.008, z - 0.008, z + 0.008, "PLASTIC_BLACK", 0.008, 0.004)
    for left, right in ((0.090, 0.100), (0.402, 0.415), (0.717, 0.728)):
        put(left, right, -1.020, 0.330, METAL, 0.008)
    for x in (0.408, 0.722):  # small latches between the boxes
        for z in (0.080, 0.260):
            put(x - 0.022, x + 0.022, z - 0.006, z + 0.006, "RED", 0.006, 0.008)
    put(0.090, 0.728, 0.336, 0.347, METAL, 0.008)
    for low, high, latches in ((-0.900, -0.620, 1), (-0.600, -0.130, 2), (0.020, 0.330, 1)):  # the slim column
        far = min(section.half_width(behind, low), section.half_width(behind, high)) - 0.045
        far = min(far, 0.835) if low > 0 else far
        rim = soft([(COLUMN, low), (far, low), (far, high), (COLUMN, high)], 0.015, 2)
        parts.cap([(x, -behind, z) for x, z in rim], (0, -0.004, 0), LIGHT)
        for k in range(latches):
            z = (low + high) / 2 - 0.110 * k
            put(far - 0.045, far - 0.015, z, z + 0.036, "PLASTIC_GREY", 0.002, 0.004)
    put(COLUMN + 0.005, 0.900, -0.105, 0.000, LIGHT, 0.004)
    put(COLUMN + 0.030, COLUMN + 0.075, -0.080, -0.025, "RED", 0.002, 0.004)
    put(0.850, 0.905, 0.020, 0.240, "PLASTIC_BLACK", 0.030)  # the handset
    put(0.862, 0.893, 0.050, 0.210, "BLACK", 0.018, 0.030)
    parts.made("CABIN_GALLEY", into)

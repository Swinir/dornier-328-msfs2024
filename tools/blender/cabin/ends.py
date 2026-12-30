"""The windbreak behind the entrance and the rear partition with the door to the baggage compartment.

The windbreak is a white frame with a covered pad on both sides (photos of three 328-110 and -100 in
.local/parts/research/photos_inside), photo 127 shows the white door at the rear. Heights are read off, about 5 cm."""
from blender.cabin import section
from blender.cabin.entrance import board
from blender.cabin.parts import Parts
from blender.cabin.places import AISLE_FLOOR, HOLD, HOLD_FLOOR, PLATFORM, REAR, WINDBREAK, WINDBREAK_SIDE

WHITE = "PLASTIC_WHITE"
FOOT = AISLE_FLOOR - 0.01
REAR_DOOR = (-0.440, 0.110, 0.640)  # left and right side and top: photo 127, behind the aisle


def windbreak(into):
    ahead, behind = WINDBREAK
    parts, x = Parts(), WINDBREAK_SIDE
    top = section.ceiling(behind, x)
    for back, way in ((ahead, 1), (behind, -1)):
        parts.wall(back, x, FOOT, 1.0, -1, way, WHITE)
    parts.face([(x, -ahead, FOOT), (x, -behind, FOOT), (x, -behind, top), (x, -ahead, top)], (1, 0, 0), WHITE)
    parts.box((x + 0.004, -(ahead + behind) / 2, (FOOT + top) / 2), (0.026, 0.044, top - FOOT - 0.004), WHITE)
    board(parts, behind, -x + 0.050, 0.075, PLATFORM + 0.06, 0.300, -1, -1, 0.014)
    board(parts, ahead, -x + 0.050, 0.075, AISLE_FLOOR + 0.10, 0.300, -1, 1, 0.014)
    parts.made("CABIN_WINDBREAK", into)


def rear(into):
    parts = Parts()
    left, right, top = REAR_DOOR
    parts.wall(REAR, 0.0, FOOT, 1.0, -1, 1, WHITE)
    parts.wall(REAR, 0.0, FOOT, 1.0, 1, 1, WHITE)
    middle, high = (left + right) / 2, (top + PLATFORM) / 2
    parts.box((middle, -REAR + 0.004, high), (right - left, 0.010, top - PLATFORM), WHITE)
    for x in (left, right):
        parts.box((x, -REAR + 0.007, high), (0.022, 0.018, top - PLATFORM - 0.022), "TRIM_LIGHT")
    parts.box((middle, -REAR + 0.007, top), (right - left + 0.022, 0.018, 0.022), "TRIM_LIGHT")
    parts.box((right - 0.060, -REAR + 0.014, -0.060), (0.040, 0.012, 0.110), "BARE_METAL")
    parts.wall(HOLD[0], 0.0, HOLD_FLOOR - 0.01, 1.0, -1, -1, "TRIM_LIGHT")
    parts.wall(HOLD[0], 0.0, HOLD_FLOOR - 0.01, 1.0, 1, -1, "TRIM_LIGHT")
    wide = 2 * section.half_width(HOLD[0], -0.20) - 0.06
    parts.box((0.0, -HOLD[0] - 0.004, -0.200), (wide, 0.010, 0.050), "PLASTIC_GREY")  # rub strip
    parts.made("CABIN_REAR_PARTITION", into)


def build(into):
    windbreak(into)
    rear(into)

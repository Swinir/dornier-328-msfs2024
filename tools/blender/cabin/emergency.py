"""The emergency lights in the cabin, one object that shines as a whole: the plates of the exit signs, the lamps in the
ceiling lights and the lavatory, the lights in the aisle's floor. How many there are of each: AOM volume 2, PDF pages
757 and 758, which have no picture. So the sizes, and the places along the floor, are estimates."""
from mathutils import Matrix, Vector

from blender.cabin import section, signs
from blender.cabin.parts import Parts
from blender.cabin.places import AISLE, AISLE_FLOOR, LAVATORY, SEATS_LAST, WINDBREAK

LAMP = "LIGHT_WHITE"
CEILING = (4.1, 5.9, 7.7, 9.5, 11.3)  # of the lamps in overhead.py; there are five with an emergency light
PATH = 14                             # lights in the floor


def build(into):
    parts = Parts()
    for _, middle, size, _ in signs.SIGNS:
        parts.box(middle, size, LAMP)
    spot, axes = signs.service()
    parts.box(spot - axes[0] * 0.008, (0.020, 0.340, 0.100), LAMP, Matrix(axes).transposed())
    for middle, size in signs.ENTRANCE:
        parts.box(middle, size, LAMP)
    for back in CEILING:
        parts.box((-0.170, -back, section.ceiling(back, 0.170) + 0.001), (0.026, 0.050, 0.010), LAMP)
    back = LAVATORY + 0.400
    parts.box((0.480, -back, section.ceiling(back, 0.480) - 0.006), (0.040, 0.040, 0.010), LAMP)
    first, last = WINDBREAK[1] + 0.25, SEATS_LAST - 0.25
    for number in range(PATH):
        back = first + (last - first) * number / (PATH - 1)
        parts.lid((AISLE[1] - 0.022, -back, AISLE_FLOOR + 0.002), (0.016, 0.140, 0.004), LAMP, Vector((0, 0, -1)))
    parts.made("CABIN_EMERGENCY_LAMPS", into)

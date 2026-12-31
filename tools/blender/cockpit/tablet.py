"""The captain's tablet holder: a plate on the wall behind the tiller, an arm with two ball joints and a back plate
with four rubber-tipped claws. It carries the simulator's own tablet, which tools/model/tablet.py hangs on it.

Nothing of it belongs to the Dornier as built. Shape and place are ours: below the side window, so that it hides
neither the window nor the main panel, 7 cm from the wheel at any travel and 4 cm from the lining, the headset and
the tiller. That takes the smaller tablet of the two; the larger one came within 1 cm of the wheel. The button on
the tab above the glass puts the tablet away and brings it back."""
from mathutils import Vector

from blender import kit
from blender.cockpit import fit
from blender.cockpit.details import screw
from blender.cockpit.places import EYE, TABLET, TABLET_SIZE
from blender.cockpit.shapes import Solid, frame, place

BACK = 0.014            # from the glass to the plate behind it: the tablet's thickness and a rubber mat, estimate
WALL = (-2.225, -0.095)  # where the arm starts on the lining
BALL = 0.0125
TAB = TABLET_SIZE[1] / 2 + 0.034     # how far the plate reaches up behind the glass, for the button


def glass():
    """A matrix in the middle of the glass: x to its right, y up, z towards the captain's eye."""
    return frame(TABLET, Vector(EYE) - Vector(TABLET))


def claw(solid, at, x, y):
    """An arm of the back plate to the tablet's edge, with a hooked rubber end."""
    edge = TABLET_SIZE[1] / 2 + 0.003
    way = 1 if y > 0 else -1
    solid.box((0.016, edge - 0.030, 0.0035), "PLASTIC_BLACK", at @ place((x, way * (edge + 0.030) / 2, -0.0030)), 0.001)
    solid.box((0.018, 0.0055, 0.018), "RUBBER", at @ place((x, way * (edge + 0.0020), 0.0050)), 0.0018, 3)


def holder(solid):
    """The plate behind the tablet, the arm and the plate on the wall."""
    rear = glass() @ place((0, 0, -BACK))
    plate = fit.rounded([(-0.070, -0.036), (0.070, -0.036), (0.070, 0.036), (0.017, 0.036), (0.017, TAB), (-0.017, TAB),
                         (-0.017, 0.036), (-0.070, 0.036)], [0.012, 0.012, 0.012, 0.002, 0.009, 0.009, 0.002, 0.012], 6)
    solid.plate(plate, 0.005, "PLASTIC_BLACK", rear, 0.0012, 2, back=True)
    for x in (-0.054, 0.054):
        for y in (-1, 1):
            claw(solid, rear, x, y)
    root = fit.on_wall(*WALL, -1, 0.0)
    base = fit.rounded([(-0.030, -0.042), (0.030, -0.042), (0.030, 0.042), (-0.030, 0.042)], 0.010, 6)
    solid.plate(base, 0.008, "PLASTIC_BLACK", root @ place((0, 0, 0.006)), 0.002, 3)
    for x in (-0.021, 0.021):
        for y in (-0.033, 0.033):
            screw(solid, root @ place((x, y, 0.0060)), 0.0030)
    ends = []
    for at, height in ((root @ place((0, 0.010, 0.006)), 0.030), (rear @ place((0, 0, -0.005), x=180), 0.026)):
        solid.lathe([(0.017, 0), (0.017, 0.003), (0.009, 0.006), (0.0075, 0.012), (0.0075, height - BALL)], "STEEL",
                    at, 24)
        solid.lathe([(0, height - BALL), (0.0075, height - 0.0100), (0.0118, height - 0.0042), (BALL, height),
                     (0.0118, height + 0.0042), (0.0075, height + 0.0100), (0, height + BALL)], "RUBBER", at, 24)
        ends.append(at @ Vector((0, 0, height)))
    start, end = ends
    along = frame(start, end - start)
    length = (end - start).length
    for half in (-1, 1):        # two shells that clamp both balls, with one screw through their middle
        rows = [[(half * (0.0015 + deep * 0.0135), across * wide, z)
                 for deep, across in ((0, -1), (0.55, -0.95), (1, -0.55), (1, 0.55), (0.55, 0.95), (0, 1))][::half]
                for z, wide in ((-0.015, 0.009), (-0.011, 0.0145), (0.012, 0.0150), (length / 2, 0.0095),
                                (length - 0.012, 0.0150), (length + 0.011, 0.0145), (length + 0.015, 0.009))]
        solid.loft(rows, "PLASTIC_BLACK", along)
    solid.tube([along @ Vector((x, 0, length / 2)) for x in (-0.020, 0.020)], [0.0032] * 2, "STEEL", sides=12)
    solid.box((0.012, 0.030, 0.007), "PLASTIC_BLACK", along @ place((0.026, 0, length / 2)), 0.003, 3)
    return rear


def build(into):
    """Holder and button."""
    solid = Solid()
    rear = holder(solid)
    solid.thing("COCKPIT_TABLET_HOLDER", into)
    button, at = Solid(), rear @ place((0, TAB - 0.015, 0))
    button.lathe([(0.0085, -0.002), (0.0085, 0.0030), (0.0070, 0.0042), (0, 0.0042)], "RUBBER",
                 at.to_3x3().to_4x4(), 24)
    pushed = button.thing("COCKPIT_TABLET_BUTTON", into, None, at.translation)
    kit.moves(pushed, "CTL_TABLET", [(0, {}), (100, {"slide": tuple(at.to_3x3() @ Vector((0, 0, -0.0018)))})])

"""Handles and works of the doors: the flush outside handles, the entrance door's inner lever, stops and rollers.

Outside handles: photos 005, 010 and 015 (entrance, baggage door), 009 (service door, right exit). Inside of the
entrance door: AAIB bulletin 3/2004, figures 5, 6 and 8."""
import math

from mathutils import Vector

from blender import kit
from blender.body import openings, sheets, surface
from blender.body.shapes import Pieces

# Where each handle lies: its front end, its rear end (metres behind the nose), height in front and at the rear.
LONG = {"ENTRANCE": (3.850, 4.280, -0.625, -0.605), "CARGO": (14.180, 14.490, -0.625, -0.605),
        "SERVICE": (12.400, 12.740, -0.625, -0.605)}
SHORT = {"EXIT_LEFT": (10.340, 10.580, -0.345), "EXIT_RIGHT": (3.785, 3.985, -0.330)}


def drop(front, rear, z_front, z_rear, side):
    """The outline of a long handle: round at the front, running to a point at the rear."""
    around, radius = [], 0.040
    for step in range(9):
        angle = math.radians(50 + 260 * step / 8)
        around.append((front + radius + radius * math.cos(angle), z_front + radius * math.sin(angle)))
    neck = front + 3.2 * radius
    around += [(neck, z_front - 0.022), (rear, z_rear - 0.004), (rear, z_rear + 0.004), (neck, z_front + 0.022)]
    return [sheets.at(back, z, side) for back, z in around]


def _outside(name, door, origin, into):
    """The long handles pop out when their PUSH button is pressed and turn up as the door is unlocked (operating
    manual, 02-02-00); a dark place stays where they lay."""
    side = openings.DOORS[name][0]
    if name in LONG:
        front, rear, high, low = LONG[name]
        outline, middle, z = drop(front, rear, high, low, side), front + 0.040, high
    else:
        front, rear, z = SHORT[name]
        ends = openings.rounded([(front, z - 0.024), (rear, z - 0.024), (rear, z + 0.024), (front, z + 0.024)], 0.01, 3)
        outline, middle = [sheets.at(back, high, side) for back, high in ends], rear - 0.02
    foot, out = surface.onto(surface.place(*surface.at_height(middle, z, side)))
    if name in LONG:
        bed = sheets.lay("BODY_DOOR_%s_HANDLE_BED" % name, sheets.panel(outline, step=0.07), "BLACK", into, -0.0006,
                         parent=door, origin=origin)
        bed["detail"] = 1
        door, origin = kit.pivot("BODY_DOOR_%s_HANDLE_HINGE" % name, into, door, foot - origin), foot
        popped, up = tuple(out * 0.022), {"slide": tuple(out * 0.022), "turn": (tuple(out), -side * 88.0)}
        kit.moves(door, "DOOR_" + name, [(0, {}), (1, {"slide": popped}), (4, up), (100, up)])
    made = sheets.raised("BODY_DOOR_%s_HANDLE" % name, outline, 0.0025, "PAINT_WHITE", into, door, origin)
    made["detail"] = 1
    pin = Pieces()
    pin.turned([(0.010, 0.002), (0.010, 0.0045), (0.008, 0.0055), (0.0, 0.0055)], foot, out, "BLACK", 12)
    pin.made("BODY_DOOR_%s_PIN" % name, into, door, origin=origin, detail=2)


def _inside(door, origin, into):
    """The entrance door's red lever with its yellow grip, and the stops and rollers along both edges."""
    _, front, rear, top, bottom, _ = openings.DOORS["ENTRANCE"]
    works = Pieces()
    for back, way in ((front + 0.022, -1), (rear - 0.022, 1)):
        for i in range(6):  # six adjustable stops on each edge
            z = bottom + 0.16 + (top - bottom - 0.32) * i / 5
            foot, out = sheets.spot(sheets.at(back, z, -1), 0.055)
            works.box(foot - out * 0.008, (0.030, 0.034, 0.016), "PAINT_WHITE")
            works.turned([(0.0, 0.0), (0.009, 0.0), (0.009, 0.018), (0.0, 0.018)], foot, -out, "STEEL", 6)
        for z in (bottom + 0.27, top - 0.24):  # a roller near the top and one near the bottom
            foot, out = sheets.spot(sheets.at(back, z, -1), 0.070)
            works.turned([(0.0, -0.012), (0.017, -0.012), (0.017, 0.012), (0.0, 0.012)], foot, (0, 1, 0), "STEEL", 12)
            works.box(foot + out * 0.008, (0.022, 0.030, 0.018), "PAINT_WHITE")
    works.made("BODY_DOOR_ENTRANCE_WORKS", into, door, bevel=0.001, origin=origin, detail=1)
    lever = Pieces()
    back = front + 0.066  # on the front edge, pointing up while the door is locked: operating manual, 02-02-00
    low, high = (sheets.spot(sheets.at(back, z, -1), 0.075)[0] for z in (0.13, 0.36))
    lever.tube([low, high], 0.010, "RED", flat=0.5)
    lever.tube([high, high + Vector((0.0, 0.050, 0.0))], 0.013, "ORANGE", sides=10)
    lever.made("BODY_DOOR_ENTRANCE_LEVER", into, door, origin=origin)


def build(into, leaves):
    """The handles of all doors: `leaves` gives each door's object and where its origin is on the aircraft."""
    for name, (door, origin) in leaves.items():
        _outside(name, door, origin, into)
    _inside(*leaves["ENTRANCE"], into)

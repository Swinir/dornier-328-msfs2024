"""The doors and exits: each an object of its own with a gap of 4 mm, a thick edge, an inner panel, its seal and
its outside handle, turning on its hinge.

The entrance door is known in every step (AAIB bulletin 3/2004, G-BWIR, figures 1 to 8): it is lifted a little,
then swings out and down with the stairs on its inner side. The baggage and the service door are in outward.py."""
from mathutils import Vector

from blender import kit
from blender.body import grid, handles, openings, sheets, stairs, surface, windows
from blender.body import outward as swing
from blender.body.shapes import Pieces, frame

GAP = 0.004
THICK = 0.055  # estimate; the entrance door's edge in the bulletin's figure 6 looks about so deep
EDGE = [(0.0, 0.0, 0), (-0.0012, 0.002, 90), (-0.0012, THICK, 90), (-0.0012, THICK, 180), (0.030, THICK, 180),
        (0.030, THICK, 90), (0.034, THICK - 0.012, 120)]
FRAME = [(0.0, 0.0, 0), (0.002, 0.002, 90), (0.002, 0.014, 90), (0.002, 0.014, 0), (-0.006, 0.014, 0),
         (-0.006, 0.020, 90), (-0.006, 0.040, 90), (-0.006, 0.040, 180), (0.002, 0.040, 180), (0.002, 0.040, 90),
         (0.002, windows.DEPTH + 0.004, 90)]
WINDOWS = {"EXIT_LEFT": openings.WINDOW_IN_EXIT_LEFT, "EXIT_RIGHT": openings.WINDOW_IN_EXIT_RIGHT}


def frames(into):
    """The walls of the openings in the skin, with the dark seal in a groove."""
    slots = [0, 0, 0, 1, 1, 1, 1, 1, 0, 0]
    return [sheets.rim("BODY_DOORFRAME_" + name, grid.flat(openings.door(name)), FRAME, ["PAINT_WHITE", "RUBBER"],
                       into, slots=slots) for name in openings.DOORS]


def leaf(name, into, parent=None, at=(0, 0, 0), origin=None):
    """The door itself: outer skin, edge and inner panel, all hanging on the first of them."""
    origin = Vector(at if origin is None else origin)
    side = openings.DOORS[name][0]
    outline = grid.flat(openings.door(name, grow=-GAP))
    window = [grid.flat(openings.window(WINDOWS[name], side))] if name in WINDOWS else []
    door = sheets.lay("BODY_DOOR_" + name, sheets.panel(outline, window), "PAINT_BODY", into, parent=parent, at=at,
                       origin=origin)
    sheets.rim("BODY_DOOR_%s_EDGE" % name, outline, EDGE, "PAINT_WHITE", into, door, away=True, origin=origin)
    small = grid.flat(openings.door(name, grow=-GAP - 0.034))
    back = sheets.panel(small, window, step=0.2)
    sheets.lay("BODY_DOOR_%s_INSIDE" % name, back, "TRIM_LIGHT", into, THICK - 0.012, inwards=True, parent=door,
               origin=origin)
    if window:
        windows.window(name, WINDOWS[name], side, into, door, origin)
    return door


def outward(name, into):
    """The baggage or the service door with its arm, guide and inner side."""
    side, front, rear, top, bottom, _ = openings.DOORS[name]
    middle = surface.place(*surface.at_height((front + rear) / 2, (top + bottom) / 2, side))
    door = leaf(name, into, at=middle)
    kit.moves(door, "DOOR_" + name, swing.door_keys(name))
    swing.arms(name, into, door, middle)
    swing.inside(name, into, door, middle)
    return door, middle


def exit_inside(name, into, door):
    """The inner side of an exit: the red lever above the window and the grip below it (328JET training paper)."""
    side, front, rear, *_ = openings.DOORS[name]
    middle, works = (front + rear) / 2, Pieces()
    for z, size, material in ((0.262, (0.012, 0.250, 0.085), "PLASTIC_GREY"), (-0.400, (0.012, 0.160, 0.060), "BLACK")):
        foot, out = sheets.spot(sheets.at(middle, z, side), THICK - 0.008)
        axes = frame((0, 1, 0), out)
        works.box(foot, (size[2], size[1], size[0]), material, axes)
    foot, out = sheets.spot(sheets.at(middle, 0.262, side), THICK + 0.012)
    works.tube([foot + Vector((0, 0.085, 0)), foot - Vector((0, 0.085, 0))], 0.010, "RED", 10)
    foot, out = sheets.spot(sheets.at(middle, -0.378, side), THICK + 0.004)
    works.tube([foot + Vector((0, 0.070, 0)), foot - Vector((0, 0.070, 0))], 0.008, "PLASTIC_GREY", 8)
    works.made("BODY_DOOR_%s_WORKS" % name, into, door, bevel=0.002, detail=1, origin=Vector())


def entrance(into):
    """The entrance door on its hinge at the sill, with the stairs. The hinge carries both; the door is lifted off its
    stops first. Fully open it hangs 0.23 m above the ground, as in the bulletin's figure 1."""
    _, front, rear, _, bottom, _ = openings.DOORS["ENTRANCE"]
    sill = surface.place(*surface.at_height((front + rear) / 2, bottom - 0.005, -1))
    hinge = kit.pivot("BODY_ENTRANCE_HINGE", into, at=sill)
    kit.moves(hinge, "DOOR_ENTRANCE", [(0, {}), (10, {}), (55, {"turn": ((0, 1, 0), -stairs.OPEN / 2)}),
                                       (100, {"turn": ((0, 1, 0), -stairs.OPEN)})])
    door = leaf("ENTRANCE", into, hinge, origin=sill)
    lifted = {"slide": (-0.020, 0, 0.012)}
    kit.moves(door, "DOOR_ENTRANCE", [(0, {}), (10, lifted), (100, lifted)])
    stairs.build(into, hinge, sill)
    return door, sill


def build(into):
    """All doors, with their handles and what is seen of their works inside."""
    made = frames(into)
    leaves = {"ENTRANCE": entrance(into)}
    for name in ("CARGO", "SERVICE"):
        leaves[name] = outward(name, into)
    swing.stops(into)
    for name in WINDOWS:
        leaves[name] = leaf(name, into), Vector()
        exit_inside(name, into, leaves[name][0])
    handles.build(into, leaves)
    return made

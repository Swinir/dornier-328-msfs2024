"""The plates beside the propellers that take the ice thrown off the blades (photos 005, 010, 015, 090): a second skin
on the cabin's side from the wing fairing's edge down below the lap joint, round the second window."""
import bpy
from mathutils.bvhtree import BVHTree

from blender.body import grid, openings, sheets, surface

FRONT, REAR, LOW = 5.270, 6.360, -0.990  # 005, 010 and 015 agree within 20 mm
THICK = 0.002  # estimate
LOOK, LEAST = 0.03, 0.0005  # how far the skin is looked for under the plate, and the least room it needs
STEP = 0.05    # metres from one point of its outline to the next: a longer straight edge dives under the round skin


def outline(side, inside=0.0):
    """The plate's outline on the flat net, or a line `inside` metres within it."""
    front, rear = (openings.fairing_edge(back, -0.015 - inside) for back in (FRONT, REAR))
    middle = (FRONT + REAR) / 2
    low = abs(surface.at_height(middle, LOW, side)[1]) - inside / grid.ROUND_METRES
    corners = [(FRONT + inside, front), (REAR - inside, rear), (REAR - inside, low), (FRONT + inside, low)]
    # openings.fine measures the net's second number as if it were metres; it is the way half round the body
    wide = openings.fine([(back, around * grid.ROUND_METRES) for back, around in corners], STEP)
    return [(back, side * around / grid.ROUND_METRES % 2.0) for back, around in wide]


def build(into):
    front = next(thing for thing in into.all_objects if thing.name == "BODY_SKIN_FRONT")
    bpy.context.view_layer.update()
    skin = BVHTree.FromObject(front, bpy.context.evaluated_depsgraph_get())
    for side, letter, window in ((-1, "L", openings.WINDOWS_LEFT[1]), (1, "R", openings.WINDOWS_RIGHT[1])):
        hole = grid.flat(openings.window(window, side, grow=0.010))
        plate = sheets.raised("BODY_ICE_PLATE_" + letter, outline(side), THICK, "PAINT_BODY", into, holes=(hole,),
                              step=STEP)
        _clear(plate, skin)


def _clear(plate, skin):
    """The plate's flat faces must stay clear above the skin's flat faces, or the skin shows through in slivers
    (#164)."""
    points = [vertex.co for vertex in plate.data.vertices]
    spots = [(points[a] + points[b]) / 2 for a, b in plate.data.edge_keys]
    spots += [face.center for face in plate.data.polygons]
    lowest = LOOK
    for spot in spots:
        out = surface.onto(spot)[1]
        gone = skin.ray_cast(spot + out * LOOK, -out, 2 * LOOK)[3]
        lowest = min(lowest, LOOK if gone is None else gone - LOOK)
    if lowest < LEAST:
        raise ValueError("%s: the skin comes to %.1f mm under or through it" % (plate.name, lowest * 1000))

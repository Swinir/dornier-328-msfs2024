"""The nose wheel tiller on the captain's side console: a blue lever with a rounded grip on a round housing. It is
pushed down to engage and turned, and has a button on its end (AOM volume 2, PDF page 727); photo 033 shows the
grip's end, 035 the placard, research photo
img/fl_31942650973.jpg the thick leaning post and the black plate, the operating manual (14-01-00) its
shape and the 60 degrees each way."""
from mathutils import Vector

from blender import kit
from blender.cockpit import soft
from blender.cockpit.details import text
from blender.cockpit.names import BLUE
from blender.cockpit.places import console_top
from blender.cockpit.shapes import Solid, place

X, Y = -0.900, -2.215


def grip():
    """The handle: a hub that rises into a curved neck and ends in a grip that points forward and a little down
    (drawing in the operating manual, 14-01-00)."""
    hub = soft.pill((0.076, 0.076, 0.046), (0, 0, 0.046), 0.022)
    line = soft.smooth_path([(0, -0.008, 0.050, 0.0260), (0, -0.012, 0.082, 0.0205), (0, 0.002, 0.112, 0.0170),
                             (0, 0.040, 0.126, 0.0140), (0, 0.084, 0.124, 0.0135), (0, 0.112, 0.118, 0.0130)], 4)
    lever = soft.rope(line[:, :3], line[:, 3], 1.25, (1, 0, 0))
    return soft.join(hub, lever, 0.022)


def build(into):
    """Housing, lever and placard."""
    top = console_top(Y)
    base = Solid()
    at = place((X, Y, top), x=-8.0)
    base.lathe([(0.050, 0), (0.050, 0.004), (0.046, 0.008), (0.038, 0.010), (0.036, 0.022), (0.030, 0.026),
                (0, 0.026)], "PLASTIC_BLACK", at, 30)
    base.plate([(-0.075, -0.075), (0.075, -0.075), (0.075, 0.075), (-0.075, 0.075)], 0.003, "PANEL_DARK",
               at @ place((0, 0, 0.0025)), 0.001, 1)
    base.thing("COCKPIT_TILLER_BASE", into)
    shape = grip()
    points, faces = soft.skin(shape, (-0.05, -0.05, 0.015), (0.05, 0.14, 0.16), 0.0056, shape)
    lever = Solid().add(points, faces, BLUE, normals=soft.facing(shape, points))
    lever.lathe([(0.017, 0.010), (0.017, 0.034)], "STEEL", None, 18)
    made = lever.thing("COCKPIT_TILLER", into, None, (X, Y, top), sharp=55)
    kit.moves(made, "CTL_TILLER", [(0, {"turn": ((0, 0, 1), 60)}), (50, {}), (100, {"turn": ((0, 0, 1), -60)})])
    button, end = Solid(), place((0, 0.1235, 0.1160), x=-101)   # it parts the pedals from the wheel while it is held
    button.lathe([(0.0055, 0), (0.0055, 0.0030), (0.0040, 0.0040), (0, 0.0040)], "PLASTIC_BLACK", end, 14)
    pushed = button.thing("COCKPIT_TILLER_BUTTON", into, made)
    kit.moves(pushed, "CTL_TILLER_BUTTON", [(0, {}), (100, {"slide": tuple(end.to_3x3() @ Vector((0, 0, -0.002)))})])
    text(into, "STEER", "PRESS TO STEER\nLEFT       RIGHT", 0.0075, place((X + 0.010, Y + 0.105, top - 0.0150), x=-8.0),
         "placard")

"""The nose wheel tiller on the captain's side console: a blue lever with a rounded grip on a round housing. It is
pushed down to engage and turned; photo 033 shows the grip's end, 035 the placard, the operating manual (14-01-00) its
shape and the 60 degrees each way."""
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
    hub = soft.pill((0.058, 0.058, 0.040), (0, 0, 0.046), 0.018)
    line = soft.smooth_path([(0, 0.0, 0.050, 0.0190), (0, -0.012, 0.078, 0.0165), (0, 0.004, 0.106, 0.0140),
                             (0, 0.042, 0.118, 0.0130), (0, 0.084, 0.112, 0.0140), (0, 0.110, 0.102, 0.0130)], 4)
    lever = soft.rope(line[:, :3], line[:, 3], 1.25, (1, 0, 0))
    return soft.join(hub, lever, 0.022)


def build(into):
    """Housing, lever and placard."""
    top = console_top(Y)
    base = Solid()
    at = place((X, Y, top), x=-8.0)
    base.lathe([(0.050, 0), (0.050, 0.004), (0.046, 0.008), (0.038, 0.010), (0.036, 0.022), (0.030, 0.026),
                (0, 0.026)], "PLASTIC_BLACK", at, 30)
    base.plate([(-0.075, -0.075), (0.075, -0.075), (0.075, 0.075), (-0.075, 0.075)], 0.003, BLUE,
               at @ place((0, 0, 0.0025)), 0.001, 1)
    base.thing("COCKPIT_TILLER_BASE", into)
    points, faces = soft.skin(grip(), (-0.05, -0.05, 0.015), (0.05, 0.14, 0.15), 0.0052)
    lever = Solid().add(points, faces, BLUE)
    lever.lathe([(0.0055, 0), (0.0055, 0.0030), (0.0040, 0.0040), (0, 0.0040)], "PLASTIC_BLACK",
                place((0, 0.1215, 0.0975), x=-111), 14)
    lever.lathe([(0.017, 0.010), (0.017, 0.034)], "STEEL", None, 18)
    made = lever.thing("COCKPIT_TILLER", into, None, (X, Y, top), sharp=55)
    kit.moves(made, "CTL_TILLER", [(0, {"turn": ((0, 0, 1), 60)}), (50, {}), (100, {"turn": ((0, 0, 1), -60)})])
    text(into, "STEER", "PRESS TO STEER\nLEFT       RIGHT", 0.0070, place((X + 0.010, Y + 0.105, top - 0.0150), x=-8.0),
         "boxed")

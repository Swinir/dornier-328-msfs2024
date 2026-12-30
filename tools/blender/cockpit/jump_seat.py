"""The observer's seat, folded, on the left of the entrance.

Crew manual: the pan and the back rest hang on the left rack; unfolded they fill the entrance and face forward. The
photos taken from the doorway (031, 033, 034) show the folded seat's pale metal tray with its blue cushion at the
lower left. Local sizes are estimates."""
from mathutils import Vector

from blender.cockpit import fit, oxygen, sewing, smooth, soft
from blender.cockpit.belt_metal import slide, tongue
from blender.cockpit.belts import webbing
from blender.cockpit.cushions import panels
from blender.cockpit.names import LINING
from blender.cockpit.places import DOORWAY, FLOOR, RACK_Y
from blender.cockpit.shapes import Solid, frame, place

FACE_X = -DOORWAY          # the rack's side that it folds against
MIDDLE_Y = RACK_Y - 0.090    # so far forward, and flat, that the cockpit door can swing past: estimate


def cushion(size, at, name, into):
    """A flat upholstered cushion with a soft dent and a seam round it. `size` is depth off the wall, along, up."""
    thick, long, high = size
    shape = soft.pill(size, (0, 0, 0), min(thick * 0.42, 0.030))

    def push(p):
        x, y, z = p.T
        dent = -0.004 * soft.np.exp(-(y / (long * 0.36)) ** 6 - (z / (high * 0.40)) ** 6)
        return dent + 0.0015 * soft.np.sin(40 * y + 9 * z) * soft.np.sin(31 * z)
    low = [-one / 2 - 0.015 for one in size]
    fine = soft.bump(shape, push)
    points, faces = soft.skin(shape, low, [-one for one in low], 0.014, fine)
    solid = Solid().add(points, faces, "FABRIC", normals=soft.facing(fine, points, 0.0030))
    tree = sewing.tree_of(points, faces)
    ring = fit.rounded([(-long / 2, -high / 2), (long / 2, -high / 2), (long / 2, high / 2), (-long / 2, high / 2)],
                       min(thick * 0.42, 0.030), 5)
    line = sewing.even([(thick * 0.36, y, z) for y, z in ring], 0.010, True)[:-1]
    sewing.seam(solid, tree, line, 0.0030, "FABRIC", (-0.0080, 0.0080), closed=True)
    made = solid.thing(name, into, None, at, sharp=70)
    whole = soft.np.array(faces)
    smooth.unfold(made, panels(points, whole, soft.np.zeros(len(whole), bool)))
    return made


def tray(solid, x, y, z, long, high):
    """A folded sheet-metal tray, open towards the wall, its upper corners cut off."""
    ring = [(-long / 2, -high / 2), (long / 2, -high / 2), (long / 2, high / 2 - 0.10), (long / 2 - 0.07, high / 2),
            (-long / 2 + 0.03, high / 2), (-long / 2, high / 2 - 0.03)]
    at = frame((x, y, z), (1, 0, 0))
    solid.plate(fit.rounded(ring, 0.012, 6), 0.060, LINING, at, 0.006, 4, back=True)
    solid.box((0.012, long * 0.7, 0.020), "BARE_METAL", place((x + 0.004, y, z - high * 0.25)), 0.003, 1)
    solid.box((0.012, long * 0.7, 0.020), "BARE_METAL", place((x + 0.004, y, z + high * 0.10)), 0.003, 1)
    for a in (-1, 1):
        for b in (-1, 0, 1):
            solid.lathe([(0.005, 0), (0.004, 0.0018), (0, 0.0025)], "BARE_METAL",
                        at @ place((a * (long / 2 - 0.018), b * high * 0.32, 0)), 16)


def hinges(solid):
    """Two brackets on the rack with locking pins on their lanyards, and the red release trigger."""
    for y in (MIDDLE_Y - 0.120, MIDDLE_Y + 0.120):
        solid.box((0.050, 0.040, 0.060), "STEEL", place((FACE_X + 0.025, y, FLOOR + 0.360)), 0.004, 3)
        solid.tube([(FACE_X + 0.030, y - 0.032, FLOOR + 0.360), (FACE_X + 0.030, y + 0.032, FLOOR + 0.360)],
                   [0.007, 0.007], "STEEL", sides=10)
        loop = [(FACE_X + 0.030, y + 0.032, FLOOR + 0.360), (FACE_X + 0.045, y + 0.050, FLOOR + 0.330),
                (FACE_X + 0.040, y + 0.030, FLOOR + 0.300), (FACE_X + 0.012, y + 0.010, FLOOR + 0.325)]
        solid.tube([tuple(p) for p in soft.smooth_path(loop, 8)], [0.0012] * 25, "STEEL", sides=8)
    solid.box((0.020, 0.050, 0.036), "RED", place((FACE_X + 0.078, MIDDLE_Y + 0.120, FLOOR + 0.330)), 0.006)


def belts(solid):
    """The reel box high on the rack with the shoulder strap hanging down to the lap belt."""
    top = Vector((FACE_X + 0.032, MIDDLE_Y - 0.050, 0.420))
    solid.box((0.060, 0.080, 0.100), "PLASTIC_BLACK", place(top), 0.010)
    line = soft.smooth_path([top + Vector((0.020, 0, -0.050)), top + Vector((0.046, 0.004, -0.250)),
                             top + Vector((0.046, 0.012, -0.480)), top + Vector((0.050, 0.030, -0.640))], 4)
    end = webbing(solid, [Vector(p) for p in line], [Vector((1, 0, 0.05)).normalized()] * len(line))
    tongue(solid, end @ place((0, 0.008, 0)))
    slide(solid, end @ place((0, -0.120, 0.0004)))


def build(into):
    """The folded seat: pan below, back rest above, both flat against the rack, clear of the door's way."""
    metal = Solid()
    tray(metal, FACE_X + 0.072, MIDDLE_Y, FLOOR + 0.560, 0.330, 0.420)
    tray(metal, FACE_X + 0.068, MIDDLE_Y - 0.004, FLOOR + 1.045, 0.320, 0.520)
    hinges(metal)
    belts(metal)
    oxygen.observer(metal, frame((-0.560, RACK_Y + 0.006, 0.150), (0, 1, 0)), into)
    metal.thing("COCKPIT_JUMP_SEAT", into)
    cushion((0.056, 0.305, 0.300), (FACE_X + 0.036, MIDDLE_Y, FLOOR + 0.530), "COCKPIT_JUMP_SEAT_PAN", into)
    cushion((0.050, 0.300, 0.390), (FACE_X + 0.034, MIDDLE_Y - 0.004, FLOOR + 1.000), "COCKPIT_JUMP_SEAT_BACK", into)

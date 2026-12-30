"""The side consoles: the knee walls with their seams and screws, the blue tops, the slanted face with the map lamp
and the air lever in front, and the lower stowage behind with its lids. Photo 035 for the front half; the rear half
is an estimate from the plan drawing (stowage from the oxygen mask back to the racks)."""
import math

from mathutils import Vector

from blender.cockpit import fit
from blender.cockpit.details import screw, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import (AFT_TOP, FACE_FOOT, FACE_TOP, FLOOR, KNEE, RACK_Y, SIDES, STEP_Y, console_top)
from blender.cockpit.shapes import Solid, frame, place

SEAM_Y = -1.846   # photo 035


def side_plate(solid, outline, side, x, thick, material, bevel=0.002):
    """A plate standing along the aircraft, drawn as (y, z), with its good face towards the middle."""
    ring = [(side * y, z) for y, z in outline]
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))
    turn = frame((side * x, 0, 0), (-side, 0, 0))
    # frame() gives x along -side * y: mirror the drawing so that it comes out in place
    ring = [(-one, two) for one, two in (ring if area < 0 else ring[::-1])]
    solid.plate(ring, thick, material, turn, bevel, 1)


def knee_wall(solid, side):
    """Two plates with a fine joint at SEAM_Y, the front one a little further out, and a carpet strip at the foot."""
    front = [(-1.720, FLOOR), (-1.440, -0.900), (-1.290, -0.760), (-1.290, console_top(-1.29)),
             (SEAM_Y + 0.0012, console_top(SEAM_Y)),
             (SEAM_Y + 0.0012, FLOOR)]
    rear = [(SEAM_Y - 0.0012, FLOOR), (SEAM_Y - 0.0012, console_top(SEAM_Y)), (STEP_Y, console_top(STEP_Y)),
            (STEP_Y - 0.02, AFT_TOP + 0.02), (STEP_Y - 0.04, AFT_TOP), (RACK_Y, AFT_TOP), (RACK_Y, FLOOR)]
    side_plate(solid, front, side, KNEE, 0.012, LINING)
    side_plate(solid, rear, side, KNEE, 0.012, LINING)
    solid.box((0.010, 1.31, 0.055), "CARPET", place((side * (KNEE - 0.004), -2.385, FLOOR + 0.030)), 0.003, 1)
    solid.box((0.012, 1.31, 0.005), "BARE_METAL", place((side * (KNEE - 0.004), -2.385, FLOOR + 0.060)), 0.001, 1)


def tops(solid, side):
    """Blue tops: the front one falls towards the nose, the rear one is low and level, with a step between."""
    ys = [FACE_FOOT[0] + 0.01] + [FACE_FOOT[0] + (STEP_Y - FACE_FOOT[0]) * i / 9 for i in range(1, 10)]
    fit.sheet_to_wall(solid, [(KNEE + 0.010, y, console_top(y) - 0.0015) for y in ys], side, BLUE)
    fit.sheet_to_wall(solid, [(KNEE + 0.010, STEP_Y, console_top(STEP_Y) - 0.0015),
                              (KNEE + 0.010, STEP_Y - 0.02, AFT_TOP + 0.02)], side, BLUE)
    ys = [STEP_Y - 0.02 + (RACK_Y - STEP_Y + 0.02) * i / 8 for i in range(9)]
    fit.sheet_to_wall(solid, [(KNEE + 0.010, y, AFT_TOP + (0.02 if i == 0 else -0.0015))
                              for i, y in enumerate(ys)], side, BLUE)
    solid.box((0.012, 0.640, 0.004), LINING, place((side * (KNEE + 0.006), -2.185, console_top(-2.185) - 0.0005),
                                                  x=-8.0), 0.001, 1)


def lamp_face(solid, side):
    """The slanted blue face under the main panel's outer end."""
    (top_y, top_z), (foot_y, foot_z) = FACE_TOP, FACE_FOOT
    rows = [(KNEE + 0.012, foot_y + (top_y - foot_y) * i / 4, foot_z + (top_z - foot_z) * i / 4) for i in range(5)]
    fit.sheet_to_wall(solid, rows, side, BLUE)
    side_plate(solid, [(foot_y, foot_z), (top_y, top_z), (top_y + 0.32, top_z), (top_y + 0.32, foot_z - 0.05)],
               side, KNEE + 0.012, 0.006, "PANEL_DARK", 0.0)


def on_face(side, across, up):
    """A matrix on the slanted face: metres from its inner lower corner."""
    (top_y, top_z), (foot_y, foot_z) = FACE_TOP, FACE_FOOT
    way = Vector((0, top_y - foot_y, top_z - foot_z)).normalized()
    out = Vector((1, 0, 0)).cross(way)
    out = -out if out.y > 0 else out
    here = Vector((side * (KNEE + 0.012 + across), foot_y, foot_z)) + way * up
    return frame(here, out)


def lamp_and_air(solid, side):
    """The swivelling map lamp in its oval collar and the chromed air lever in its slot (photos 033, 035)."""
    at = on_face(side, 0.115, 0.070)
    collar = [(0.026 * math.cos(turn), 0.036 * math.sin(turn)) for turn in (math.tau * i / 40 for i in range(40))]
    solid.plate(collar, 0.008, "PLASTIC_BLACK", at @ place((0, 0, 0.006)), 0.0035, 4)
    for y in (-0.0290, 0.0290):
        screw(solid, at @ place((0, y, 0.0058)), 0.0022)
    solid.lathe([(0.0215, 0.004), (0.0215, 0.0075), (0.0200, 0.0085), (0.0170, 0.0085)], "RUBBER", at, 32)
    barrel = at @ place((0, 0.004, 0.004), x=-38, y=-14 * side)
    solid.lathe([(0.0175, -0.01), (0.0175, 0.024), (0.0150, 0.028), (0.0150, 0.046), (0.0185, 0.050), (0.0185, 0.078),
                 (0.0165, 0.081), (0.0135, 0.081), (0.0135, 0.074)], "PLASTIC_BLACK", barrel, 32)
    for i in range(9):          # cooling ribs behind the bulb
        solid.lathe([(0.0150, 0.0300 + 0.0017 * i), (0.0163, 0.0303 + 0.0017 * i), (0.0163, 0.0309 + 0.0017 * i),
                     (0.0150, 0.0312 + 0.0017 * i)], "PLASTIC_BLACK", barrel, 32)
    solid.lathe([(0.0136, 0.074), (0.008, 0.0765), (0, 0.077)], "LAMP_GLASS", barrel, 16)
    solid.box((0.012, 0.006, 0.018), "PLASTIC_BLACK", barrel @ place((0, 0.0185, 0.062)), 0.002, 1)
    slot = on_face(side, 0.036, 0.066)
    solid.box((0.032, 0.062, 0.003), "STEEL", slot @ place((0, 0, 0.001)), 0.0012, 2)
    solid.box((0.008, 0.052, 0.003), "BLACK", slot @ place((0, 0, 0.002)), 0.0005, 1)
    solid.box((0.006, 0.046, 0.016), "STEEL", slot @ place((0, 0.004, 0.009), x=6), 0.0024, 3)
    solid.box((0.036, 0.007, 0.014), "STEEL", slot @ place((0, -0.026, 0.012)), 0.0030, 3)


def lids(solid, side):
    """Two lids on the low rear part, each with a turn latch and a finger hole."""
    for y0, y1 in ((-2.560, -2.780), (-2.800, -3.020)):
        outer = abs(fit.wall_x((y0 + y1) / 2, AFT_TOP, side)) - 0.035
        wide = outer - KNEE - 0.035
        at = place((side * (KNEE + 0.030 + wide / 2), (y0 + y1) / 2, AFT_TOP + 0.005))
        ring = fit.rounded([(-wide / 2, -0.108), (wide / 2, -0.108), (wide / 2, 0.108), (-wide / 2, 0.108)], 0.016, 8)
        solid.plate(ring, 0.006, BLUE, at, 0.002, 3)
        latch = at @ place((-side * (wide / 2 - 0.030), 0, 0))
        solid.lathe([(0.017, 0), (0.017, 0.002), (0.013, 0.0025), (0.012, 0.001), (0, 0.001)], "STEEL", latch, 32)
        solid.box((0.021, 0.005, 0.006), "STEEL", latch @ place((0, 0, 0.003), z=30), 0.0014, 3)


def signs(solid, side):
    """On the side towards the seat: a white plate with a black torch near the upper edge and a dark oval plate behind
    it. Both consoles have them in the photo of a 1999 aircraft (owner/dcmhb_cockpit.png); the oval one's words are not
    readable and left out."""
    at = frame((side * KNEE, -1.925, console_top(-1.925) - 0.048), (-side, 0, 0)) @ place(z=8 * side)
    solid.box((0.046, 0.058, 0.0020), "PLASTIC_WHITE", at @ place((0, 0, 0.0008)), 0.0006, 1)
    shape = [(-0.0045, -0.020), (0.0045, -0.020), (0.0045, 0.006), (0.0090, 0.013), (0.0090, 0.019), (-0.0090, 0.019),
             (-0.0090, 0.013), (-0.0045, 0.006)]
    solid.plate(shape, 0.0008, "BLACK", at @ place((0, 0, 0.0024), z=-50))
    at = frame((side * KNEE, -2.150, console_top(-2.150) - 0.036), (-side, 0, 0)) @ place(z=8 * side)
    for grow, material, lift in ((0.0, "PLASTIC_WHITE", 0.0010), (0.0012, "PANEL_BLUE", 0.0014)):
        ring = fit.rounded([(-0.040 + grow, -0.013 + grow), (0.040 - grow, -0.013 + grow), (0.040 - grow, 0.013 - grow),
                            (-0.040 + grow, 0.013 - grow)], 0.0128 - grow, 6)
        solid.plate(ring, 0.0016, material, at @ place((0, 0, lift)))


def build(into):
    """Both consoles."""
    for side in SIDES:
        tag, solid = "L" if side < 0 else "R", Solid()
        for part in (knee_wall, tops, lamp_face, lids):
            part(solid, side)
        solid.thing("COCKPIT_CONSOLE_" + tag, into)
        small = Solid()
        lamp_and_air(small, side)
        signs(small, side)
        small.thing("COCKPIT_CONSOLE_FITTINGS_" + tag, into)
        screws = Solid()
        inner = -side * 1.0
        for y, z in ((-1.42, -0.52), (-1.42, -0.74), (-1.62, -0.93), (-1.72, -0.45), (-1.80, -0.72), (-1.80, -0.95),
                     (-1.90, -0.95), (-2.20, -0.95), (-2.47, -0.40), (-2.62, -0.60), (-2.98, -0.60), (-2.98, -0.95)):
            screw(screws, frame((side * KNEE, y, z), (inner, 0, 0)))
        screws.thing("COCKPIT_CONSOLE_SCREWS_" + tag, into, detail=1)
        texts(into, side, tag)


def texts(into, side, tag):
    """The placards that photo 035 shows; the wording of the small oval one is not readable and left out."""
    face = on_face(side, 0.036, 0.112)
    text(into, "AIRFLOW_" + tag, "AIRFLOW", 0.0062, face, style="boxed")
    y = -1.975
    at = place((side * 0.905, y, console_top(y)), x=-8.0)
    text(into, "NO_STORAGE_" + tag, "NO STORAGE\nAREA", 0.0080, at, style="boxed")

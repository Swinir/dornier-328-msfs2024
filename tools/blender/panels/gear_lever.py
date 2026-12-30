"""The landing gear panel: three lights, the lever with its clear ribbed handle, the lock release and a lamp test.

Photo 031 shows the handle down, its middle at v = -197, photo 035 shows it up at -141: a throw of about 56 mm.
"""
import math

from mathutils import Matrix

from blender import kit
from blender.panels import fasteners, paints
from blender.panels.board import Board, make, write_down
from blender.panels.kinds import lay_out
from blender.panels.legends import DOWN, GREEN, RED
from blender.panels.solids import block, fluted, prism, ring, shrunk, tube

MM = 0.001
PIVOT_DEEP, REACH, HALF_THROW = 0.015, 0.068, 25.0      # hinge behind the panel, hinge to handle, degrees each way
HINGE_V = -0.1690


def gear_panel(main, into):
    """The gear plate with its lever, lights and the down lock release."""
    board = Board("PANELS_GEAR", main, into)
    outline = [(174, -227), (174, -115), (156, -115), (156, -107), (128, -107), (128, -115), (111, -115), (111, -227),
               (135, -227), (138, -217), (147, -217), (150, -227)]
    board.fix(prism([(u * MM, v * MM) for u, v in outline], 0.0, 0.0050, paints.DARK, 0.0008))
    board.finish()
    front = Board("PANELS_GEAR_FRONT", main.moved(0, 0, 0.0050), into)
    rows = [("GEAR_%s" % place, "light", u, v, {
        "shape": (17, 16), "says": "%s gear" % place.lower(),
        "legends": [("UNLK", RED, 3.0, 2.6), (DOWN, GREEN, -3.0, 4.4)]})
            for place, u, v in (("LEFT", 121, -124), ("NOSE", 142, -116), ("RIGHT", 163, -124))]
    rows += [("GEAR_LOCK_RELEASE", "push", 123, -195, {"radius": 5.0, "high": 9, "paint": paints.RED, "slide": -7,
                                                       "states": ("REST", "DOWN"), "says": "DN LCK REL"}),
             ("GEAR_LAMP_TEST", "push", 161, -216, {"radius": 3.0, "high": 5, "label": "TEST", "at": (0, 9)})]
    lay_out(front, rows, "702")
    front.text("LDG GEAR", 0.142, -0.1390, 0.0040)
    front.text("DN LCK\nREL", 0.123, -0.1810, 0.0026)
    front.text("UP", 0.1245, -0.1625, 0.0030)
    front.text("DN", 0.1590, -0.1700, 0.0030)
    for u, v, way in ((124.5, -170, 1), (159, -163, -1)):   # the arrows beside the slot
        house = [(0.0017, -0.0028), (0.0017, 0.0), (0.0032, 0.0), (0.0, 0.0030), (-0.0032, 0.0), (-0.0017, 0.0),
                 (-0.0017, -0.0028)]
        front.fix(ring(house, shrunk(house, 0.0005), 0, 0.0003, paints.WHITE), u * MM, v * MM,
                  spin=0 if way > 0 else 180)
    front.fix(block(0.0125, 0.0560, 0.0, 0.0003, paints.KNOB, 0.0, 0.0030), 0.142, -0.1720)
    for u, v in ((117, -138), (167, -138), (127, -221), (171, -222)):
        front.fix(fasteners.screw(0.0025), u * MM, v * MM, small=True)
    front.finish()
    lever(main, into)


def lever(main, into):
    """The lever turns about an axis across the panel, behind it; it rests down."""
    arm = tube([(0, 0, 0.004), (0, 0, REACH - 0.010)], 0.0032, paints.METAL, 10)
    warning = block(0.0105, 0.0085, 0.0, 0.0060, "LIGHT_RED", 0.0010, 0.0015, True).moved(0, 0.0255, REACH - 0.0020)
    # the handle is a ribbed barrel of clear plastic along the slot, 24 x 55 mm, its lamp at the upper end
    profile = [(0.0070, -0.0275), (0.0098, -0.0240), (0.0114, -0.0140), (0.0121, 0.0), (0.0114, 0.0140),
               (0.0098, 0.0240), (0.0070, 0.0275)]
    handle = fluted(profile, paints.WHITE, 14, 0.0007, True).turned("X", 90).moved(0, 0, REACH)
    matrix = main.matrix(0.142, HINGE_V, -PIVOT_DEEP) @ Matrix.Rotation(math.radians(HALF_THROW), 4, "X")
    made = make("PANELS_GEAR_LEVER", arm + handle, into, matrix=matrix)
    kit.moves(made, "CTL_GEAR_LEVER", [[0, {"turn": ((1, 0, 0), -2 * HALF_THROW)}], [100, {}]])
    write_down("CTL_GEAR_LEVER", made, "lever", "LDG GEAR", {"UP": 0, "DN": 100}, rest=100,
               note="AOM 2, PDF page 702")
    light = make("PANELS_LAMP_GEAR_LEVER", warning, into, made)
    write_down("", light, "light", "gear warning, in the lever", {}, note="AOM 2, PDF page 702")

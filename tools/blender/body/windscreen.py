"""The four panes of the windscreen: dark sealant round the glass, flush with the skin, and a frame inside.

Outlines from photos 005, 009 and 015. In those the sealant shows as a line about 10 mm wide, broader round the side
panes. The skin is flat there already: see flats.py."""
from blender.body import grid, openings, sheets

SEAL = {"FRONT": 0.009, "SIDE": 0.013}
INNER = 0.050    # depth of the frame, estimate


def pane(name, side, into):
    letter = "L" if side < 0 else "R"
    wide = SEAL[name]
    outline = grid.flat(openings.pane(name, side))
    outer = [(0.0, 0.0, 0), (0.0012, 0.0025, 50), (wide, 0.0035, 0), (wide, 0.007, 90)]
    inner = [(wide, 0.007, 90), (0.004, 0.014, 60), (-0.003, INNER, 80), (-0.003, INNER, 180), (-0.042, INNER, 180),
             (-0.042, INNER, 270), (-0.042, INNER - 0.03, 270)]
    slots = [0] * len(outer) + [1] * len(inner)
    frame = sheets.rim("BODY_WINDSCREEN_FRAME_%s_%s" % (name, letter), outline, outer + inner, ["RUBBER", "PANEL_DARK"],
                       into, slots=slots)
    faces = sheets.panel(grid.flat(openings.pane(name, side, grow=-wide + 0.0005)), step=0.07)
    glass = sheets.lay("BODY_WINDSCREEN_GLASS_%s_%s" % (name, letter), faces, "WINDSCREEN", into, 0.005)
    return [frame, glass]


def build(into):
    return [thing for side in (-1, 1) for name in ("FRONT", "SIDE") for thing in pane(name, side, into)]

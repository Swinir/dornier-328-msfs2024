"""The holes for the wheels. Their edges belong to the gear (tools/blender/gear/openings.py), which cuts its doors from
the same lines and builds the wells; here the skin only gets the hole and the thickness of its edge,
in the livery's colours (091)."""
from blender.body import grid, sheets, surface
from blender.gear import openings as gear

EDGE = [(0.0, 0.0, 0), (0.0012, 0.0015, 80), (0.0012, 0.012, 90)]  # the well's lip goes on from there


def outlines():
    """The three holes as flat outlines, by name."""
    return {name: grid.flat([surface.sheet(point) for point in found["outline"]])
            for name, found in gear.everything().items()}


def build(into, holes):
    for name in ("GEAR_NOSE", "GEAR_LEFT", "GEAR_RIGHT"):
        sheets.rim("BODY_%s_HOLE" % name, holes[name], EDGE, "PAINT_BODY", into)

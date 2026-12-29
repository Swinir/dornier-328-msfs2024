"""Small things used all over the cockpit: screws, labels, webbing pockets, hooks."""
from mathutils import Vector

from blender import decals
from blender.cockpit.shapes import place

PALE, DARK, REDDISH = (0.90, 0.90, 0.88), (0.04, 0.04, 0.05), (0.70, 0.03, 0.04)


def screw(solid, at, size=0.0048, material="STEEL", turn=20):
    """A domed quarter-turn screw with its slot, as on all lining panels (photos 033, 035)."""
    solid.lathe([(size * 1.35, 0), (size, 0.0010), (size * 0.8, 0.0020), (0, 0.0022)], material, at, 10)
    solid.mark(size * 1.5, 0.0010, "BLACK", at @ place((0, 0, 0.0026), z=turn))


def text(into, name, words, height, at, style="plain", colour=PALE, parent=None, onto=None, width=None):
    """A decal with lettering at a matrix whose z axis points out of the surface and y axis up the letters."""
    turn = at.to_3x3()
    return decals.label("COCKPIT_TEXT_" + name, words, height, at.translation, turn @ Vector((0, 0, 1)),
                        turn @ Vector((0, 1, 0)), onto, into, "DECAL_COCKPIT", colour, style, parent, width)

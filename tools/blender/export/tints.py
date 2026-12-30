"""Materials that differ in their colour only become one material, and the vertices carry the colour.

Each material on a node costs the sim a draw call; colours of vertices cost next to nothing (page models-and-textures/
modeling/landscape/modeling-scenery of the 2024 documentation). The sim multiplies a material's colour by them, as its
own exporter's preview does, so these materials are white. CHECK: a black knob is as black as a panel's dark parts,
which shows that the sim takes the numbers as linear light, as the glTF format says. Standard library only.
"""
from blender.export import textures
from blender.materials import MATERIALS

# The white material -> the one that lends it its relief, metal and roughness: it must have no colour picture.
LENDERS = {"TINT_PLASTIC": "PLASTIC_BLACK", "TINT_PANEL": "PANEL_BLUE", "TINT_PAINT": "PAINT_GREY",
           "TINT_METAL": "COPPER"}
OWN = ("PROPELLER",)  # the sim's own shader knows this one by its kind
CLOSE = 2             # levels in which the pictures are still seen
METALS = 3            # levels in which metal and paint are still told apart


def tintable(name):
    return MATERIALS.get(name, ("",))[0] == "tile" and name not in OWN


def family(name, level):
    """The white material that this one becomes in a level of detail, or its own name."""
    if not tintable(name):
        return name
    if level >= CLOSE:
        return "TINT_METAL" if MATERIALS[name][2] > 0.5 and level < METALS else "TINT_PAINT"
    seen = textures.pictures(name), textures.tile(name)
    return next((white for white, lender in LENDERS.items() if white != "TINT_METAL" and seen[0]
                 and seen == (textures.pictures(lender), textures.tile(lender))), name)


def paint(shape, level):
    """Gives the triangles of a shape the white materials and their corners the colours."""
    for name in set(shape.material):
        if family(name, level) != name:
            repaint(shape, name, family(name, level))


def repaint(shape, name, other):
    """Paints the triangles of one material as another, with their own colour when the other is a white one."""
    mine = shape.material == name
    corners = mine.repeat(3)
    if other not in LENDERS:
        shape.colour[corners] = float("nan")
    elif name not in LENDERS:
        shape.colour[corners] = [*(MATERIALS[name][1] if name in MATERIALS else (1.0, 1.0, 1.0)), 1.0]
    shape.material[mine] = other

"""What the printed letters and lines of the panels look like at night, when they shine through.

By day they are white. Their night colours were measured in photos of the lit cockpit: the overhead panel is orange, the
strips with the breakers' names are yellow-green. No photo shows the others well enough: they keep the day's colour.
The colour is kept as `light` in an object's label, for tools/blender/textures/labels.py. The lit words of buttons are
not printed (legends.py) and have colours of their own.
"""
import json

from blender import kit
from blender.panels import paints
from blender.panels.places import dimmer
from blender.panels.solids import Solid

OVERHEAD, STRIPS = (1.0, 0.38, 0.08), (0.53, 1.0, 0.02)
FLAT = 0.00045  # metres: white paint that lies lower over its panel is printed on it
ABOVE = 0.0003  # how far the shining lines are lifted, so that they do not flicker with the panel


def light(name, knob):
    """The night colour of what is printed on a board, None where it is the day's."""
    if knob != "OVERHEAD":      # the breakers beside the seats have names of the same kind that nothing lights
        return None
    return STRIPS if name.startswith("PANELS_BREAKERS") else OVERHEAD


def give(made, name, knob):
    """Makes lettering shine: the knob that dims it, and its night colour."""
    made["glow"], colour = knob, light(name, knob)
    if colour:
        made["label"] = json.dumps({**json.loads(made["label"]), "light": colour})


def lines(name, solid, frame, into, colour):
    """Takes the lines and arcs printed on a board of the overhead out of its shapes and makes them shine. They borrow
    their light from the middle of a letter I, as legends.mark() does. Gives the shapes that are left."""
    knob, printed, rest = dimmer(name, frame.origin), Solid(), Solid(solid.points)
    if light(name, knob) is None:
        return solid
    for face, paint in zip(solid.faces, solid.paints):
        heights = [solid.points[index][2] for index in face]
        if paint == paints.WHITE and max(heights) <= FLAT:
            if max(heights) - min(heights) < 1e-6 < min(heights):  # their thin sides are not needed
                first = len(printed.points)
                printed.points += [solid.points[index] for index in face]
                printed.faces.append(tuple(range(first, first + len(face))))
        else:
            rest.faces.append(face)
            rest.paints.append(paint)
    if printed.faces:
        made = kit.mesh(name + "_LINES", printed.moved(0, 0, ABOVE).points, printed.faces, "DECAL_COCKPIT", into,
                        uv=[(0.5 + 0.02 * (at % 2), 0.45 + 0.1 * (at // 2 % 2)) for face in printed.faces
                            for at in range(len(face))], sharp=180)
        made.matrix_basis = frame.matrix()
        made["label"] = json.dumps({"text": "I", "height": 0.004, "size": (0.0060, 0.0072), "colour": colour,
                                    "style": "lit"})
        made["detail"] = 2
        give(made, name, knob)
    used = {index: at for at, index in enumerate(sorted({index for face in rest.faces for index in face}))}
    return Solid([rest.points[index] for index in used], [tuple(used[index] for index in face) for face in rest.faces],
                 rest.paints)

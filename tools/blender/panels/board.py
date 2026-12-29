"""A board: one flat panel on its frame. It puts shapes, letters and controls on it and writes down every control.

Tables give places in millimetres from the frame's origin; everything here takes metres.
"""
import json
import math

from mathutils import Matrix

from blender import decals, kit
from blender.panels import night, paints, shading
from blender.panels.places import dimmer
from blender.panels.solids import Solid, bar, rect, ring

LIT = (0.82, 0.81, 0.76)      # a slightly greyed warm white: daylight photos
CONTROLS = []       # what controls.json will list, filled while the panels are built


def make(name, solid, into, parent=None, matrix=None, sharp=35.0):
    """A Blender object from a solid, with one material slot for each paint it uses."""
    names = sorted(set(solid.paints))
    slots = [names.index(paint) for paint in solid.paints]
    made = kit.mesh(name, solid.points, solid.faces, names, into, parent, slots=slots,
                    uv=shading.flat_uv(solid.points, solid.faces))
    shading.soft(made.data, sharp)
    if matrix is not None:
        made.matrix_basis = matrix
    return made


def write_down(clip, thing, kind, label, positions, sure=True, **more):
    """Adds a control to the list: `positions` maps each position's name to the clip's percent."""
    positions = {place.replace("\n", " "): abs(percent) for place, percent in positions.items()}
    CONTROLS.append({"clip": clip, "object": thing.name, "kind": kind, "label": label.replace("\n", " "),
                     "positions": positions, "sure": sure, **more})


def save(path):
    """Writes controls.json."""
    path.write_text(json.dumps(CONTROLS, indent=1), encoding="utf-8", newline="\n")


class Board:
    """One panel: its frame, its name, the collection, and the shapes that never move, joined at the end."""

    def __init__(self, name, frame, into):
        self.name, self.frame, self.into = name, frame, into
        self.still, self.small, self.count = Solid(), Solid(), 0

    def fix(self, solid, u=0.0, v=0.0, w=0.0, spin=0.0, small=False):
        """Adds a shape that never moves; `small` ones (screws) go to an object the farther levels drop."""
        placed = (solid.turned("Z", spin) if spin else solid).moved(u, v, w)
        if small:
            self.small = self.small + placed
        else:
            self.still = self.still + placed

    def line(self, places, width=0.0009, paint=paints.WHITE):
        """A painted line through places on the panel."""
        for one, other in zip(places, places[1:]):
            self.fix(bar((*one, 0), (*other, 0), width, 0.0001, paint))

    def dashes(self, start, end, width=0.0012, paint=paints.WHITE, dash=0.0030, gap=0.0014):
        """A dashed line."""
        length = math.dist(start, end)
        ways = [(b - a) / length for a, b in zip(start, end)]
        for i in range(int((length + gap) / (dash + gap))):
            near, far = i * (dash + gap), min(length, i * (dash + gap) + dash)
            self.line([tuple(a + way * near for a, way in zip(start, ways)),
                       tuple(a + way * far for a, way in zip(start, ways))], width, paint)

    def thing(self, name, solid, u, v, w=0.0, turn=None, parent=None):
        """A separate object standing on the panel; `turn` = (axis, degrees) is its rest position."""
        matrix = self.frame.matrix(u, v, w)
        if parent:
            matrix = Matrix.Translation((u, v, w))
        if turn:
            matrix = matrix @ Matrix.Rotation(math.radians(turn[1]), 4, turn[0])
        return make(name, solid, self.into, parent, matrix)

    def text(self, words, u, v, height=0.0026, w=0.0, parent=None, name=None, style="lit", colour=LIT, upright=0.0,
             width=None, glow=None):
        """Letters on the panel, centred at a place; `upright` turns them anticlockwise, in degrees. Lit ones get the
        property "glow": what lights them, or if none is given the knob that dims them, and their colour at night."""
        self.count += 1
        up = self.frame.up * math.cos(math.radians(upright)) - self.frame.across * math.sin(math.radians(upright))
        made = decals.label(name or "%s_TEXT_%03d" % (self.name, self.count), words, height, self.frame.at(u, v, w),
                            self.frame.out, up, None, self.into, "DECAL_COCKPIT", colour, style, parent, width)
        made["detail"] = 1 if height > 0.003 else 2
        if glow:
            made["glow"] = glow
        elif style == "lit":
            night.give(made, self.name, dimmer(self.name, self.frame.at(u, v, w)))
        return made

    def pill(self, words, u, v, width=0.024, height=0.0062):
        """White letters in a white line with round ends, as under the single lights (photos 031 and 036)."""
        outer = rect(width, height, height * 0.49, 3)
        inside = rect(width - 0.0012, height - 0.0012, height * 0.49 - 0.0006, 3)
        self.fix(ring(outer, inside, 0.0, 0.0002, paints.WHITE), u, v)
        self.text(words, u, v, height * 0.48, style="plain")

    def placard(self, words, u, v, width, height, letters=0.0032):
        """White letters in a white line with round corners."""
        outer, inside = rect(width, height, 0.007, 4), rect(width - 0.0018, height - 0.0018, 0.0061, 4)
        self.fix(ring(outer, inside, 0.0, 0.0002, paints.WHITE), u, v)
        self.text(words, u, v, letters, style="plain")

    def finish(self):
        """Makes the objects of everything that never moves."""
        self.still = night.lines(self.name, self.still, self.frame, self.into, LIT)
        if self.still.faces:
            make(self.name, self.still, self.into, matrix=self.frame.matrix())
        if self.small.faces:
            make(self.name + "_SCREWS", self.small, self.into, matrix=self.frame.matrix())["detail"] = 1


def steps(names):
    """Percent of each position when they are spread evenly over the clip."""
    return {name: round(100 * i / max(1, len(names) - 1), 1) for i, name in enumerate(names)}


def turning(axis, degrees, rest):
    """Keys for a control with these angles at even percents, as turned from the angle it rests at."""
    keys, last = [], len(degrees) - 1
    for i, angle in enumerate(degrees):
        if i and abs(angle - degrees[i - 1]) > 110:
            keys.append([100 * (i - 0.5) / last, {"turn": [axis, (angle + degrees[i - 1]) / 2 - rest]}])
        keys.append([100 * i / last, {"turn": [axis, angle - rest]}])
    return keys
